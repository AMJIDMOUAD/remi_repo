import fs from "node:fs/promises";
import path from "node:path";

const JOBS = process.env.JOBS_PATH || ".data/remi.jobs.json";
const REPORTS = process.env.REPORTS_PATH || ".data/remi.reports.json";
const TICK_MS = parseInt(process.env.WORKER_TICK_MS || "1000", 10);
function nowIso(){ return new Date().toISOString(); }
async function readJSON(p){ try{ return JSON.parse(await fs.readFile(p,"utf8")); }catch{ return []; } }
async function writeJSON(p,d){ await fs.writeFile(p, JSON.stringify(d,null,2)+"\n", "utf8"); }
async function ensure(){
  const dirs=[path.dirname(JOBS), path.dirname(REPORTS)];
  for(const d of dirs){ await fs.mkdir(d, {recursive:true}).catch(()=>{}); }
  try{ await fs.access(JOBS); }catch{ await writeJSON(JOBS, []); }
  try{ await fs.access(REPORTS); }catch{ await writeJSON(REPORTS, []); }
}
async function tick(){
  const jobs = await readJSON(JOBS);
  const reports = await readJSON(REPORTS);
  let changed=false;
  for(const j of jobs){
    if(j.status==="queued"){
      j.status="completed";
      j.started_at=j.started_at||nowIso();
      j.completed_at=nowIso();
      reports.push({ job_id:j.job_id, pack:j.pack, processed_by:"remi-local-worker", params_echo:j.params||{}, result:{ok:true, note:"local worker simulation"}, completed_at:j.completed_at });
      changed=true;
    }
  }
  if(changed){ await writeJSON(JOBS, jobs); await writeJSON(REPORTS, reports); }
  setTimeout(tick, TICK_MS);
}
ensure().then(tick);