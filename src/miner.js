
const { buildBlock, blockHeaderHash } = require('./block');
const { toHex, sleep } = require('./utils');
const { txHash } = require('./tx');
const { signHash } = require('./crypto');

class Miner {
  constructor({ chain, mempool, p2p, validatorPriv, validatorAddr, blockTimeMs = 4000 }) {
    this.chain = chain;
    this.mempool = mempool;
    this.p2p = p2p;
    this.validatorPriv = validatorPriv;
    this.validatorAddr = validatorAddr;
    this.blockTimeMs = blockTimeMs;
    this.running = false;
  }

  start() { this.running = true; this.loop(); }
  stop() { this.running = false; }

  async loop() {
    while (this.running) {
      try {
        const txs = this.mempool.list();
        const height = await this.chain.getHeight();
        const parent = await this.chain.getBlock(height);
        const block = buildBlock({
          parentHash: parent.hash,
          number: height + 1,
          miner: this.validatorAddr,
          txs,
          stateRoot: '0x'
        });
        // PoA: sign header and attach
        const h = blockHeaderHash(block.header);
        block.sig = signHash(h, this.validatorPriv);
        // apply + persist
        const added = await this.chain.addBlock(block);
        // clear included txs
        for (const t of txs) {
          const th = toHex(txHash(t));
          this.mempool.remove(th);
        }
        console.log(`[miner] mined #${added.header.number} ${added.hash}`);
        this.p2p.broadcastBlock(added);
      } catch (e) {
        // No txs? malformed? ignore
      }
      await sleep(this.blockTimeMs);
    }
  }
}

module.exports = { Miner };
