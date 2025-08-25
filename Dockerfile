# Simple Dockerfile for MiniChain node
FROM node:20-alpine

WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm install --production || npm install --omit=dev

COPY . .

# Data path is configurable via DB_PATH; we create a default
RUN mkdir -p /data
ENV DB_PATH=/data
ENV RPC_PORT=8545
ENV P2P_PORT=6001
ENV PEERS=
ENV VALIDATOR=0
ENV PRIV_KEY=
ENV BLOCK_TIME_MS=4000

EXPOSE 8545 6001

CMD ["npm","start"]
