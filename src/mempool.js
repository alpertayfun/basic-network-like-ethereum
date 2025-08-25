
class Mempool {
  constructor() {
    this.map = new Map(); // key: hashHex, value: tx
  }
  add(hashHex, tx) {
    this.map.set(hashHex, tx);
  }
  has(hashHex) { return this.map.has(hashHex); }
  remove(hashHex) { this.map.delete(hashHex); }
  list() { return Array.from(this.map.values()); }
  clear() { this.map.clear(); }
}
module.exports = { Mempool };
