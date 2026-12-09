'use client';
import {useMemo,useState} from 'react';
import type {ClosetLayout,UserPreferences} from '@/types/closet';
import {prepareSpatialScene,renderSpatial} from '@/renderer/SpatialRenderer';
import {useSpatialDrag,type SpatialMove} from './useSpatialDrag';

export default function OptionSpatialPreview({layout,preferences,id,title,onRearrange}:{layout:ClosetLayout;preferences?:UserPreferences;id:string;title:string;onRearrange?:SpatialMove}){
 const [angle,setAngle]=useState(-25);
 const [rearrange,setRearrange]=useState(false),drag=useSpatialDrag(rearrange,onRearrange,layout);
 const scene=useMemo(()=>prepareSpatialScene(layout,preferences?.stylePreference),[layout,preferences?.stylePreference]);
 const svg=useMemo(()=>renderSpatial(layout,{compartments:rearrange,idPrefix:`choice-3d-${id}`,style:preferences?.stylePreference,woodFinish:preferences?.woodFinish,hardwareFinish:preferences?.hardwareFinish,angle,elevation:30,labels:false,lighting:'warm',detail:'studio'},scene),[layout,rearrange,id,preferences?.stylePreference,preferences?.woodFinish,preferences?.hardwareFinish,angle,scene]);
 return <div className="my-3"><div className="[&>svg]:w-full [&>svg]:h-auto" role={rearrange?'group':'img'} aria-label={`${title} 3D preview`} onPointerDown={drag.onPointerDown} onPointerMove={drag.onPointerMove} onPointerUp={drag.onPointerUp} onPointerCancel={drag.onPointerCancel} onKeyDown={drag.onKeyDown} dangerouslySetInnerHTML={{__html:svg}}/><label className="block text-sm">Rotate {title}<input className="block w-full" aria-label={`Rotate ${title}`} type="range" min="-180" max="180" value={angle} onChange={e=>setAngle(Number(e.target.value))}/></label>{onRearrange&&<label className="block text-sm"><input type="checkbox" checked={rearrange} onChange={e=>setRearrange(e.target.checked)}/> Rearrange {title} in 3D</label>}{rearrange&&<p className="text-xs">Drag a bay onto another on the same wall. Or focus a bay, press Enter, then focus the destination and press Enter. Preview edits apply only when you choose this option.</p>}{drag.message&&<p role="status">{drag.message}</p>}</div>;
}
