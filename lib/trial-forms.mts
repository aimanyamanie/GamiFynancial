// Researcher-reviewed transcription of the actual Google Forms response.
// This is not a public consent or survey-completion endpoint.
export const formSources = {
  pre: { study: '1qAzVgtURs3Tc3xaWtV3wCVqLM9DQRsYIDMLmoGrEvg8', test: '1HztknJX66aoTSoTkhq4oVJLIlAaOn0Tm2Mul1zeg010' },
  post: { study: '1qXVls2o2Ny58o7hzrKZUENLSuoLw3Zk7vz5N1zB0PIk', test: '1nRutgtEDwhpneymrbeaJETcCHsxwsmIXW7a6o3shb9c' },
} as const;
// Public responder URL of the study post-play Form (editor formSources.post.study). The published
// frontend must be built with exactly this URL; see tests/production.test.ts.
export const STUDY_PRE_RESPONDER_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSeuCPOmDASLXno2lKRQM_vlOOElrvDqzk8UZ1enYg1CavAa5w/viewform';
export const STUDY_POST_RESPONDER_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSeMKTj6oYuCLyIQCAIAw0sZJ_AZEzI5FRhRQQkvkEzNCYsw3Q/viewform';
export type FormReview = { stage: 'pre'|'post'; participant_id: string; submitted_at_utc: string; source_form_id: string; response_reference: string; reviewed_by: string; answers: Record<string,string> };
export function validateFormReview(input: unknown, now = Date.now()): FormReview {
  const r = input as FormReview;
  if (!r || !['pre','post'].includes(r.stage) || !/^(P0(?:0[1-9]|[12][0-9]|30)|TEST-FORM0(?:0[1-9]|1[0-9]|20))$/.test(r.participant_id ?? '')) throw Error('Invalid stage or code');
  const test = r.participant_id.startsWith('TEST-');
  if (r.source_form_id !== formSources[r.stage][test ? 'test' : 'study']) throw Error('Wrong source form for this code');
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(r.submitted_at_utc ?? '') || !Number.isFinite(Date.parse(r.submitted_at_utc)) || Date.parse(r.submitted_at_utc)>now) throw Error('Use actual submission time converted to UTC, not the review time');
  if (!r.response_reference?.trim() || !r.reviewed_by?.trim()) throw Error('Record the original response reference and reviewer');
  if (!r.answers || typeof r.answers !== 'object' || Object.entries(r.answers).some(([k,v])=>!new RegExp(r.stage==='pre'?'^P[1-5]$':'^Q(?:[1-9]|1[0-4])$').test(k)||typeof v!=='string'||v.length>20000)) throw Error('Invalid answer fields');
  if (r.answers[r.stage==='pre'?'P1':'Q1']!==r.participant_id) throw Error('Answer code mismatch');
  if (r.stage==='pre') {
    for(const [key, values] of Object.entries({P2:['Yes, all apply','No, one or more do not apply'],P3:['Yes, I agree','No, I do not agree'],P4:['Yes','No']})) if(!values.includes(r.answers[key])) throw Error('Missing or invalid eligibility/agreement answer');
  } else if(!['A','B'].includes(r.answers.Q2)) throw Error('Missing assigned-version answer');
  return r;
}
export function preAgreed(r: FormReview) { return r.stage==='pre' && r.answers.P2==='Yes, all apply' && r.answers.P3==='Yes, I agree' && r.answers.P4==='Yes'; }
export function postMatch(r: FormReview, condition: string, endedAt: string|null) {
  if(r.answers.Q2!==condition) return 'version_mismatch';
  if(!endedAt) return 'no_ended_first_attempt';
  if(Date.parse(r.submitted_at_utc)<Date.parse(endedAt)) return 'submitted_before_session_end';
  return 'accepted';
}

// Post-play learning items (multiple choice; new examples not taken from either version).
// Score: 1 = answer key, 0 = any other answer including "Not sure", null = left blank.
export const LEARNING_KEY = {
  Q5: 'Alex can pay from what he kept; Sam cannot cover it all and has to borrow or wait',
  Q6: 'He has less money to spend on things he wants right now',
  Q7: 'From her monthly earnings, because the bill comes every month',
  Q8: 'Put some or all of it back into savings',
} as const;
export function scoreLearning(answers: Record<string,string|undefined>, key: keyof typeof LEARNING_KEY): 0|1|null {
  const v = answers[key];
  if (v === undefined || v === '') return null;
  return v === LEARNING_KEY[key] ? 1 : 0;
}
