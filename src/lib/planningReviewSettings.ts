export interface PlanningReview {version:1;reviewer:string;reviewedAt:string;outcome:'accepted-for-coordination'|'changes-requested';notes:string;snapshot:string;}
export function reviewIssue(value:unknown):string|null {
 if(value===undefined)return null;if(!value||typeof value!=='object'||Array.isArray(value))return 'planning.review';const v=value as PlanningReview;
 if(v.version!==1||typeof v.reviewer!=='string'||!v.reviewer.trim()||v.reviewer.length>120||!['accepted-for-coordination','changes-requested'].includes(v.outcome)||typeof v.notes!=='string'||v.notes.length>2000||typeof v.snapshot!=='string'||!v.snapshot||v.snapshot.length>200000||typeof v.reviewedAt!=='string'||!Number.isFinite(Date.parse(v.reviewedAt))||new Date(v.reviewedAt).toISOString()!==v.reviewedAt)return 'planning.review: invalid reviewer, outcome, timestamp or bounded snapshot';
 return null;
}
export const canonicalReview=(v:PlanningReview):PlanningReview=>({version:1,reviewer:v.reviewer,reviewedAt:v.reviewedAt,outcome:v.outcome,notes:v.notes,snapshot:v.snapshot});
