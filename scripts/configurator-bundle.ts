/** Route manifests can register unrelated pages. Follow only this route and its layouts. */
export function configuratorChunks(source:string):string[]{
 const marker='globalThis.__RSC_MANIFEST["/configure/page"]=';
 const start=source.indexOf(marker);if(start<0)throw new Error('Missing configurator manifest assignment');
 const manifest=JSON.parse(source.slice(start+marker.length).trim().replace(/;$/,'')) as {clientModules?:Record<string,{chunks?:unknown}>};
 if(!manifest.clientModules||typeof manifest.clientModules!=='object')throw new Error('Missing client module map');
 const selected=new Set<string>();let route=false;
 for(const entry of Object.values(manifest.clientModules)){
  if(!Array.isArray(entry.chunks))throw new Error('Invalid client chunk list');
  const chunks=entry.chunks.filter((value):value is string=>typeof value==='string'&&value.startsWith('static/chunks/'));
  const ownPage=chunks.some(file=>/^static\/chunks\/app\/configure\/page-[^/]+\.js$/.test(file));
  const ownLayout=chunks.some(file=>/^static\/chunks\/app\/(configure\/)?layout-[^/]+\.js$/.test(file));
  if(!ownPage&&!ownLayout)continue;route ||= ownPage;
  for(const file of chunks){if(file.includes('..')||file.includes('\\')||!file.endsWith('.js'))throw new Error('Invalid chunk path');selected.add(file);}
 }
 if(!route)throw new Error('Missing configurator page chunks');
 return [...selected].sort();
}
