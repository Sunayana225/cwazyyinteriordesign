 'use client';
import dynamic from 'next/dynamic';
import {useEffect,useRef,useState} from 'react';
import type {ClosetConfiguration,ClosetLayout} from '@/types/closet';
const LayoutInsightsBody=dynamic(()=>import('./LayoutInsightsBody'),{loading:()=> <p role="status">Opening design evidence…</p>});
export function LayoutInsights(props:{layout:ClosetLayout;config:Partial<ClosetConfiguration>;onChange?:(patch:Partial<ClosetConfiguration>)=>void;onZone?:(wall:string,index:number)=>void}){
 const [ready,setReady]=useState(false),[previous,setPrevious]=useState<ClosetLayout|null>(null),last=useRef(props.layout);
 useEffect(()=>{if(last.current!==props.layout){setPrevious(last.current);last.current=props.layout;}},[props.layout]);
 return <details id="studio-fit-tools" className="border rounded p-3 my-3" onToggle={event=>{if(event.currentTarget.open)setReady(true);}}><summary>Capacity assumptions, allocation, and alternatives</summary>{ready&&<LayoutInsightsBody {...props} previous={previous}/>}</details>;
}
