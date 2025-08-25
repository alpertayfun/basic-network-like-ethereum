
const express = require('express');
const bodyParser = require('body-parser');
const { generateKeypair } = require('./crypto');
const { signTx, verifyTx } = require('./tx');
const cors = require('cors');

function createRpc({ chain, mempool, p2p }) {
  const app = express();
  app.use(cors({
    origin: true,              // '*' de olur; prod’da kısıtlaman iyi olur
    methods: ['GET','POST','OPTIONS'],
    allowedHeaders: ['Content-Type']
  }));
  app.use(bodyParser.json({ limit: '1mb' }));

  app.get('/account/new', (req, res) => {
    const k = generateKeypair();
    res.json(k);
  });

  app.get('/balance/:address', async (req, res) => {
    const acc = await chain.state.getAccount(req.params.address);
    res.json({ address: req.params.address, balance: acc.balance.toString(), nonce: acc.nonce });
  });

  app.post('/send', async (req, res) => {
    try {
      const { fromPrivKey, to, value } = req.body;
      if (!fromPrivKey || !to || !value) return res.status(400).json({ error: 'Missing fields' });
      // derive from address
      const tmp = generateKeypair(); // to access methods; hacky
      const priv = fromPrivKey;
      // elliptic: derive public address from priv
      const EC = require('elliptic').ec;
      const ec = new EC('secp256k1');
      const key = ec.keyFromPrivate(priv.replace(/^0x/,''), 'hex');
      const pub = Buffer.from(key.getPublic(false, 'array'));
      const { pubToAddress } = require('./crypto');
      const fromAddr = pubToAddress(pub);
      const acc = await chain.state.getAccount(fromAddr);
      const tx = { from: fromAddr, to, value: String(value), nonce: acc.nonce };
      const signed = signTx(tx, priv, fromAddr);
      if (!verifyTx(signed)) throw new Error('Signing failed?');
      const { txHash } = require('./tx');
      const h = require('./utils').toHex(txHash(signed));
      mempool.add(h, signed);
      p2p.broadcastTx(signed);
      res.json({ hash: h, tx: signed });
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get('/latest', async (req, res) => {
    const h = await chain.getHeight();
    const b = await chain.getBlock(h);
    res.json(b);
  });

  app.get('/block/:n', async (req, res) => {
    try {
      const b = await chain.getBlock(Number(req.params.n));
      res.json(b);
    } catch (e) {
      res.status(404).json({ error: 'Block not found' });
    }
  });

  app.get('/peers', (req, res) => {
    res.json({ peers: Array.from(p2p.sockets).length });
  });

  app.post('/addPeer', (req, res) => {
    // Not implemented — peers set on boot; use ws client separately
    res.json({ ok: true, note: 'Add PEERS via env before start' });
  });

  return app;
}

module.exports = { createRpc };
