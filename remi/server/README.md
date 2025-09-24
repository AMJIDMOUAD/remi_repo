# R-E-M-I Augment Station (Private) — Service Stub

## Run locally
cp .env.example .env
npm ci
npm start

## Health
curl -s http://localhost:8080/healthz.json | jq .

## Simulate a job
curl -s -X POST http://localhost:8080/api/remi/augment/run \
  -H 'Content-Type: application/json' \
  --data '{"job_id":"job-001","pack":"augment/packs/private/sample.json","params":{"foo":"bar"}}' | jq .

## Worker (optional, air-gapped)
npm run worker