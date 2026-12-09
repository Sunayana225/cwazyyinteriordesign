'use client';
import {useEffect,useRef,type TouchEvent as ReactTouchEvent} from 'react';
import {pinchViewport,type Viewport,type PinchStart} from '@/lib/touchViewport';
export function useTouchViewport(view:Viewport,onChange:(view:Viewport)=>void,onStart:()=>Viewport){
 const latest=useRef({view,onChange,onStart});latest.current={view,onChange,onStart};
 const gesture=useRef<PinchStart|null>(null),frame=useRef<number|null>(null),pending=useRef<Viewport|null>(null);
 const actions=useRef({cancel:()=>{}});
 useEffect(()=>{
  const flush=()=>{if(frame.current!==null)cancelAnimationFrame(frame.current);frame.current=null;if(pending.current)latest.current.onChange(pending.current);pending.current=null;};
  const cancel=()=>{const base=gesture.current?.view;if(!base)return;pending.current=null;flush();gesture.current=null;latest.current.onChange(base);};
  actions.current.cancel=cancel;
  const visibility=()=>{if(document.hidden)cancel();};
  const move=(event:TouchEvent)=>{if(!gesture.current)return;pending.current=pinchViewport(gesture.current,Array.from(event.touches,t=>({id:t.identifier,x:t.clientX,y:t.clientY})));if(frame.current===null)frame.current=requestAnimationFrame(()=>{frame.current=null;if(pending.current)latest.current.onChange(pending.current);pending.current=null;});};
  const end=(event:TouchEvent)=>{if(!gesture.current)return;if(event.type==='touchcancel'){cancel();}else if(!gesture.current.points.every(p=>Array.from(event.touches).some(t=>p.id===t.identifier))){flush();gesture.current=null;}};
  window.addEventListener('blur',cancel);window.addEventListener('resize',cancel);document.addEventListener('visibilitychange',visibility);window.addEventListener('touchmove',move,{passive:true});window.addEventListener('touchend',end);window.addEventListener('touchcancel',end);
  return()=>{window.removeEventListener('blur',cancel);window.removeEventListener('resize',cancel);document.removeEventListener('visibilitychange',visibility);window.removeEventListener('touchmove',move);window.removeEventListener('touchend',end);window.removeEventListener('touchcancel',end);if(frame.current!==null)cancelAnimationFrame(frame.current);gesture.current=null;pending.current=null;};
 },[]);
 return {cancelGesture:()=>actions.current.cancel(),isActive:()=>gesture.current!==null,onTouchStart:(event:ReactTouchEvent<HTMLDivElement>)=>{if(event.touches.length!==2||gesture.current)return;const box=event.currentTarget.getBoundingClientRect(),base=latest.current.onStart();gesture.current={view:base,center:{x:box.x+box.width/2,y:box.y+box.height/2},points:Array.from(event.touches,t=>({id:t.identifier,x:t.clientX,y:t.clientY})).slice(0,2) as PinchStart['points']};}};
}
