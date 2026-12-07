import { randomInt } from 'node:crypto';
import { pool } from '@workspace/db';
import { tokenHash } from './validation';
import { preAgreed } from '../../../../lib/trial-forms.mjs';
import { STORY_BUILD } from '../../../../lib/trial-story.mjs';
async function connect() { return await pool.connect(); }
type Client = Awaited<ReturnType<typeof connect>>;
export const MANAGEMENT_LOCK = 726382;
export function balancedSequence() {
  const values: string[] = Array.from({length:20}, (_,i) => i<10 ? 'A' : 'B');
  for(let i=19;i>0;i--) { const j=randomInt(i+1); [values[i],values[j]]=[values[j],values[i]]; }
  return values;
}
export function deletionAnniversary(ended: Date) {
  const result = new Date(ended); result.setUTCFullYear(result.getUTCFullYear()+1);
  if(result.getUTCMonth()!==ended.getUTCMonth()) result.setUTCDate(0);
  return result;
}
export async function initializeStudy(c: Client, id: string, origin: string, approval: string, testPrefix?: string) {
  const url = new URL(origin);
  if(url.protocol!=='https:' || url.origin!==origin || url.username || url.password || /(?:replit\.dev|localhost)$/.test(url.hostname)) throw Error('Use the stable production HTTPS origin, without a path');
  if(!approval.trim()) throw Error('Approval reference required');
  const test=!!testPrefix;
  if(test && !/^TEST-[A-Za-z0-9_-]+-$/.test(testPrefix!)) throw Error('Invalid test prefix');
  await c.query('INSERT INTO trial_tracking.studies(study_id,is_test,public_origin,approval_reference,withdrawal_cutoff) VALUES($1,$2,$3,$4,$5)',[id,test,origin,approval,'2026-12-16T04:59:00Z']);
  const sequence=balancedSequence();
  for(let i=1;i<=20;i++) {
    const code=(testPrefix??'P')+String(i).padStart(3,'0');
    await c.query('INSERT INTO trial_tracking.enrollments(participant_id,study_id) VALUES($1,$2)',[code,id]);
    await c.query('INSERT INTO trial_tracking.allocation_slots(study_id,ordinal,condition) VALUES($1,$2,$3)',[id,i,sequence[i-1]]);
  }
}
export async function activateParticipant(c: Client, studyId: string, code: string, token: string) {
  const study=(await c.query('SELECT * FROM trial_tracking.studies WHERE study_id=$1 FOR UPDATE',[studyId])).rows[0];
  if(!study || study.closed_at_utc) throw Error('Unknown or closed study');
  const e=(await c.query('SELECT * FROM trial_tracking.enrollments WHERE study_id=$1 AND participant_id=$2 FOR UPDATE',[studyId,code])).rows[0];
  if(!e || e.revoked || e.data_excluded) throw Error('Unknown, revoked or withdrawn code');
  if((await c.query('SELECT 1 FROM trial_tracking.participants WHERE participant_id=$1',[code])).rowCount) throw Error('Already activated; use rotate to replace a lost link without changing assignment');
  const review=(await c.query("SELECT * FROM trial_tracking.form_reviews WHERE participant_id=$1 AND stage='pre' ORDER BY submitted_at_utc DESC,reviewed_at_utc DESC LIMIT 1",[code])).rows[0];
  if(!review || review.review_result!=='accepted' || !preAgreed(review.record)) throw Error('Latest verified eligibility and both agreements must be positive before assignment');
  const slot=(await c.query('SELECT * FROM trial_tracking.allocation_slots WHERE study_id=$1 AND participant_id IS NULL ORDER BY ordinal LIMIT 1 FOR UPDATE',[studyId])).rows[0];
  if(!slot) throw Error('All 20 allocations used; do not replace participants or extend the sequence');
  const prior=({'No previous learning':'none','Informal learning only':'informal','A course or structured training':'course'} as Record<string,string>)[review.record.answers.P5] ?? 'unknown';
  await c.query(`INSERT INTO trial_tracking.participants(participant_id,token_hash,condition,build_version,is_test,evaluator_type,eligibility_confirmed,participation_agreed,tracking_agreed,prior_finance_learning,study_id) VALUES($1,$2,$3,$4,$5,$6,true,true,true,$7,$8)`,[code,await tokenHash(token),slot.condition,STORY_BUILD,study.is_test,study.is_test?'expert':'target_learner',prior,studyId]);
  await c.query('UPDATE trial_tracking.allocation_slots SET participant_id=$3,assigned_at_utc=now() WHERE study_id=$1 AND ordinal=$2',[studyId,slot.ordinal,code]);
  return { participant_id:code, condition:slot.condition, build_version:STORY_BUILD, link:study.public_origin+'/trial#invite='+token };
}
// Pre-issue links for every code (sponsor/operator decision, Nov 17 2026): extends the study to `total` codes,
// appends balanced slots (half A, half B) to the concealed sequence, and activates every code in ordinal order.
// Consent is confirmed in the game before play and reconciled afterwards against the pre-play form.
export async function preIssueStudy(c: Client, studyId: string, total: number, makeToken: () => string, prefix = 'P') {
  if(!Number.isInteger(total) || total<20 || total>30 || total%2) throw Error('Use an even total between 20 and 30');
  const study=(await c.query('SELECT * FROM trial_tracking.studies WHERE study_id=$1 FOR UPDATE',[studyId])).rows[0];
  if(!study || study.closed_at_utc) throw Error('Unknown or closed study');
  if((await c.query('SELECT 1 FROM trial_tracking.participants WHERE study_id=$1',[studyId])).rowCount) throw Error('Some codes are already active; pre-issue only before any activation');
  const slots=(await c.query('SELECT * FROM trial_tracking.allocation_slots WHERE study_id=$1 ORDER BY ordinal FOR UPDATE',[studyId])).rows;
  const n=slots.length;
  if(n<20 || n>total || slots.some(x=>x.participant_id)) throw Error('Unexpected allocation state');
  const extra=total-n;
  const more: string[]=Array.from({length:extra},(_,i)=>i<extra/2?'A':'B');
  for(let i=more.length-1;i>0;i--){const j=randomInt(i+1);[more[i],more[j]]=[more[j],more[i]];}
  for(let i=1;i<=extra;i++){
    const code=prefix+String(n+i).padStart(3,'0');
    await c.query('INSERT INTO trial_tracking.enrollments(participant_id,study_id) VALUES($1,$2)',[code,studyId]);
    await c.query('INSERT INTO trial_tracking.allocation_slots(study_id,ordinal,condition) VALUES($1,$2,$3)',[studyId,n+i,more[i-1]]);
  }
  const all=(await c.query('SELECT * FROM trial_tracking.allocation_slots WHERE study_id=$1 ORDER BY ordinal',[studyId])).rows;
  const out: {participant_id:string;condition:string;link:string}[]=[];
  for(const slot of all){
    const code=prefix+String(slot.ordinal).padStart(3,'0');
    const e=(await c.query('SELECT * FROM trial_tracking.enrollments WHERE study_id=$1 AND participant_id=$2',[studyId,code])).rows[0];
    if(!e || e.revoked || e.data_excluded) throw Error('Missing or restricted enrollment '+code);
    const token=makeToken();
    await c.query(`INSERT INTO trial_tracking.participants(participant_id,token_hash,condition,build_version,is_test,evaluator_type,eligibility_confirmed,participation_agreed,tracking_agreed,prior_finance_learning,study_id) VALUES($1,$2,$3,$4,$5,$6,true,true,true,'unknown',$7)`,[code,await tokenHash(token),slot.condition,STORY_BUILD,study.is_test,study.is_test?'expert':'target_learner',studyId]);
    await c.query('UPDATE trial_tracking.allocation_slots SET participant_id=$3,assigned_at_utc=now() WHERE study_id=$1 AND ordinal=$2',[studyId,slot.ordinal,code]);
    out.push({participant_id:code,condition:slot.condition,link:study.public_origin+'/trial#invite='+token});
  }
  return out;
}
export async function restrictParticipant(c: Client, study: string, code: string, withdraw: boolean) {
  const r=await c.query('UPDATE trial_tracking.enrollments SET revoked=true,data_excluded=data_excluded OR $3 WHERE study_id=$1 AND participant_id=$2 RETURNING participant_id',[study,code,withdraw]);
  if(!r.rowCount) throw Error('Unknown enrolled code');
  await c.query('UPDATE trial_tracking.participants SET revoked=true,data_excluded=data_excluded OR $3 WHERE study_id=$1 AND participant_id=$2',[study,code,withdraw]);
}
export async function rotateInvitation(c: Client, study: string, code: string, token: string) {
  const p=(await c.query('UPDATE trial_tracking.participants SET token_hash=$3 WHERE study_id=$1 AND participant_id=$2 AND NOT revoked AND NOT data_excluded RETURNING participant_id,condition,build_version',[study,code,await tokenHash(token)])).rows[0];
  if(!p) throw Error('No active participant; revoked or withdrawn codes cannot be reactivated');
  return p;
}
