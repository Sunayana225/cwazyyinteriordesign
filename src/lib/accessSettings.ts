export interface AccessOptions {minimumReach:number;maximumReach:number;serviceClearance:number;drawerExtension:number;maximumRatedSpan:number;shelfRatedKg:number;plannedShelfKg:number;ratingSource:string;}
export const DEFAULT_ACCESS:AccessOptions={minimumReach:15,maximumReach:72,serviceClearance:18,drawerExtension:1,maximumRatedSpan:32,shelfRatedKg:0,plannedShelfKg:0,ratingSource:''};
export function accessIssue(value:unknown):string|null{
  if(value===undefined)return null;if(!value||typeof value!=='object'||Array.isArray(value))return 'planning.access';
  const p=value as Record<string,unknown>;
  for(const key of Object.keys(DEFAULT_ACCESS).filter(key=>key!=='ratingSource')){const n=p[key],max=key==='drawerExtension'?1.5:key==='maximumReach'||key==='minimumReach'?600:key==='shelfRatedKg'||key==='plannedShelfKg'?10000:1200;if(typeof n!=='number'||!Number.isFinite(n)||n<0||n>max||(key==='drawerExtension'&&n<.25))return 'planning.access.'+key;}
  if(Number(p.minimumReach)>Number(p.maximumReach))return 'planning.access.minimumReach';
  if(typeof p.ratingSource!=='string'||p.ratingSource.length>160)return 'planning.access.ratingSource';
  return null;
}
export function canonicalAccess(options:AccessOptions):AccessOptions{return Object.fromEntries(Object.keys(DEFAULT_ACCESS).map(key=>[key,options[key as keyof AccessOptions]])) as unknown as AccessOptions;}
