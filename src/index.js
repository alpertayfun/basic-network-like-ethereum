
const { Chain } = require('./chain');
const { Mempool } = require('./mempool');
const { P2P } = require('./p2p');
const { createRpc } = require('./rpc');
const { generateKeypair, pubToAddress } = require('./crypto');

const http = require('http');

async function main() {
  const RPC_PORT = Number(process.env.RPC_PORT || 8545);
  const P2P_PORT = Number(process.env.P2P_PORT || 6001);
  const DB_PATH = process.env.DB_PATH || './data/node';
  const PEERS = (process.env.PEERS || '').split(',').filter(Boolean);
  const VALIDATOR = process.env.VALIDATOR === '1';
  const PRIV_KEY = process.env.PRIV_KEY;
  const BLOCK_TIME_MS = Number(process.env.BLOCK_TIME_MS || 4000);

  const chain = new Chain({ dbPath: DB_PATH, genesisPath: './genesis.json' });
  await chain.init();

  const mempool = new Mempool();

  const p2p = new P2P({
    port: P2P_PORT,
    peers: PEERS,
    onTx: (tx) => {
      const { txHash, normalizeTx, verifyTx } = require('./tx');
      try {
        const norm = normalizeTx(tx);
        if (!verifyTx(norm)) return;
        const h = require('./utils').toHex(txHash(norm));
        if (!mempool.has(h)) {
          mempool.add(h, norm);
          // console.log('[p2p] tx added', h);
        }
      } catch {}
    },
    onBlock: async (block) => {
      try {
        await chain.addBlock(block);
        // console.log('[p2p] added block', block.header.number);
      } catch (e) {
        // ignore invalid/old blocks
      }
    },
    getStatus: () => ({ height: chain._getMeta ? undefined : undefined })
  });
  p2p.start();

  // RPC
  const app = createRpc({ chain, mempool, p2p });
  const server = http.createServer(app);
  server.listen(RPC_PORT, () => {
    console.log(`[rpc] listening http://localhost:${RPC_PORT}`);
  });

  // Miner
  if (VALIDATOR) {
    if (!PRIV_KEY) throw new Error('Set PRIV_KEY for validator');
    // derive validator address from priv
    const EC = require('elliptic').ec;
    const ec = new EC('secp256k1');
    const key = ec.keyFromPrivate(PRIV_KEY.replace(/^0x/,''), 'hex');
    const pub = Buffer.from(key.getPublic(false, 'array'));
    const addr = pubToAddress(pub);
    const { Miner } = require('./miner');
    const miner = new Miner({ chain, mempool, p2p, validatorPriv: PRIV_KEY, validatorAddr: addr, blockTimeMs: BLOCK_TIME_MS });
    miner.start();
    console.log(`[miner] enabled as ${addr}`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
