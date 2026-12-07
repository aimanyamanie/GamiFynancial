// Run after production:build against the migrated development database.
// Starts a temporary built server with real study access disabled; writes no records.
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { createServer } from 'node:net';
const reserve=createServer();reserve.listen(0,'127.0.0.1');
await new Promise(r=>reserve.once('listening',r));
const port=reserve.address().port;await new Promise(r=>reserve.close(r));
const child=spawn(process.execPath,['scripts/production.mjs','start'],{env:{...process.env,PORT:String(port),TRIAL_ALLOW_STUDY:'false'},stdio:'ignore'});
const base=`http://127.0.0.1:${port}`;
try {
  let ready=false;
  for(let i=0;i<100;i++) {
    if(child.exitCode!==null) throw Error('Built server failed to start');
    try {ready=(await fetch(base+'/api/readyz')).ok;}catch{}
    if(ready)break;await new Promise(r=>setTimeout(r,100));
  }
  assert.ok(ready,'production database readiness');
  for(const route of ['/','/trial']) {const r=await fetch(base+route);assert.equal(r.status,200);assert.match(r.headers.get('content-type'),/text\/html/);}
  assert.equal((await fetch(base+'/api/healthz')).status,200);
  for(const route of ['/api/missing','/.env','/.local/trial-private/private.json']) assert.equal((await fetch(base+route)).status,404,route);
  assert.equal((await fetch(base+'/api/trial/invitation')).status,401);
  console.log('PASS: built game, trial deep link, API and migrated database respond on one port; private paths and unauthenticated trial access blocked. Study access disabled.');
} finally {child.kill('SIGTERM');await new Promise(r=>child.exitCode!==null?r():child.once('exit',r));}
