
const WebSocket = require('ws');

const MSG = {
  HELLO: 'HELLO',
  TX: 'TX',
  BLOCK: 'BLOCK',
  GET_STATUS: 'GET_STATUS',
  STATUS: 'STATUS'
};

class P2P {
  constructor({ port, peers = [], onTx, onBlock, getStatus }) {
    this.port = port || 6001;
    this.server = null;
    this.sockets = new Set();
    this.peers = peers;
    this.onTx = onTx;
    this.onBlock = onBlock;
    this.getStatus = getStatus;
  }

  start() {
    this.server = new WebSocket.Server({ port: this.port });
    this.server.on('connection', (ws) => this._initSocket(ws));
    console.log(`[p2p] listening ws://localhost:${this.port}`);
    this._connectToPeers();
  }

  _connectToPeers() {
    for (const url of this.peers) {
      const ws = new WebSocket(url);
      ws.on('open', () => this._initSocket(ws));
      ws.on('error', () => {/* noop */});
    }
  }

  _initSocket(ws) {
    this.sockets.add(ws);
    ws.on('message', (data) => this._onMessage(ws, data));
    ws.on('close', () => this.sockets.delete(ws));
    this._send(ws, { type: MSG.HELLO, payload: { ts: Date.now() } });
  }

  _send(ws, msg) {
    try { ws.send(JSON.stringify(msg)); } catch (e) {}
  }
  _broadcast(msg) {
    for (const s of this.sockets) this._send(s, msg);
  }

  _onMessage(ws, raw) {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch (e) { return; }
    if (!msg || !msg.type) return;
    switch (msg.type) {
      case MSG.TX:
        this.onTx && this.onTx(msg.payload);
        this._broadcast(msg); // fanout
        break;
      case MSG.BLOCK:
        this.onBlock && this.onBlock(msg.payload);
        this._broadcast(msg); // fanout
        break;
      case MSG.GET_STATUS:
        this._send(ws, { type: MSG.STATUS, payload: this.getStatus ? this.getStatus() : {} });
        break;
      case MSG.HELLO:
      default:
        break;
    }
  }

  broadcastTx(tx) {
    this._broadcast({ type: MSG.TX, payload: tx });
  }

  broadcastBlock(block) {
    this._broadcast({ type: MSG.BLOCK, payload: block });
  }
}

module.exports = { P2P, MSG };
