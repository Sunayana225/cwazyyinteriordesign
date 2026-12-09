'use client';
import {useLayoutEffect,useRef} from 'react';
import type {SpatialOptions,SpatialScene} from '@/renderer/SpatialRenderer';
import {createSpatialGPU,type GPUViewport} from '@/renderer/spatialGPU';
import {FrameScheduler} from '@/lib/frameScheduler';
import {IdleWork} from '@/lib/idleWork';
export default function SpatialGPU({scene,options,active,onAvailable,prepareForResize=false}:{scene:SpatialScene;options:SpatialOptions;active:boolean;prepareForResize?:boolean;onAvailable:(available:boolean)=>void}){
 const viewport=useRef<GPUViewport|null>(null);
 const observed=useRef(false);
 const scheduler=useRef<FrameScheduler|null>(null),preparation=useRef<IdleWork|null>(null);
 const visible=useRef(true),canvas=useRef<HTMLCanvasElement>(null),renderer=useRef<ReturnType<typeof createSpatialGPU>|null>(null),latest=useRef({scene,options,active,onAvailable,prepareForResize});latest.current={scene,options,active,onAvailable,prepareForResize};
 useLayoutEffect(()=>{const element=canvas.current;if(!element)return;observed.current=false;let disposed=false;const draw=()=>{if(disposed||!latest.current.active||!visible.current||document.hidden)return;try{renderer.current?.draw(latest.current.scene,latest.current.options,observed.current?viewport.current??undefined:undefined);}catch{renderer.current?.dispose();renderer.current=null;latest.current.onAvailable(false);}};
  const frames=new FrameScheduler(draw),idle=new IdleWork(()=>{
   if(disposed||latest.current.active||!visible.current||document.hidden)return;
   try{renderer.current?.prepareResize(latest.current.scene,latest.current.options,observed.current?viewport.current??undefined:undefined,latest.current.prepareForResize);}
   catch{renderer.current?.dispose();renderer.current=null;latest.current.onAvailable(false);}
  });scheduler.current=frames;preparation.current=idle;const schedule=()=>{if(latest.current.active){idle.cancel();frames.schedule();}else if(visible.current&&!document.hidden)idle.schedule();};
  const initialize=()=>{try{renderer.current=createSpatialGPU(element);schedule();latest.current.onAvailable(!!renderer.current);}catch{latest.current.onAvailable(false);}};
  const lost=(event:Event)=>{event.preventDefault();frames.cancel();idle.cancel();renderer.current?.dispose();renderer.current=null;latest.current.onAvailable(false);};const restored=()=>{renderer.current?.dispose();renderer.current=null;initialize();};
  element.addEventListener('webglcontextlost',lost);element.addEventListener('webglcontextrestored',restored);initialize();let observer:ResizeObserver|null=null,intersection:IntersectionObserver|null=null;
  try{if(typeof ResizeObserver!=='undefined'){observer=new ResizeObserver(entries=>{const entry=entries.find(e=>e.target===element);if(entry){viewport.current={width:entry.contentRect.width,height:entry.contentRect.height};observed.current=true;}schedule();});observer.observe(element);}}catch{observer?.disconnect();observer=null;observed.current=false;}
  try{if(typeof IntersectionObserver!=='undefined'){intersection=new IntersectionObserver(entries=>{visible.current=entries.some(entry=>entry.isIntersecting);element.dataset.viewportVisible=String(visible.current);if(visible.current)schedule();else{frames.cancel();idle.cancel();}});intersection.observe(element);}}catch{intersection?.disconnect();intersection=null;visible.current=true;}
  window.addEventListener('resize',schedule);document.addEventListener('visibilitychange',schedule);
  return()=>{disposed=true;frames.dispose();idle.dispose();preparation.current=null;scheduler.current=null;observer?.disconnect();intersection?.disconnect();window.removeEventListener('resize',schedule);document.removeEventListener('visibilitychange',schedule);element.removeEventListener('webglcontextlost',lost);element.removeEventListener('webglcontextrestored',restored);const owned=renderer.current;owned?.dispose();renderer.current=null;queueMicrotask(()=>{if(!element.isConnected)owned?.dispose(true);});};
 },[]);
 useLayoutEffect(()=>{if(!active||!visible.current||document.hidden){scheduler.current?.cancel();renderer.current?.resetQuality();if(!active&&visible.current&&!document.hidden)preparation.current?.schedule();else preparation.current?.cancel();return;}preparation.current?.cancel();scheduler.current?.schedule();},[scene,options,active,prepareForResize]);
 return <canvas ref={canvas} aria-hidden="true" data-spatial-gpu="true" style={{position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none',visibility:active?'visible':'hidden'}}/>;
}
