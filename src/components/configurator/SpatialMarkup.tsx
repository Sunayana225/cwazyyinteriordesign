'use client';
import {profileSpatialWork} from '@/lib/spatialWorkProfile';
import {useLayoutEffect,useRef} from 'react';
/** Retain static draft paths during camera changes; update matrices and small overlays only. */
export default function SpatialMarkup({markup}:{markup:string}){
 const host=useRef<HTMLDivElement>(null),definitions=useRef<string[]>([]),studioMarkup=useRef('');
 useLayoutEffect(()=>profileSpatialWork('markup',()=>{const element=host.current;if(!element)return;const old=element.querySelector('svg'),nextDefinitions=markup.match(/<defs[\s>][\s\S]*?<\/defs>/g)??[],previousDefinitions=definitions.current;definitions.current=nextDefinitions;if(!old){studioMarkup.current=/<g data-studio-model="true">[\s\S]*?<\/g><!--studio-model-end-->/.exec(markup)?.[0]??'';element.innerHTML=markup;element.querySelector('[data-studio-model]')?.setAttribute('pointer-events','none');return;}
  const studio=old.querySelector('[data-studio-model]'),studioBlock=/<g data-studio-model="true">[\s\S]*?<\/g><!--studio-model-end-->/.exec(markup)?.[0]??'',reuseStudio=!!studio&&!!studioBlock&&studioBlock===studioMarkup.current,suspendStudio=!!studio&&!studioBlock&&markup.includes('data-render-detail="draft"')&&!markup.includes('data-draft-model=');if(studioBlock||!suspendStudio)studioMarkup.current=studioBlock;
  const active=document.activeElement,focused=active instanceof SVGElement&&element.contains(active)?active:null,model=old.querySelector('[data-draft-model]'),match=/<g data-draft-model="(\d+)" style="([^"]*)">/.exec(markup),reuse=!!model&&!!match&&model.getAttribute('data-draft-model')===match[1];
  const end=reuse?markup.indexOf('</g>',match!.index):-1,reduced=reuse&&end>=0?markup.slice(0,match!.index)+'<g data-draft-placeholder="true"/>'+markup.slice(end+4):markup;
  const oldDefinitions=[...old.querySelectorAll(':scope > defs')];let definitionIndex=0;const compact=(reuseStudio?reduced.replace(studioBlock,'<g data-studio-placeholder="true"/>'):reduced).replace(/<defs[\s>][\s\S]*?<\/defs>/g,block=>{const i=definitionIndex++;if(suspendStudio&&i===1&&block==='<defs></defs>'&&oldDefinitions[i]){nextDefinitions[i]=previousDefinitions[i];return `<defs data-retained-definition="${i}"/>`;}return oldDefinitions[i]&&block===previousDefinitions[i]?`<defs data-retained-definition="${i}"/>`:block;});
  // Generated SVG is trusted application markup. Parse in this document so
  // inserting a finished model does not adopt thousands of foreign-document nodes.
  const fragment=document.createRange().createContextualFragment(compact),next=fragment.firstElementChild;
  if(!next||next.localName!=='svg'||next.namespaceURI!=='http://www.w3.org/2000/svg'){element.innerHTML=markup;element.querySelector('[data-studio-model]')?.setAttribute('pointer-events','none');return;}
  const attributes=(target:Element,source:Element)=>{for(let i=target.attributes.length-1;i>=0;i--){const a=target.attributes[i];if(!source.hasAttribute(a.name))target.removeAttribute(a.name);}for(let i=0;i<source.attributes.length;i++){const a=source.attributes[i];if(target.getAttribute(a.name)!==a.value)target.setAttribute(a.name,a.value);}};
  // Keep unchanged nodes connected: replacing the complete list invalidates layout,
  // focus and browser caches even when nearly every child has been retained.
  const reconcile=(parent:Element,children:Node[])=>{const desired=new Set(children);for(let node=parent.firstChild;node;){const next=node.nextSibling;if(!desired.has(node))parent.removeChild(node);node=next;}let cursor=parent.firstChild;for(const child of children){if(child===cursor)cursor=cursor.nextSibling;else parent.insertBefore(child,cursor);}while(cursor){const next=cursor.nextSibling;parent.removeChild(cursor);cursor=next;}};
  // Label text and guide shapes have stable structure, too. Updating their
  // attributes/text in place avoids invalidating whole nested SVG subtrees.
  const patch=(target:Element,source:Element)=>{attributes(target,source);const previous=Array.from(target.childNodes);const children=Array.from(source.childNodes).map((node,i)=>{const old=previous[i];if(old instanceof Element&&node instanceof Element&&old.tagName===node.tagName){patch(old,node);return old;}if(old?.nodeType===Node.TEXT_NODE&&node.nodeType===Node.TEXT_NODE){if(old.nodeValue!==node.nodeValue)old.nodeValue=node.nodeValue;return old;}return node;});reconcile(target,children);};
  const overlay=old.querySelector('[data-spatial-overlay]'),nextOverlay=next.querySelector('[data-spatial-overlay]');
  if(overlay&&nextOverlay){
   const key=(node:Element)=>['data-spatial-compartment','data-spatial-resize','data-spatial-drawer','data-spatial-drop-wall'].map(a=>node.hasAttribute(a)?`${a}:${node.getAttribute(a)}`:'').find(Boolean);
   const previous=new Map([...overlay.children].flatMap(node=>{const id=key(node);return id?[[id,node] as const]:[];}));
   const oldChildren=Array.from(overlay.children);
   const children=[...nextOverlay.children].map((node,i)=>{const id=key(node),candidate=oldChildren[i],retained=id?previous.get(id):candidate&&!key(candidate)?candidate:undefined;if(!retained||retained.tagName!==node.tagName)return node;patch(retained,node);return retained;});
   reconcile(overlay,children);
  }
  attributes(old,next);if(reuse)model!.setAttribute('style',match![2]);
  const children=[...next.childNodes].map(node=>node===nextOverlay&&overlay?overlay:node instanceof Element&&node.hasAttribute('data-retained-definition')?oldDefinitions[Number(node.getAttribute('data-retained-definition'))]:node instanceof Element&&node.hasAttribute('data-draft-placeholder')&&model?model:node instanceof Element&&node.hasAttribute('data-studio-placeholder')&&studio?studio:node);
  // Keep one completed model hidden behind the GPU preview. Starting a drag
  // need not detach thousands of SVG nodes or destroy their layout objects.
  // Opacity is not inherited; hiding via display would rebuild layout on each edit.
  if(suspendStudio){studio!.setAttribute('opacity','0');studio!.setAttribute('pointer-events','none');studio!.setAttribute('aria-hidden','true');const overlayIndex=children.findIndex(node=>node instanceof Element&&node.hasAttribute('data-spatial-overlay'));children.splice(overlayIndex<0?children.length:overlayIndex,0,studio!);}
  else if(reuseStudio){studio!.removeAttribute('opacity');studio!.removeAttribute('aria-hidden');}
  element.dataset.studioSuspended=String(suspendStudio);reconcile(old,children);const retainedStudio=old.querySelector('[data-studio-model]');if(retainedStudio?.getAttribute('pointer-events')!=='none')retainedStudio?.setAttribute('pointer-events','none');
  if(focused?.isConnected&&document.activeElement!==focused)focused.focus({preventScroll:true});if(reuseStudio)element.dataset.studioReused=String(Number(element.dataset.studioReused??0)+1);if(reuse)element.dataset.spatialReused=String(Number(element.dataset.spatialReused??0)+1);
 }),[markup]);
 return <div ref={host} style={{display:'contents'}} data-spatial-markup="true"/>;
}
