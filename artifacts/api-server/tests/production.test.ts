import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import { serveProduction } from '../src/production';
test('one server serves the game and API without exposing private files or disguising API errors', async () => {
  const root=await mkdtemp(path.join(os.tmpdir(),'gamy-production-'));
  await writeFile(path.join(root,'index.html'),'<html>trial fixture</html>');
  await writeFile(path.join(root,'.env'),'must not be served');
  const app=express(); app.get('/api/check',(_q,r)=>{r.json({ok:true});}); serveProduction(app,root);
  const server=app.listen(0,'127.0.0.1'); await new Promise<void>(r=>server.once('listening',r));
  const base=`http://127.0.0.1:${(server.address() as any).port}`;
  try {
    for(const route of ['/','/trial']) {const r=await fetch(base+route);assert.equal(r.status,200);assert.match(await r.text(),/trial fixture/);assert.equal(r.headers.get('cache-control'),'no-store');}
    assert.deepEqual(await (await fetch(base+'/api/check')).json(),{ok:true});
    for(const route of ['/api/missing','/.env','/.local/trial-private/anything.json','/assets/missing.js','/other']) assert.equal((await fetch(base+route)).status,404,route);
  } finally { await new Promise<void>(r=>server.close(()=>r()));await rm(root,{recursive:true}); }
});

// Replit publishes the two artifacts directly (not through scripts/production.mjs), so the
// survey-URL and access-switch safeguards are checked here against the committed publish configs.
import { readFile } from 'node:fs/promises';
import { STUDY_POST_RESPONDER_URL } from '../../../lib/trial-forms.mjs';
test('publish configs use the study survey URL and never switch on real-participant access', async () => {
  const root = path.resolve(import.meta.dirname, '../../..');
  const web = await readFile(path.join(root, 'artifacts/gamifinancial/.replit-artifact/artifact.toml'), 'utf8');
  const api = await readFile(path.join(root, 'artifacts/api-server/.replit-artifact/artifact.toml'), 'utf8');
  assert.match(STUDY_POST_RESPONDER_URL, /^https:\/\/docs\.google\.com\/forms\/d\/e\/[^/?#]+\/viewform$/);
  const built = [...web.matchAll(/VITE_TRIAL_SURVEY_URL\s*=\s*"?([^"\s,\]]+)/g)].map((m) => m[1]);
  assert.ok(built.length >= 2, 'survey URL must be set for the production build and runtime');
  for (const url of built) assert.equal(url, STUDY_POST_RESPONDER_URL);
  for (const config of [web, api]) assert.doesNotMatch(config, /TRIAL_ALLOW_STUDY|TRIAL_ADMIN_ENABLE_STUDY/, 'access switches belong only in deployment secrets');
});
