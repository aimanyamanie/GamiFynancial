import { spawnSync, spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = fileURLToPath(new URL('../', import.meta.url));
const publicDir = path.join(root, 'artifacts/gamifinancial/dist/public');
const env = { ...process.env, NODE_ENV: 'production', PORT: process.env.PORT || '8081', BASE_PATH: '/', TRIAL_PUBLIC_DIR: publicDir };
const survey = process.env.VITE_TRIAL_SURVEY_URL || '';
function validSurvey(value) {
  try { const u = new URL(value); return u.protocol === 'https:' && u.hostname === 'docs.google.com' && /^\/forms\/d\/e\/[^/]+\/viewform$/.test(u.pathname) && !u.search && !u.hash; } catch { return false; }
}
if (process.argv[2] === 'build') {
  if (survey && !validSurvey(survey)) throw Error('Use the published Google Forms responder URL, without prefilled answers');
  for (const args of [['--filter','@workspace/gamifinancial','build'], ['--filter','@workspace/api-server','build']]) {
    const result = spawnSync('pnpm', args, { cwd: root, env, stdio: 'inherit', shell: process.platform === 'win32' });
    if (result.error || result.status !== 0) process.exit(result.status || 1);
  }
  writeFileSync(path.join(root, 'artifacts/api-server/dist/production-config.json'), JSON.stringify({ survey_url: survey }));
} else if (process.argv[2] === 'start') {
  const built = JSON.parse(readFileSync(path.join(root, 'artifacts/api-server/dist/production-config.json'), 'utf8'));
  if (env.TRIAL_ALLOW_STUDY === 'true' && (!validSurvey(built.survey_url) || survey !== built.survey_url)) throw Error('Study access requires the same valid survey URL at build and runtime; rebuild after changes');
  const child = spawn(process.execPath, ['--enable-source-maps', 'artifacts/api-server/dist/index.mjs'], { cwd: root, env, stdio: 'inherit' });
  for (const signal of ['SIGTERM','SIGINT']) process.on(signal, () => child.kill(signal));
  child.on('exit', code => process.exit(code ?? 1));
} else throw Error('Use production.mjs build|start');
