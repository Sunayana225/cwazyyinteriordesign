
'use client';
import dynamic from 'next/dynamic';
import {useState,useEffect,useRef} from 'react';
import type {ClosetConfiguration,ClosetLayout} from '@/types/closet';
const PlanningControlsBody=dynamic(()=>import('./PlanningControlsBody'),{loading:()=> <p role="status">Opening room settings…</p>});
export function PlanningControls(props:{config:Partial<ClosetConfiguration>;layout:ClosetLayout;onChange:(c:Partial<ClosetConfiguration>)=>void}){
 const [ready,setReady]=useState(false),[request,setRequest]=useState<{kind:string;id:string}|null>(null);const root=useRef<HTMLDetailsElement>(null);
 useEffect(()=>{const focus=(event:Event)=>{const detail=event.type==='alveo-focus-obstacle'?{kind:'obstacle',id:(event as CustomEvent<string>).detail}:(event as CustomEvent<{kind:string;id:string}>).detail;if(!detail)return;if(root.current)root.current.open=true;setReady(true);setRequest(detail);};window.addEventListener('alveo-focus-obstacle',focus);window.addEventListener('alveo-focus-room-object',focus);window.addEventListener('alveo-open-room-tool',focus);return()=>{window.removeEventListener('alveo-focus-obstacle',focus);window.removeEventListener('alveo-focus-room-object',focus);window.removeEventListener('alveo-open-room-tool',focus);};},[]);
 return <details ref={root} id="studio-room-tools" className="room-settings border rounded p-3 mt-3" onToggle={event=>{if(event.currentTarget.open)setReady(true);}}><summary>Room openings, wall preferences, and sizing assumptions</summary>{ready&&<PlanningControlsBody {...props} focusRequest={request}/>}</details>;
}

export {Measure} from './Measure';
