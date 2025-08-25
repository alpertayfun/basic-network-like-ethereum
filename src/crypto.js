
const EC = require('elliptic').ec;
const { keccak256 } = require('js-sha3');
const { toHex } = require('./utils');

const ec = new EC('secp256k1');

function generateKeypair() {
  const key = ec.genKeyPair();
  const priv = '0x' + key.getPrivate('hex').padStart(64, '0');
  const pub = Buffer.from(key.getPublic(false, 'array')); // uncompressed 65 bytes
  const address = pubToAddress(pub);
  return { privateKey: priv, publicKey: '0x' + Buffer.from(pub).toString('hex'), address };
}

function pubToAddress(pubBytes) {
  // Ethereum-style: keccak256 of the uncompressed pubkey (skip 0x04 prefix), take last 20 bytes
  const unpref = pubBytes[0] === 0x04 ? pubBytes.slice(1) : pubBytes;
  const hash = Buffer.from(keccak256.arrayBuffer(Buffer.from(unpref)));
  return '0x' + hash.slice(-20).toString('hex');
}

function signHash(hashBuf, privHex) {
  const key = ec.keyFromPrivate(privHex.replace(/^0x/,'') , 'hex');
  const sig = key.sign(hashBuf, { canonical: true });
  const r = sig.r.toArray('be', 32);
  const s = sig.s.toArray('be', 32);
  const v = sig.recoveryParam; // 0 or 1
  return { r: toHex(r), s: toHex(s), v };
}

function recoverPub(hashBuf, sig) {
  const r = Buffer.from(sig.r.replace(/^0x/,'') , 'hex');
  const s = Buffer.from(sig.s.replace(/^0x/,'') , 'hex');
  const rec = sig.v;
  const pub = ec.recoverPubKey(hashBuf, { r, s }, rec);
  return Buffer.from(pub.encode('array', false)); // uncompressed 65
}

function verifySig(hashBuf, sig, address) {
  const pub = recoverPub(hashBuf, sig);
  const addr = pubToAddress(pub).toLowerCase();
  return addr === address.toLowerCase();
}

module.exports = { generateKeypair, pubToAddress, signHash, recoverPub, verifySig };
