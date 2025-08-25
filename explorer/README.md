# MiniChain Explorer (Next.js)

Basit bir Next.js arayüzü ile MiniChain node'unu izleyin ve işlemler gönderin.

## Geliştirme
```bash
cd explorer
npm i
npm run dev
```
Tarayıcı: http://localhost:3000  
Varsayılan RPC: `NEXT_PUBLIC_RPC_URL` env ile ayarlanır (docker-compose içinde `http://node1:8545`).

## Üretim (Docker)
`docker compose up --build` komutu ile `explorer` servisi 3000 portunda açılır.
