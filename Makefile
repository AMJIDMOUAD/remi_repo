.PHONY: up-remi up-nsane health-remi health-nsane job-remi job-nsane

up-remi:
	cd remi/server && npm ci && npm start

up-nsane:
	cd nsane-public/server && npm ci && npm start

health-remi:
	curl -s http://localhost:8080/healthz.json | jq .

health-nsane:
	curl -s http://localhost:8081/healthz.json | jq .

job-remi:
	curl -s -X POST http://localhost:8080/api/remi/augment/run \
	  -H 'Content-Type: application/json' \
	  --data '{"job_id":"job-make-1","pack":"augment/packs/private/demo.json","params":{"demo":true}}' | jq .

job-nsane:
	curl -s -X POST http://localhost:8081/api/nsane/augment/run \
	  -H 'Content-Type: application/json' \
	  --data '{"job_id":"job-n-make-1","pack":"augment/packs/public/demo.json","params":{"demo":true}}' | jq .