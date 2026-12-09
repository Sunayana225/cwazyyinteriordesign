/** Keep the nearest distinct proposals before spending expensive validation work. */
export function distinctCandidates<T>(candidates: readonly T[], key: (value:T)=>string, distance:(value:T)=>number, limit:number):T[]{
 if(!Number.isFinite(limit)||limit<1)return [];
 const unique=new Map<string,T>();
 for(const candidate of candidates){const score=distance(candidate);if(!Number.isFinite(score))continue;const id=key(candidate),previous=unique.get(id);if(previous===undefined||score<distance(previous))unique.set(id,candidate);}
 return [...unique.values()].sort((a,b)=>distance(a)-distance(b)).slice(0,Math.floor(limit));
}
