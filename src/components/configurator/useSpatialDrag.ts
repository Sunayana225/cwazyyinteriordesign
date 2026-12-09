'use client';
import {useLayoutEffect,useRef,useState,type PointerEvent,type KeyboardEvent} from 'react';
export type SpatialMove=(wall:string,from:number,to:number)=>Promise<string>;
const target=(element:EventTarget|null)=>element instanceof Element?element.closest('[data-spatial-compartment]')?.getAttribute('data-spatial-compartment')??null:null;
const clearHighlights=(element:HTMLElement)=>element.querySelectorAll('[data-spatial-compartment]').forEach(part=>part.setAttribute('fill-opacity','.06'));
export function useSpatialDrag(enabled:boolean,onMove?:SpatialMove,revision?:unknown){
 const source=useRef<{key:string;pointer?:number}|null>(null),busy=useRef(false);
 const [message,setMessage]=useState('');
 useLayoutEffect(()=>{source.current=null;},[enabled,revision]);
 const drop=async(from:string,to:string|null)=>{
  if(!to){setMessage('Drop onto another compartment. Your design is unchanged.');return;}
  const [wall,index]=from.split(':'),[other,end]=to.split(':');
  if(wall!==other){setMessage('Move compartments within the same wall. Use the canvas for a different wall.');return;}
  if(!onMove||busy.current)return;busy.current=true;
  try{setMessage(await onMove(wall,Number(index),Number(end)));}catch{setMessage('Move could not be checked. Your design is unchanged.');}finally{busy.current=false;}
 };
 return {message,
  onPointerDown:(event:PointerEvent<HTMLDivElement>)=>{if(!enabled||event.button!==0||!event.isPrimary||busy.current)return;const key=target(event.target);if(!key)return;event.preventDefault();source.current={key,pointer:event.pointerId};(event.target as Element).closest('[data-spatial-compartment]')?.setAttribute('fill-opacity','.4');event.currentTarget.setPointerCapture(event.pointerId);},
  onPointerMove:(event:PointerEvent<HTMLDivElement>)=>{if(!enabled||source.current?.pointer!==event.pointerId)return;clearHighlights(event.currentTarget);document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-spatial-compartment]')?.setAttribute('fill-opacity','.4');},
  onPointerUp:(event:PointerEvent<HTMLDivElement>)=>{if(!enabled||source.current?.pointer!==event.pointerId)return;const from=source.current.key;source.current=null;const to=target(document.elementFromPoint(event.clientX,event.clientY));clearHighlights(event.currentTarget);if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);void drop(from,to);},
  onPointerCancel:()=>{source.current=null;},
  onKeyDown:(event:KeyboardEvent<HTMLDivElement>)=>{if(!enabled)return;if(event.key==='Escape'){source.current=null;setMessage('Move cancelled.');return;}if(event.key!=='Enter'&&event.key!==' ')return;const key=target(event.target);if(!key)return;event.preventDefault();if(!source.current){source.current={key};setMessage('Compartment picked up. Focus another compartment and press Enter to drop.');}else{const from=source.current.key;source.current=null;void drop(from,key);}},
 };
}
