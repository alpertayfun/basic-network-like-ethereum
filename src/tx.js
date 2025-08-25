
const { hashObj, toHex } = require('./utils');
const { signHash, verifySig } = require('./crypto');

function txHash(tx) {
  // Exclude signature
  const core = { from: tx.from, to: tx.to, value: String(tx.value), nonce: Number(tx.nonce) };
  return hashObj(core);
}

function signTx(tx, privKey, fromAddress) {
  const h = txHash(tx);
  const sig = signHash(h, privKey);
  return { ...tx, signature: sig, from: fromAddress };
}

function verifyTx(tx) {
  if (!tx.signature) return false;
  const h = txHash(tx);
  return verifySig(h, tx.signature, tx.from);
}

function normalizeTx(tx) {
  return {
    from: tx.from,
    to: tx.to,
    value: BigInt(tx.value),
    nonce: Number(tx.nonce),
    signature: tx.signature || null
  };
}

module.exports = { txHash, signTx, verifyTx, normalizeTx };
