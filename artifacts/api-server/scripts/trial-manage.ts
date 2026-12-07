// Private, operator-only CLI. JSON requests are previewed unless --apply is supplied.
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { pool } from '@workspace/db';
import { MANAGEMENT_LOCK, initializeStudy, preIssueStudy, activateParticipant, restrictParticipant, rotateInvitation, deletionAnniversary } from '../src/trial/management';
const [file, flag] = process.argv.slice(2);
const c=await pool.connect();
try {
  if(!file || (flag && flag!=='--apply')) throw Error('Use trial:manage private-request.json [--apply]');
  const r=JSON.parse(await readFile(file,'utf8'));
  if(r.study_id!=='capstone-2026' || !['init','status','preissue','activate','rotate','revoke','withdraw','close'].includes(r.action)) throw Error('Invalid study/action');
  if(!r.actor?.trim() || !r.reference?.trim()) throw Error('Actor and non-identifying audit reference required');
  if(r.action!=='status' && flag && process.env.TRIAL_ADMIN_ENABLE_STUDY!=='true') throw Error('Set TRIAL_ADMIN_ENABLE_STUDY=true deliberately for real management writes');
  if(['activate','rotate','revoke','withdraw'].includes(r.action) && !/^P0(?:0[1-9]|[12][0-9]|30)$/.test(r.participant_id??'')) throw Error('Use an issued P001–P030 code');
  await c.query('BEGIN');
  await c.query('SELECT pg_advisory_xact_lock($1)',[MANAGEMENT_LOCK]);
  let result: unknown={action:r.action,preview:!flag};
  let invitation: unknown;
  if(r.action==='init') {
    await initializeStudy(c,r.study_id,r.public_origin,r.reference);
    result={action:'init',codes:20,allocation:'concealed 10 A / 10 B; no versions assigned or access activated',preview:!flag};
  } else {
    const study=(await c.query('SELECT * FROM trial_tracking.studies WHERE study_id=$1 FOR UPDATE',[r.study_id])).rows[0];
    if(!study || study.is_test) throw Error('Initialize the real study on the correct database first');
    if(r.action==='status') {
      result=(await c.query(`SELECT e.participant_id,e.revoked,e.data_excluded,p.condition,p.invited_at_utc,s.session_id,s.terminal_status,s.survey_confirmed_at_utc,
       (SELECT review_result FROM trial_tracking.form_reviews f WHERE f.participant_id=e.participant_id AND f.stage='pre' ORDER BY submitted_at_utc DESC,reviewed_at_utc DESC LIMIT 1) AS clearance
       FROM trial_tracking.enrollments e LEFT JOIN trial_tracking.participants p USING(participant_id)
       LEFT JOIN trial_tracking.sessions s ON s.participant_id=e.participant_id AND s.attempt_type='first'
       WHERE e.study_id=$1 ORDER BY e.participant_id`,[r.study_id])).rows;
    } else if(r.action==='preissue') {
      const links=await preIssueStudy(c,r.study_id,r.total??30,()=>randomBytes(32).toString('base64url'));
      const counts={A:links.filter(l=>l.condition==='A').length,B:links.filter(l=>l.condition==='B').length};
      result={action:'preissue',codes:links.length,counts,preview:!flag};
      if(flag) {
        const dir=path.resolve('.local/trial-private');
        await mkdir(dir,{recursive:true,mode:0o700});
        const output=path.join(dir,`STUDY-LINKS-${Date.now()}.txt`);
        const lines=['Private: hand out codes strictly in order (P001, P002, ...). Do not share this file.','',...links.map(l=>`${l.participant_id} | Version ${l.condition} | ${l.link}`)];
        await writeFile(output,lines.join('\n')+'\n',{flag:'wx',mode:0o600});
        result={...result as object,private_file:output,note:'Links are valid only after this command reports success.'};
      }
    } else if(r.action==='activate') {
      invitation=await activateParticipant(c,r.study_id,r.participant_id,randomBytes(32).toString('base64url'));
    } else if(r.action==='rotate') {
      if(study.closed_at_utc) throw Error('Study closed');
      const token=randomBytes(32).toString('base64url');
      const p=await rotateInvitation(c,r.study_id,r.participant_id,token);
      invitation={...p,link:study.public_origin+'/trial#invite='+token};
    } else if(r.action==='revoke' || r.action==='withdraw') {
      await restrictParticipant(c,r.study_id,r.participant_id,r.action==='withdraw');
      result={action:r.action,participant_id:r.participant_id,preview:!flag,note:r.action==='withdraw'?'Excluded from future exports. Remove prior exports/scoring copies and update reports separately.':'Access blocked; records retained for analysis.'};
    } else if(r.action==='close') {
      if(study.closed_at_utc) throw Error('Testing end already recorded; do not silently extend retention');
      const ended=new Date(r.actual_end_utc);
      if(!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(r.actual_end_utc??'') || !Number.isFinite(+ended) || +ended>Date.now() || +ended<+study.created_at_utc) throw Error('Use the actual testing end in UTC, after study creation and not in the future');
      // Lock all study participants: in-flight tracking transactions finish before closure.
      await c.query('SELECT participant_id FROM trial_tracking.participants WHERE study_id=$1 FOR UPDATE',[r.study_id]);
      const last=(await c.query(`SELECT max(t) AS latest FROM (
        SELECT s.started_at_utc AS t FROM trial_tracking.sessions s JOIN trial_tracking.participants p USING(participant_id) WHERE p.study_id=$1
        UNION ALL SELECT e.received_at_utc FROM trial_tracking.events e JOIN trial_tracking.sessions s USING(session_id) JOIN trial_tracking.participants p USING(participant_id) WHERE p.study_id=$1
        UNION ALL SELECT f.submitted_at_utc FROM trial_tracking.form_reviews f JOIN trial_tracking.enrollments e USING(participant_id) WHERE e.study_id=$1
      ) activity`,[r.study_id])).rows[0]?.latest;
      if(last && +ended<+last) throw Error('Testing end precedes recorded activity');
      const deletion=deletionAnniversary(ended);
      await c.query('UPDATE trial_tracking.studies SET closed_at_utc=$2,deletion_due_at_utc=$3 WHERE study_id=$1',[r.study_id,ended,deletion]);
      result={action:'close',actual_end_utc:ended.toISOString(),deletion_due_at_utc:deletion.toISOString(),preview:!flag,note:'Communicate these dates. Deletion is a documented manual operation across DB, Forms, contact list and exports; no automatic purge.'};
    }
  }
  if(r.action!=='status') await c.query('INSERT INTO trial_tracking.management_audit(study_id,participant_id,action,actor,reference) VALUES($1,$2,$3,$4,$5)',[r.study_id,r.participant_id??null,r.action,r.actor,r.reference]);
  if(invitation && flag) {
    const dir=path.resolve('.local/trial-private/invitations');
    await mkdir(dir,{recursive:true,mode:0o700});
    const output=path.join(dir,`${r.participant_id}-${Date.now()}.json`);
    await writeFile(output,JSON.stringify(invitation,null,2),{flag:'wx',mode:0o600});
    result={action:r.action,participant_id:r.participant_id,private_file:output,note:'Only send after successful commit. If this command errors, discard the file; its link may not be valid.'};
  }
  await c.query(flag?'COMMIT':'ROLLBACK');
  console.log(JSON.stringify(result,null,2));
} catch(e) { await c.query('ROLLBACK'); console.error('Management failed:',(e as {code?:string}).code ?? (e as Error).message); process.exitCode=1; }
finally {c.release();await pool.end();}
