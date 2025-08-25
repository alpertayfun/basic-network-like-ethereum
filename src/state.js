
const { Level } = require('level');
const path = require('path');

class State {
  constructor(dbPath) {
      this.db = new Level(path.resolve(dbPath || './data/node'), { valueEncoding: 'json' });    
  }
  async close() { await this.db.close(); }

  _key(addr) { return `acc:${addr.toLowerCase()}`; }

  async getAccount(address) {
    try {
      const acc = await this.db.get(this._key(address));
      return { balance: BigInt(acc.balance), nonce: Number(acc.nonce) };
    } catch (e) {
      return { balance: 0n, nonce: 0 };
    }
  }

  async putAccount(address, { balance, nonce }) {
    await this.db.put(this._key(address), { balance: balance.toString(), nonce });
  }

  async applyTransfer(tx) {
    const from = await this.getAccount(tx.from);
    const to = await this.getAccount(tx.to);
    if (from.nonce !== tx.nonce) throw new Error('Bad nonce');
    if (from.balance < tx.value) throw new Error('Insufficient balance');
    from.balance -= tx.value;
    from.nonce += 1;
    to.balance += tx.value;
    await this.putAccount(tx.from, from);
    await this.putAccount(tx.to, to);
  }
}

module.exports = { State };
