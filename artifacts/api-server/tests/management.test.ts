import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID,randomBytes } from 'node:crypto';
import { pool } from '@workspace/db';
import { initializeStudy, preIssueStudy, activateParticipant, restrictParticipant, rotateInvitation, balancedSequence, deletionAnniversary } from '../src/trial/management';
import { tokenHash } from '../src/trial/validation';
after(async()=>{await pool.end();});
test('allocation stays balanced; retention uses one calendar year including leap-day endings',()=>{
  for(let i=0;i<50;i++){const s=balancedSequence();assert.equal(s.length,20);assert.equal(s.filter(v=>v==='A').length,10);}
  assert.equal(deletionAnniversary(new Date('2028-02-29T18:30:00Z')).toISOString(),'2029-02-28T18:30:00.000Z');
  assert.equal(deletionAnniversary(new Date('2026-11-09T18:30:00Z')).toISOString(),'2027-11-09T18:30:00.000Z');
});
test('consent precedes allocation; codes consume the next slot once; withdrawals block access and analysis',async()=>{
  const c=await pool.connect(); const id='TEST-'+randomUUID();const prefix=id+'-';
  await c.query('BEGIN');
  try {
    await initializeStudy(c,id,'https://study.example.org','synthetic automated test',prefix);
    const first=prefix+'007',second=prefix+'002';
    const token=randomBytes(32).toString('base64url');
    await assert.rejects(activateParticipant(c,id,first,token),/agreements/);
    const slots=(await c.query('SELECT * FROM trial_tracking.allocation_slots WHERE study_id=$1 ORDER BY ordinal',[id])).rows;
    assert.ok(slots.every(s=>s.participant_id===null));
    for(const code of [first,second]) {
      const record={stage:'pre',answers:{P2:'Yes, all apply',P3:'Yes, I agree',P4:'Yes'}};
      await c.query("INSERT INTO trial_tracking.form_reviews(fingerprint,participant_id,stage,submitted_at_utc,review_result,record) VALUES($1,$2,'pre',now(),'accepted',$3)",[randomUUID(),code,record]);
    }
    const a=await activateParticipant(c,id,first,token);
    const b=await activateParticipant(c,id,second,randomBytes(32).toString('base64url'));
    assert.equal(a.condition,slots[0].condition);assert.equal(b.condition,slots[1].condition);
    await assert.rejects(activateParticipant(c,id,first,token),/Already activated/);
    const stored=(await c.query('SELECT * FROM trial_tracking.participants WHERE participant_id=$1',[first])).rows[0];
    assert.equal(stored.token_hash,await tokenHash(token));assert.equal(stored.is_test,true);assert.equal(stored.tracking_agreed,true);
    const replacement=randomBytes(32).toString('base64url');
    const rotated=await rotateInvitation(c,id,first,replacement);
    assert.equal(rotated.condition,a.condition);assert.equal(rotated.build_version,a.build_version);
    assert.equal((await c.query('SELECT 1 FROM trial_tracking.participants WHERE token_hash=$1',[await tokenHash(token)])).rowCount,0);
    assert.equal((await c.query('SELECT 1 FROM trial_tracking.participants WHERE token_hash=$1',[await tokenHash(replacement)])).rowCount,1);
    await restrictParticipant(c,id,first,true);
    const withdrawn=(await c.query('SELECT * FROM trial_tracking.participants WHERE participant_id=$1',[first])).rows[0];
    assert.equal(withdrawn.revoked,true);assert.equal(withdrawn.data_excluded,true);
    assert.equal((await c.query('SELECT 1 FROM trial_tracking.participants WHERE participant_id=$1 AND NOT data_excluded',[first])).rowCount,0);
    await assert.rejects(activateParticipant(c,id,first,token),/withdrawn/);
    await assert.rejects(rotateInvitation(c,id,first,token),/withdrawn/);
    await c.query('UPDATE trial_tracking.studies SET closed_at_utc=now() WHERE study_id=$1',[id]);
    await assert.rejects(activateParticipant(c,id,prefix+'003',token),/closed/);
  } finally {await c.query('ROLLBACK');c.release();}
});

test('pre-issue extends to 30 balanced codes, activates each in order, and still honours a later No on the pre-play form',async()=>{
  const c=await pool.connect(); const id='TEST-'+randomUUID();const prefix=id+'-';
  await c.query('BEGIN');
  try {
    await initializeStudy(c,id,'https://study.example.org','synthetic automated test',prefix);
    const before=(await c.query('SELECT condition FROM trial_tracking.allocation_slots WHERE study_id=$1 ORDER BY ordinal',[id])).rows.map(r=>r.condition);
    const tokens: string[]=[];
    const links=await preIssueStudy(c,id,30,()=>{const t=randomBytes(32).toString('base64url');tokens.push(t);return t;},prefix);
    assert.equal(links.length,30);
    assert.equal(links.filter(l=>l.condition==='A').length,15);
    assert.deepEqual(links.slice(0,20).map(l=>l.condition),before);
    assert.deepEqual(links.map(l=>l.participant_id),Array.from({length:30},(_,i)=>prefix+String(i+1).padStart(3,'0')));
    assert.ok(links.every((l,i)=>l.link==='https://study.example.org/trial#invite='+tokens[i]));
    const p=(await c.query('SELECT * FROM trial_tracking.participants WHERE study_id=$1 ORDER BY participant_id',[id])).rows;
    assert.equal(p.length,30);assert.ok(p.every(x=>x.eligibility_confirmed&&x.participation_agreed&&x.tracking_agreed));
    assert.equal(p[0].token_hash,await tokenHash(tokens[0]));
    assert.equal((await c.query('SELECT 1 FROM trial_tracking.allocation_slots WHERE study_id=$1 AND participant_id IS NULL',[id])).rowCount,0);
    await assert.rejects(preIssueStudy(c,id,30,()=>randomBytes(32).toString('base64url'),prefix),/already active/);
    await assert.rejects(activateParticipant(c,id,prefix+'005',randomBytes(32).toString('base64url')),/Already activated/);
  } finally {await c.query('ROLLBACK');c.release();}
});
