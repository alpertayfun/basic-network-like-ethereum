
const { keccak256 } = require('js-sha3');
const crypto = require('crypto');

function toHex(buf) {
  return '0x' + Buffer.from(buf).toString('hex');
}

function fromHex(hex) {
  const h = hex.startsWith('0x') ? hex.slice(2) : hex;
  return Buffer.from(h, 'hex');
}

function keccak(buf) {
  return Buffer.from(keccak256.arrayBuffer(buf));
}

function hashObj(obj) {
  // Deterministic JSON hashing (sorted keys)
  const json = JSON.stringify(obj, Object.keys(obj).sort());
  return keccak(Buffer.from(json));
}

function merkleRoot(hashes) {
  if (hashes.length === 0) return keccak(Buffer.alloc(0));
  let level = hashes.map(h => Buffer.isBuffer(h) ? h : fromHex(h));
  while (level.length > 1) {
    const next = [];
    for (let i = 0; i < level.length; i += 2) {
      const left = level[i];
      const right = level[i + 1] || left; // duplicate last if odd
      next.push(keccak(Buffer.concat([left, right])));
    }
    level = next;
  }
  return level[0];
}

function sleep(ms) {
  return new Promise(res => setTimeout(res, ms));
}

function now() {
  return Math.floor(Date.now() / 1000);
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg || 'Assertion failed');
}

module.exports = { toHex, fromHex, keccak, hashObj, merkleRoot, sleep, now, assert };
