import {supplierIssue,type SupplierSelection} from './supplierSettings';
import {hardwareIssue,type HardwareOptions} from './hardwareSettings';
/** Browser-side public feeds only: no server proxy, credentials, redirects or
 * automatic writes. A fetched catalog still needs the normal preview/apply. */
export async function fetchCatalogFeed(address:string,kind:'materials'|'hardware',signal:AbortSignal,now=new Date()):Promise<string>{
 const url=new URL(address);if(url.protocol!=='https:'||url.username||url.password||url.href.length>500)throw new Error('Use a public HTTPS catalog URL without embedded credentials.');
 const controller=new AbortController(),abort=()=>controller.abort();signal.addEventListener('abort',abort,{once:true});if(signal.aborted)controller.abort();const timer=setTimeout(abort,20000);
 try{
  const response=await fetch(url.href,{credentials:'omit',redirect:'error',cache:'no-store',signal:controller.signal,headers:{Accept:'application/json'}});
  if(!response.ok)throw new Error(`Catalog request returned HTTP ${response.status}.`);
  if(Number(response.headers.get('content-length')??0)>200000)throw new Error('Catalog exceeds 200 KB.');
  const reader=response.body?.getReader();if(!reader)throw new Error('Catalog response is empty.');const chunks:Uint8Array[]=[];let size=0;
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>200000){await reader.cancel();throw new Error('Catalog exceeds 200 KB.');}chunks.push(value);}
  if(controller.signal.aborted)throw new Error('Catalog request was cancelled or timed out.');
  const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
  const value=JSON.parse(new TextDecoder().decode(bytes)),issue=kind==='materials'?supplierIssue(value):hardwareIssue(value);if(issue)throw new Error(issue);
  const evidence={retrievedFrom:url.href,retrievedAt:now.toISOString()};
  return JSON.stringify(kind==='materials'?{...value,catalog:{...(value as SupplierSelection).catalog,...evidence}}:{...(value as HardwareOptions),...evidence});
 }finally{controller.abort();clearTimeout(timer);signal.removeEventListener('abort',abort);}
}
