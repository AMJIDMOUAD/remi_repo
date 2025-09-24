import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";

const {
  PORT = 8081,
  NODE_ENV = "production",
  SERVICE_ID = "xoverse.core.nsane.augmentstation.public.v1",
  SERVICE_TITLE = "NSANE Augment Station (Public)",
  SERVICE_VERSION = "1.0.1",
  OO_PUBLIC = "true",
  OO_BLACKBOX_DISABLED = "true",
  OO_WARN_ONLY = "true",
  JOBS_PATH = ".data/nsane.jobs.json",
  REPORTS_PATH = ".data/nsane.reports.json",
  LOG_NDJSON_PATH = ".logs/nsane.augment.ndjson",
  ALLOW_ORIGINS = "https://dad.remimediaventures.com",
  MAX_BYTES_MB = "10",
} = process.env;

const app = express();

for (const p of [JOBS_PATH, REPORTS_PATH, LOG_NDJSON_PATH]) {
  const dir = path.dirname(p);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}
for (const p of [JOBS_PATH, REPORTS_PATH]) {
  if (!fs.existsSync(p)) fs.writeFileSync(p, "[]\n", "utf8");
}
if (!fs.existsSync(LOG_NDJSON_PATH)) fs.writeFileSync(LOG_NDJSON_PATH, "", "utf8");

app.use(morgan("combined"));

app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaultCsp: false,
      directives: {
        "default-src": ["'none'"],
        "connect-src": ["'self'", "https://dad.remimediaventures.com"],
        "frame-ancestors": ["'none'"],
      },
    },
    referrerPolicy: { policy: "no-referrer" },
    crossOriginOpenerPolicy: { policy: "same-origin" },
    crossOriginResourcePolicy: { policy: "same-origin" },
    xDnsPrefetchControl: { allow: false },
  })
);

const ALLOW = ALLOW_ORIGINS.split(",").map(s=>s.trim()).filter(Boolean);
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, false);
      if (ALLOW.includes(origin)) return cb(null, true);
      return cb(new Error("CORS: origin not allowed"), false);
    },
    methods: ["POST"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Request-ID"],
    maxAge: 600,
  })
);

const limit = `${Math.max(1, parseInt(MAX_BYTES_MB, 10))}mb`;
app.use(express.json({ limit }));

function nowIso(){ return new Date().toISOString(); }
async function appendNDJSON(ev){ await fsp.appendFile(LOG_NDJSON_PATH, JSON.stringify({ ts: nowIso(), ...ev }) + "\n", "utf8"); }
async function readJSON(p){ try { return JSON.parse(await fsp.readFile(p,"utf8")); } catch { return []; } }
async function writeJSON(p,d){ await fsp.writeFile(p, JSON.stringify(d,null,2) + "\n", "utf8"); }

app.get("/healthz.json", async (_req, res) => {
  res.type("application/json").status(200).send({
    id: SERVICE_ID,
    title: SERVICE_TITLE,
    version: SERVICE_VERSION,
    status: "ok",
    oobe_flags: {
      public: OO_PUBLIC === "true",
      blackbox_disabled: OO_BLACKBOX_DISABLED === "true",
      warn_only: OO_WARN_ONLY === "true",
    },
    outputs: { jobs: JOBS_PATH, reports: REPORTS_PATH, log_ndjson: LOG_NDJSON_PATH },
    ts: nowIso(),
  });
});

app.post("/api/nsane/augment/run", async (req, res) => {
  const rid = req.get("X-Request-ID") || ("req_" + Math.random().toString(36).slice(2,10));
  try {
    const payload = req.body || {};
    if (typeof payload !== "object" || Array.isArray(payload)) {
      if (OO_WARN_ONLY === "true") await appendNDJSON({ ev: "policy.warn", reason: "invalid_payload", rid });
      return res.status(400).json({ error: "invalid_payload", rid });
    }
    const { job_id, pack, params } = payload;
    if (!job_id || !pack) {
      if (OO_WARN_ONLY === "true") await appendNDJSON({ ev: "policy.warn", reason: "missing_fields", rid });
      return res.status(400).json({ error: "missing_fields(job_id, pack)", rid });
    }
    if (String(pack).includes("/private/")) {
      await appendNDJSON({ ev: "policy.violation", reason: "private_pack_ref", rid, pack });
      return res.status(403).json({ error: "forbidden_private_pack", rid });
    }

    const jobs = await readJSON(JOBS_PATH);
    const rec = { job_id, pack, params: params||{}, received_at: nowIso(), status: "queued", source: "nsane-public" };
    jobs.push(rec); await writeJSON(JOBS_PATH, jobs);
    await appendNDJSON({ ev: "augment.job.started", job_id, pack });

    const reports = await readJSON(REPORTS_PATH);
    const report = { job_id, pack, result: { ok: true, note: "NSANE public stub processed job (simulated)" }, completed_at: nowIso() };
    reports.push(report); await writeJSON(REPORTS_PATH, reports);
    await appendNDJSON({ ev: "augment.job.completed", job_id, pack });

    res.status(202).json({ accepted: true, rid, job_id, links: { report_tail: REPORTS_PATH, audit_log: LOG_NDJSON_PATH } });
  } catch (err) {
    await appendNDJSON({ ev: "augment.job.failed", rid, err: String(err) });
    res.status(500).json({ error: "internal_error", rid });
  }
});

app.listen(PORT, () => console.log(`[nsane-augment] ${SERVICE_TITLE} listening on :${PORT} (env=${NODE_ENV})`));