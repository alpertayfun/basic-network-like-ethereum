# MiniChain (Node.js) — Ethereum‑like Private Network (PoA)

This is a **minimal, educational** blockchain inspired by Ethereum's **account model** with a super simple **Proof‑of‑Authority** (PoA) block production. It lets you run a private network with two or more nodes, send signed transactions, and watch blocks propagate over a small P2P network.

> Not production‑ready. Perfect for learning, demos, hackathons.

## Features
- Account model (balances + nonces)
- ECDSA (secp256k1) keys & addresses (Keccak‑256)
- Signed value‑transfer transactions
- Mempool + block assembly
- PoA (any address can mine; or restrict via `genesis.validators`)
- Simple P2P (WebSocket) for block/tx gossip
- JSON‑RPC‑ish HTTP API for wallets/tools

## Install
```bash
cd minichain-nodejs
npm i
```

## Quick Start — 2 local nodes
Terminal A (validator):
```bash
npm run validator1
```
Terminal B (follower, connects to A):
```bash
npm run node2
```

Now, create an account and fund it in `genesis.json` *or* use the faucet endpoint.

## HTTP API (default on :8545 / :8546)
- `GET /account/new` → `{ privateKey, publicKey, address }`
- `GET /balance/:address` → `{ address, balance, nonce }`
- `POST /send` body: `{ fromPrivKey, to, value }` → broadcast a signed tx
- `GET /latest` → latest block
- `GET /block/:height` → specific block
- `GET /peers` → current peers
- `POST /addPeer` body: `{ url }` to add WS peer (e.g., `ws://localhost:6001`)

## Environment
- `RPC_PORT` (default: 8545)
- `P2P_PORT` (default: 6001)
- `PEERS` comma separated peer URLs, e.g., `ws://localhost:6002,ws://localhost:7001`
- `DB_PATH` LevelDB path (default: `./data/node`)
- `VALIDATOR=1` enable block production
- `PRIV_KEY=0x...` private key of the validator (required when `VALIDATOR=1`)
- `BLOCK_TIME_MS` ms between block attempts (default 4000)

## Genesis
- `chainId`: integer
- `alloc`: initial balances `{ [address]: "amount in wei (string)" }`
- `validators`: optional array of allowed validator addresses; if empty, any address can produce blocks.

Change and share the same `genesis.json` across all nodes.

## Notes
- Balances are decimal strings (BigInt under the hood).
- Gas/VM are **not** implemented; transactions only move value.
- For clarity, merkle roots cover tx hashes only; state root is a placeholder.

Enjoy!


## Docker ile Çalıştırma
```bash
docker compose up --build
```
- Node1 RPC: http://localhost:8545
- Node2 RPC: http://localhost:8546
- Explorer UI: http://localhost:3000
