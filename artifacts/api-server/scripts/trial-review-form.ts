import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { pool } from '@workspace/db';
import { validateFormReview, preAgreed, postMatch } from '../../../lib/trial-forms.mjs';
import { MANAGEMENT_LOCK } from '../src/trial/management';
const [file, apply] = process.argv.slice(2);
const c = await pool.connect();
try {
  if(!file || (apply && apply!=='--apply')) throw Error('Use tsx scripts/trial-review-form.ts private-reviewed-response.json [--apply]');
  const r=validateFormReview(JSON.parse(await readFile(file,'utf8')));
  const fingerprint=createHash('sha256').update(JSON.stringify(r)).digest('hex');
  await c.query('BEGIN');
  await c.query('SELECT pg_advisory_xact_lock($1)',[MANAGEMENT_LOCK]);
  const p=(await c.query('SELECT * FROM trial_tracking.participants WHERE participant_id=$1 FOR UPDATE',[r.participant_id])).rows[0];
  const e=(await c.query('SELECT e.*,s.closed_at_utc FROM trial_tracking.enrollments e JOIN trial_tracking.studies s USING(study_id) WHERE participant_id=$1',[r.participant_id])).rows[0];
  if(p?.revoked || p?.data_excluded || e?.revoked || e?.data_excluded) throw Error('Revoked or withdrawn code');
  if(e?.closed_at_utc && (r.stage==='pre' || Date.parse(r.submitted_at_utc)>+e.closed_at_utc)) throw Error('Response falls outside the recorded testing period; review the protocol before changing the testing end');
  if(!p && !(r.stage==='pre' && e && !e.closed_at_utc)) throw Error('Unknown code or unavailable pre-play enrollment');
  if(!r.participant_id.startsWith('TEST-') && apply && process.env.TRIAL_ADMIN_ENABLE_STUDY!=='true') throw Error('Set TRIAL_ADMIN_ENABLE_STUDY=true for real form-review writes');
  const s=(await c.query("SELECT * FROM trial_tracking.sessions WHERE participant_id=$1 AND attempt_type='first' FOR UPDATE",[r.participant_id])).rows[0];
  const lastPre=(await c.query("SELECT submitted_at_utc FROM trial_tracking.form_reviews WHERE participant_id=$1 AND stage='pre' ORDER BY submitted_at_utc DESC LIMIT 1",[r.participant_id])).rows[0];
  let result = r.stage==='pre' ? (s ? 'already_started_manual_review_required' : lastPre && Date.parse(r.submitted_at_utc)<+lastPre.submitted_at_utc ? 'older_response_ignored' : preAgreed(r) ? 'accepted' : 'not_cleared') : postMatch(r,p.condition,s?.ended_at_utc?.toISOString() ?? null);
  const previous=await c.query('SELECT 1 FROM trial_tracking.form_reviews WHERE fingerprint=$1',[fingerprint]);
  if(previous.rowCount) result='already_reviewed';
  if(apply && result!=='already_reviewed') {
    await c.query('INSERT INTO trial_tracking.form_reviews(fingerprint,participant_id,stage,submitted_at_utc,review_result,session_id,record) VALUES($1,$2,$3,$4,$5,$6,$7)',[fingerprint,r.participant_id,r.stage,r.submitted_at_utc,result,s?.session_id??null,r]);
    if(r.stage==='pre' && p && !s && result!=='older_response_ignored') await c.query('UPDATE trial_tracking.participants SET eligibility_confirmed=$2,participation_agreed=$3,tracking_agreed=$4,prior_finance_learning=$5 WHERE participant_id=$1',[r.participant_id,r.answers.P2==='Yes, all apply',r.answers.P3==='Yes, I agree',r.answers.P4==='Yes',({'No previous learning':'none','Informal learning only':'informal','A course or structured training':'course'} as Record<string,string>)[r.answers.P5] ?? 'unknown']);
    if(r.stage==='post' && result==='accepted') await c.query('UPDATE trial_tracking.sessions SET survey_confirmed_at_utc=LEAST(survey_confirmed_at_utc,$2::timestamptz) WHERE session_id=$1',[s.session_id,r.submitted_at_utc]);
  }
  await c.query(apply?'COMMIT':'ROLLBACK');
  console.log(JSON.stringify({participant_id:r.participant_id,stage:r.stage,result,applied:!!apply,session_id:s?.session_id??null}));
} catch(e) { await c.query('ROLLBACK'); console.error((e as Error).message); process.exitCode=1; }
finally { c.release(); await pool.end(); }
