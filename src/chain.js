
const fs = require('fs');
const path = require('path');
const { Level } = require('level');
const { State } = require('./state');
const { blockHeaderHash, validateBlock } = require('./block');
const { hashObj, toHex } = require('./utils');

class Chain {
  constructor({ dbPath, genesisPath }) {
    this.blocksDb = new Level(path.resolve(dbPath || './data/node', 'blocks'), { valueEncoding: 'json' });
    this.metaDb   = new Level(path.resolve(dbPath || './data/node', 'meta'),   { valueEncoding: 'json' });
    this.state = new State(path.resolve(dbPath || './data/node', 'state'));
    this.genesis = JSON.parse(fs.readFileSync(path.resolve(genesisPath || './genesis.json'), 'utf-8'));
    this.validators = this.genesis.validators || [];
    this.chainId = this.genesis.chainId || 0;
  }

  async init() {
    // bootstrap genesis if not present
    const has = await this._getMeta('height').catch(() => null);
    if (has === null) {
      // apply alloc
      for (const [addr, amount] of Object.entries(this.genesis.alloc || {})) {
        await this.state.putAccount(addr, { balance: BigInt(amount), nonce: 0 });
      }
      const genesisBlock = {
        header: {
          parentHash: '0x0',
          number: 0,
          timestamp: this.genesis.timestamp || 0,
          miner: '0x0000000000000000000000000000000000000000',
          txRoot: '0x',
          stateRoot: '0x'
        },
        txs: [],
        sig: null
      };
      const ghash = toHex(blockHeaderHash(genesisBlock.header));
      await this.blocksDb.put('0', { ...genesisBlock, hash: ghash });
      await this._putMeta('height', 0);
      await this._putMeta('tip', ghash);
    }
  }

  async close() {
    await this.blocksDb.close();
    await this.metaDb.close();
    await this.state.close();
  }

  async _getMeta(key) { return await this.metaDb.get(key); }
  async _putMeta(key, val) { return await this.metaDb.put(key, val); }

  async getHeight() { return await this._getMeta('height'); }
  async getTip() { return await this._getMeta('tip'); }
  async getBlock(n) {
    return await this.blocksDb.get(String(n));
  }
  async putBlock(n, block) {
    await this.blocksDb.put(String(n), block);
  }

  async addBlock(block) {
    const height = await this.getHeight();
    const parent = await this.getBlock(height);
    const expectedParentHash = parent.hash;
    const expectedNumber = height + 1;
    validateBlock(block, expectedParentHash, expectedNumber, this.validators);

    // apply state transitions
    for (const tx of block.txs) {
      await this.state.applyTransfer({ ...tx, value: BigInt(tx.value), nonce: Number(tx.nonce) });
    }

    const hash = toHex(blockHeaderHash(block.header));
    const full = { ...block, hash };
    await this.putBlock(expectedNumber, full);
    await this._putMeta('height', expectedNumber);
    await this._putMeta('tip', hash);
    return full;
  }
}

module.exports = { Chain };
