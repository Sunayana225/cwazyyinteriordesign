 'use client';
import dynamic from 'next/dynamic';
import {useState} from 'react';
import type {ClosetConfiguration,ClosetLayout} from '@/types/closet';
const InventoryPlanningBody=dynamic(()=>import('./InventoryPlanningBody'),{loading:()=> <p role="status">Opening household inventory…</p>});
const MeasuredCollections=dynamic(()=>import('./MeasuredCollections'));
export function InventoryPlanning(props:{config:Partial<ClosetConfiguration>;layout:ClosetLayout;onChange:(patch:Partial<ClosetConfiguration>)=>void}){
 const [ready,setReady]=useState(false),[measuredReady,setMeasuredReady]=useState(false);
 return <details id="studio-inventory-tools" className="border rounded p-3 my-3" onToggle={event=>{if(event.currentTarget.open)setReady(true);}}><summary>Household, seasonal inventory, and reserve capacity</summary>
  <details className="border rounded p-2 my-3" id="studio-measured-tools" onToggle={event=>{if(event.currentTarget.open)setMeasuredReady(true);}}><summary>Measured collections and custom items</summary>{measuredReady&&<MeasuredCollections {...props}/>}</details>
  {ready&&<InventoryPlanningBody {...props}/>}
 </details>;
}
