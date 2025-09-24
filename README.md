# Augment Stations Stub Pack

This bundle contains both **R-E-M-I (private)** and **NSANE (public)** augmentation stations, plus handshakes and upsert helpers.

## Contents
- `ops/handshakes/…` — both JSON handshakes (private + public)
- `ops/stamp_and_upsert.sh` — stamps and upserts to D.A.D. (set `DAD_BASE_URL`)
- `remi/server/…` — private service + worker
- `nsane-public/server/…` — public service
- `Makefile` — simple local run and test targets

## Quick start (local)
```bash
# Terminal A
(cd remi/server && cp .env.example .env && npm ci && npm start)

# Terminal B (optional worker)
(cd remi/server && npm run worker)

# Terminal C (public)
(cd nsane-public/server && cp .env.example .env && npm ci && npm start)
```

## Smoke tests
See each service README for curl commands.