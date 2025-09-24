# NSANE Augment Station (Public) — Service Stub

## Run locally
cp .env.example .env
npm ci
npm start

## Health
curl -s http://localhost:8081/healthz.json | jq .

## Simulate a job (public-safe)
curl -s -X POST http://localhost:8081/api/nsane/augment/run \
  -H 'Content-Type: application/json' \
  --data '{"job_id":"job-n-001","pack":"augment/packs/public/sample.json","params":{"foo":"bar"}}' | jq .