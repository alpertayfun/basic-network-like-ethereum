
const { hashObj, merkleRoot, toHex, now } = require('./utils');
const { verifyTx } = require('./tx');

function blockHeaderHash(header) {
  const h = hashObj({
    parentHash: header.parentHash,
    number: header.number,
    timestamp: header.timestamp,
    miner: header.miner,
    txRoot: header.txRoot,
    stateRoot: header.stateRoot
  });
  return h;
}

function buildBlock({ parentHash, number, miner, txs, stateRoot }) {
  const txHashes = txs.map(t => hashObj({ from: t.from, to: t.to, value: String(t.value), nonce: Number(t.nonce) }));
  const txRoot = toHex(merkleRoot(txHashes));
  const header = {
    parentHash,
    number,
    timestamp: now(),
    miner,
    txRoot,
    stateRoot: stateRoot || '0x' // placeholder
  };
  return { header, txs, sig: null };
}

function validateBlock(block, expectedParentHash, expectedNumber, validators) {
  if (block.header.parentHash !== expectedParentHash) throw new Error('Bad parent');
  if (block.header.number !== expectedNumber) throw new Error('Bad number');
  if (Array.isArray(validators) && validators.length > 0) {
    const allowed = validators.map(v => v.toLowerCase());
    if (!allowed.includes(block.header.miner.toLowerCase())) throw new Error('Miner not allowed');
  }
  for (const tx of block.txs) {
    if (!verifyTx(tx)) throw new Error('Bad tx signature');
  }
  return true;
}

module.exports = { blockHeaderHash, buildBlock, validateBlock };
