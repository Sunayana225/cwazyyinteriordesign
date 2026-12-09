'use client';
import SpatialMarkup from './SpatialMarkup';
import { downloadText } from '@/lib/download';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ClosetLayout, UserPreferences } from '@/types/closet';
import { createSpatialCamera } from '@/lib/spatialCamera';
import { prepareSpatialScene, renderSpatial } from '@/renderer/SpatialRenderer';
import { drawerTargets,closedFrontDrawerIds } from '@/lib/drawers';
import { circulation } from '@/lib/roomGeometry';
import { FINISHES, WOOD_OPTIONS } from '@/lib/design';
import {SPATIAL_VIEW_KEY,readSpatialView,serializeSpatialView,type SpatialView} from '@/lib/spatialView';
import {spatialPresentation} from '@/renderer/SpatialPresentation';
import {architecturalDrawingSet} from '@/renderer/ArchitecturalDrawingSet';
import type {CupboardElement} from '@/lib/freeform';
import {FITTING_NAMES} from '@/lib/cabinetFittings';
import {cabinetFittingReport} from '@/lib/cabinetFittingReport';
import {useSpatialDrag,type SpatialMove} from './useSpatialDrag';

export function SpatialPreview({layout,preferences,onDrawerClick,onFinishChange,onComponentChange,onRearrange,onEditElements}:{layout:ClosetLayout;preferences?:UserPreferences;onDrawerClick?:(id:string)=>void;onFinishChange?:(finish:UserPreferences['woodFinish'])=>void;onComponentChange?:(wallId:string,elementId:string,patch:Pick<CupboardElement,'front'|'fitting'>)=>void;onRearrange?:SpatialMove;onEditElements?:()=>void}) {
  const [rearrange,setRearrange]=useState(false);
  const [sectionEnabled,setSectionEnabled]=useState(false),[sectionHeight,setSectionHeight]=useState(48);
  const maximumSectionHeight=Math.max(1,...layout.walls.map(w=>w.height));
  const [separation,setSeparation]=useState(0);
  const cutHeight=sectionEnabled?Math.max(1,Math.min(maximumSectionHeight,sectionHeight)):undefined;
  const spatialDrag=useSpatialDrag(rearrange,onRearrange,layout);
  const [{angle,elevation},setCamera]=useState({angle:-25,elevation:33});
  const [zoom,setZoom]=useState(100),[labels,setLabels]=useState(true),[islandOnly,setIslandOnly]=useState(false);
  const [hiddenWalls,setHiddenWalls]=useState<string[]>([]),[dragMode,setDragMode]=useState(false);
  const [lighting,setLighting]=useState<'daylight'|'warm'|'gallery'>('daylight');
  const [drawingStyle,setDrawingStyle]=useState<'material'|'architectural'|'blueprint'>('material');
  const [interacting,setInteracting]=useState(false),[downloadError,setDownloadError]=useState('');
  const [savedView,setSavedView]=useState<SpatialView|null>(null),[viewNotice,setViewNotice]=useState('');
  useEffect(()=>{try{setSavedView(readSpatialView(localStorage.getItem(SPATIAL_VIEW_KEY)));}catch{setViewNotice('Saved camera settings are unavailable. You can still use all camera controls.');}},[]);
  const drag=useRef<{x:number;y:number;angle:number;elevation:number;id:number}|null>(null),moved=useRef(false);
  const camera=useMemo(()=>createSpatialCamera({angle:-25,elevation:33},setCamera,{request:callback=>requestAnimationFrame(callback),cancel:id=>cancelAnimationFrame(id),reducedMotion:()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches},setInteracting),[]);
  useEffect(()=>()=>camera.stop(),[camera]);
  const scene=useMemo(()=>prepareSpatialScene(layout,preferences?.stylePreference,cutHeight,separation),[layout,preferences?.stylePreference,cutHeight,separation]);
  const fittings=layout.walls.flatMap(w=>w.zones.filter(z=>z.elementId&&(z.front||z.fitting)).map(z=>({wall:w,zone:z}))),fittingReport=useMemo(()=>cabinetFittingReport(layout),[layout]);
  const blockedDrawers=closedFrontDrawerIds(layout),visibleDrawers=drawerTargets(layout).filter(d=>!blockedDrawers.has(d.id)&&!hiddenWalls.includes(d.id.split(':')[0])&&(!islandOnly||d.id.startsWith('island-unit:')));
  const island=layout.walls.find(w=>w.wallId==='island-unit'&&w.zones.length);
  const options={sectionHeight:cutHeight,separation,drawingStyle,angle,elevation,labels,islandOnly:!!island&&islandOnly,hiddenWalls,style:preferences?.stylePreference,woodFinish:preferences?.woodFinish,hardwareFinish:preferences?.hardwareFinish,lighting};
  const emptyView=!layout.walls.some(w=>w.zones.length&&(!islandOnly||w.wallId==='island-unit')&&!hiddenWalls.includes(w.wallId));
  const svg=useMemo(()=>renderSpatial(layout,{sectionHeight:cutHeight,separation,compartments:rearrange,drawingStyle,angle,elevation,labels,islandOnly:!!island&&islandOnly,hiddenWalls,style:preferences?.stylePreference,woodFinish:preferences?.woodFinish,hardwareFinish:preferences?.hardwareFinish,interactive:!!onDrawerClick&&!rearrange,lighting,detail:interacting?'draft':'studio'},scene),[layout,cutHeight,separation,rearrange,drawingStyle,angle,elevation,labels,islandOnly,island,hiddenWalls,preferences?.stylePreference,preferences?.woodFinish,preferences?.hardwareFinish,onDrawerClick,lighting,interacting,scene]);
  const reset=()=>{camera.move({angle:-25,elevation:33});drag.current=null;setZoom(100);setIslandOnly(false);setHiddenWalls([]);setDragMode(false);setSectionEnabled(false);setSeparation(0);};
  const openDrawer=(target:EventTarget|null)=>{const id=target instanceof Element?target.closest('[data-spatial-drawer]')?.getAttribute('data-spatial-drawer'):null;if(id&&visibleDrawers.some(d=>d.id===id))onDrawerClick?.(id);};
  const download=()=>{try{downloadText(renderSpatial(layout,options,scene),'closet-spatial-view.svg','image/svg+xml');setDownloadError('');}catch{setDownloadError('The 3D drawing could not be downloaded. Please try again.');}};
  const saveCamera=()=>{try{const raw=serializeSpatialView({camera:camera.requestedValue,zoom,labels,lighting});localStorage.setItem(SPATIAL_VIEW_KEY,raw);setSavedView(readSpatialView(raw));setViewNotice('Camera view saved on this device.');}catch{setViewNotice('The camera view could not be saved. Your design is unchanged; try again when device storage is available.');}};
  return <section aria-label="3D room preview" className="spatial-atelier border border-cream-300 rounded-xl p-3 my-3">
    <p className="spatial-eyebrow">ALVÉO · MATERIAL STUDIO</p>
    <h3 className="font-semibold spatial-title">3D room view</h3>
    {downloadError&&<p role="alert">{downloadError}</p>}
    <p className="text-sm my-2">Your measured cabinetry, finished in your chosen palette. Lighting and grain are illustrative.</p>
    {onEditElements&&<button type="button" className="my-2 rounded-lg bg-stone-900 px-4 py-2 text-white" onClick={onEditElements}>Edit every element in 3D</button>}
    {onRearrange&&<label className="block my-2 text-sm"><input type="checkbox" checked={rearrange} onChange={e=>{setRearrange(e.target.checked);setDragMode(false);if(e.target.checked){setSectionEnabled(false);setSeparation(0);}}}/> Rearrange compartments in 3D</label>}
    {rearrange&&<p className="text-sm">Drag one compartment onto another on the same wall. Automatic bays move together; custom canvas compartments swap positions. Tab then Enter picks up and drops; Escape cancels. Fit checks run before every move.</p>}
    {spatialDrag.message&&<p role="status">{spatialDrag.message}</p>}
    {/* Keyboard focus allows arrow-key scrolling when the drawing is zoomed. */}
    {/* Events are delegated to keyboard-focusable SVG drawer buttons; rotation also has native button controls. */}
    {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
    <div role="region" className="spatial-stage overflow-auto mt-3 border rounded" data-drawing-style={drawingStyle} tabIndex={0} aria-label="Scrollable 3D drawing"><div role="group" aria-label="3D model controls" style={{width:`${zoom}%`,height:`${zoom}%`,margin:'auto',touchAction:dragMode?'none':'auto',cursor:dragMode?'grab':'auto'}}
      onPointerDown={e=>{if(rearrange){spatialDrag.onPointerDown(e);return;}moved.current=false;if(!dragMode||!e.isPrimary||e.button!==0)return;camera.stop(true);drag.current={x:e.clientX,y:e.clientY,angle:camera.value.angle,elevation:camera.value.elevation,id:e.pointerId};setInteracting(true);e.currentTarget.setPointerCapture(e.pointerId);}}
      onPointerMove={e=>{if(rearrange){spatialDrag.onPointerMove(e);return;}const d=drag.current;if(!d||d.id!==e.pointerId)return;const delta=e.clientX-d.x;if(Math.hypot(delta,e.clientY-d.y)>4)moved.current=true;camera.queue({angle:d.angle+delta*.5,elevation:d.elevation-(e.clientY-d.y)*.25});}}
      onPointerUp={e=>{if(rearrange){spatialDrag.onPointerUp(e);return;}if(drag.current?.id!==e.pointerId)return;camera.stop(true);drag.current=null;if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);}} onPointerCancel={()=>{spatialDrag.onPointerCancel();camera.stop(true);drag.current=null;moved.current=true;}} onLostPointerCapture={()=>{camera.stop(true);drag.current=null;}}
      onClick={e=>{if(!rearrange&&!dragMode&&!moved.current)openDrawer(e.target);}}
      onKeyDown={e=>{if(rearrange){spatialDrag.onKeyDown(e);return;}if((e.key==='Enter'||e.key===' ')&&(e.target as Element).closest('[data-spatial-drawer]')){e.preventDefault();openDrawer(e.target);}}}
      ><SpatialMarkup markup={svg}/></div>{emptyView&&<div className="spatial-empty" role="status"><span aria-hidden="true" className="spatial-empty-mark"/><h4>Your view is empty</h4><p>{layout.walls.some(w=>w.zones.length)?'Show your storage walls to explore the complete design.':'Check room dimensions and inventory to generate storage for this space.'}</p>{layout.walls.some(w=>w.zones.length)&&<button onClick={()=>{setHiddenWalls([]);setIslandOnly(false);}}>Show all storage</button>}</div>}</div>
    {onFinishChange&&<div className="spatial-materials" role="group" aria-label="Cabinet finish">{FINISHES.map(finish=>{const material=WOOD_OPTIONS.find(w=>w.id===finish)!;return <button key={finish} aria-label={`Finish: ${material.name}`} aria-pressed={preferences?.woodFinish===finish} onClick={()=>onFinishChange(finish)}><span data-finish={finish} aria-hidden="true"/><span>{material.name}</span></button>;})}</div>}
    <div className="spatial-toolbar flex flex-wrap items-center gap-3 text-sm">
      <button className="border rounded px-3 py-2" onClick={()=>camera.transition({...camera.value,angle:camera.value.angle-45})}>Rotate left</button>
      <button className="border rounded px-3 py-2" onClick={()=>camera.transition({...camera.value,angle:camera.value.angle+45})}>Rotate right</button>
      <button className="border rounded px-3 py-2" onClick={reset}>Reset 3D view</button>
      <label>Camera preset <select className="border rounded p-2" value="" onChange={e=>{const presets:Record<string,[number,number]>={front:[0,15],rear:[180,15],left:[90,15],right:[-90,15],overhead:[0,90],perspective:[-25,33]};const next=presets[e.target.value];if(next)camera.transition({angle:next[0],elevation:next[1]});}}><option value="">Choose camera</option>{['front','rear','left','right','overhead','perspective'].map(v=><option key={v} value={v}>{v}</option>)}</select></label>
      <button className="border rounded px-3 py-2" onClick={download}>Download 3D SVG</button>
      <button className="border rounded px-3 py-2" onClick={()=>{try{downloadText(architecturalDrawingSet(layout,options),'closet-architectural-drawings.html','text/html');setDownloadError('');}catch{setDownloadError('The drawing set could not be downloaded. Please try again.');}}}>Download architectural drawing set</button>
      <button className="border rounded px-3 py-2" onClick={()=>{try{downloadText(spatialPresentation(layout,options,scene),'closet-presentation.html','text/html');setDownloadError('');}catch{setDownloadError('The presentation sheet could not be downloaded. Please try again.');}}}>Download presentation sheet</button>
      <label><input type="checkbox" checked={dragMode} onChange={e=>{camera.stop(true);drag.current=null;setDragMode(e.target.checked);}}/> Drag to rotate</label>
      <label>3D zoom <input type="range" min="75" max="175" step="5" value={zoom} onChange={e=>setZoom(+e.target.value)}/><span>{zoom}%</span></label>
      <label><input type="checkbox" checked={labels} onChange={e=>setLabels(e.target.checked)}/> 3D labels</label>
      {island&&<label><input type="checkbox" checked={islandOnly} onChange={e=>setIslandOnly(e.target.checked)}/> Isolate island</label>}
    </div>
    <div className="spatial-camera-strip">
      <label>Camera elevation <input type="range" min="10" max="90" step="1" value={Math.round(elevation)} onChange={e=>camera.move({...camera.value,elevation:+e.target.value})}/><span>{Math.round(elevation)}°</span></label>
      <label>Drawing style <select value={drawingStyle} onChange={e=>setDrawingStyle(e.target.value as typeof drawingStyle)}><option value="material">Material study</option><option value="architectural">Architectural ink</option><option value="blueprint">Blueprint ink</option></select></label>
      <label>Studio lighting <select value={lighting} onChange={e=>setLighting(e.target.value as typeof lighting)}><option value="daylight">Soft daylight</option><option value="warm">Warm evening</option><option value="gallery">Gallery contrast</option></select></label>
    </div>
    {fittings.length>0&&<details className="my-2 text-sm"><summary>Doors and moving hardware ({fittings.length})</summary>{fittings.map(({wall,zone})=><fieldset className="border rounded p-3 my-2" key={`${wall.wallId}:${zone.elementId}`} disabled={!onComponentChange}><legend>{wall.label} / {zone.userLabel||zone.elementId}</legend>{zone.front&&zone.front.kind!=='fixed'&&<label className="block">Door opening: {zone.userLabel||zone.elementId}<input aria-label={`Door opening: ${zone.userLabel||zone.elementId}`} type="range" min="0" max="100" value={zone.front.opening} onChange={e=>onComponentChange?.(wall.wallId,zone.elementId!,{front:{...zone.front!,opening:+e.target.value}})}/><output>{zone.front.opening}%</output></label>}{zone.fitting&&<label className="block">{FITTING_NAMES[zone.fitting.kind]}: {zone.userLabel||zone.elementId}<input aria-label={`Hardware position: ${zone.userLabel||zone.elementId}`} type="range" min="0" max="100" value={zone.fitting.position} onChange={e=>onComponentChange?.(wall.wallId,zone.elementId!,{fitting:{...zone.fitting!,position:+e.target.value}})}/><output>{zone.fitting.kind==='corner-carousel'?`${zone.fitting.position*3.6}°`:`${zone.fitting.position}%`}</output></label>}</fieldset>)}{fittingReport.errors.length>0&&<ul role="alert">{fittingReport.errors.map(issue=><li key={issue}>{issue}</li>)}</ul>}<p>Deploying a fitting opens its door; closing a door retracts its fitting. Full movement envelopes are checked regardless of the shown position. Mirrors and glass are illustrative surfaces. Generic motion models require verification against the selected supplier assembly.</p>{fittingReport.notices.length>0&&<details><summary>Fitting verification notes</summary><ul>{fittingReport.notices.map(note=><li key={note}>{note}</li>)}</ul></details>}</details>}
    <details className="my-2 text-sm spatial-inspection"><summary>Component separation</summary><p>Pull cabinet components apart to inspect their shape and relationship. Hardware mechanisms remain together. This is a concept study; use supplier drawings for assembly instructions.</p><label>Component separation (in)<input aria-label="Component separation (in)" type="range" min="0" max="12" step="1" value={separation} onChange={e=>{setSeparation(+e.target.value);setRearrange(false);}}/><output>{separation} in</output></label>{separation>0&&<button type="button" onClick={()=>setSeparation(0)}>Reassemble cabinet view</button>}<p>Downloads retain this separation. Measured plans, elevations and saved designs retain the assembled model.</p></details>
    <details className="my-2 text-sm spatial-inspection"><summary>Section inspection</summary><p>Cut away cabinetry above a measured height to inspect interiors. Dark faces show cut material. This changes the view only.</p><label><input type="checkbox" checked={sectionEnabled} onChange={e=>{setSectionEnabled(e.target.checked);setRearrange(false);}}/> Enable horizontal cutaway</label>{sectionEnabled&&<label className="block">Section height (in)<input aria-label="Section height (in)" type="range" min="1" max={maximumSectionHeight} step="1" value={cutHeight} onChange={e=>setSectionHeight(+e.target.value)}/><output>{cutHeight} in above floor</output></label>}<p>SVG and presentation exports retain this cut. Use the element editor for geometry changes.</p></details>
    <details className="my-2 text-sm spatial-wall-options"><summary>Visible storage walls</summary><div className="flex flex-wrap gap-3">{layout.walls.filter(w=>w.zones.length).map(w=><label key={w.wallId}><input type="checkbox" checked={!hiddenWalls.includes(w.wallId)} onChange={e=>setHiddenWalls(ids=>e.target.checked?ids.filter(id=>id!==w.wallId):[...ids,w.wallId])}/> Show {w.label} in 3D</label>)}</div></details>
    <details className="spatial-bookmark text-sm"><summary>Saved camera view</summary><p>Keep one camera, zoom, labels and lighting preference on this device. Cabinet visibility and design measurements are not included.</p><div><button onClick={saveCamera}>Save camera view</button><button disabled={!savedView} onClick={()=>{if(!savedView)return;camera.transition(savedView.camera);setZoom(savedView.zoom);setLabels(savedView.labels);setLighting(savedView.lighting);setViewNotice('Saved camera view restored.');}}>Restore camera view</button><button disabled={!savedView} onClick={()=>{try{localStorage.removeItem(SPATIAL_VIEW_KEY);setSavedView(null);setViewNotice('Saved camera view removed.');}catch{setViewNotice('The saved view could not be removed. Please try again.');}}}>Remove saved view</button></div>{viewNotice&&<p role="status">{viewNotice}</p>}</details>
    <p className="text-xs my-2">{dragMode?'Drag horizontally to orbit and vertically to tilt. Turn this off to scroll or select a drawer.':'Scroll normally; enable Drag to rotate for pointer or touch rotation.'} Camera: {Math.round(angle)}° rotation, {Math.round(elevation)}° elevation.</p>
    {onDrawerClick&&visibleDrawers.length>0&&<details className="my-2 text-sm"><summary>Open a drawer from this view</summary><p>Click a visible drawer face, or choose its exact location below.</p><div className="flex flex-wrap gap-2">{visibleDrawers.map(d=><button className="border rounded px-2 py-1" key={d.id} onClick={()=>onDrawerClick(d.id)}>{d.label}</button>)}</div></details>}
    {island&&<><p className="text-sm mt-2">Freestanding island: {island.width} × {island.unitDepth} in footprint · {island.height} in counter height. Drawers and open shelves face the front of the room.</p><ul className="flex flex-wrap gap-x-5 text-sm" aria-label="Island clearances">{circulation(layout).aisles.map(a=><li key={a.name}>{a.name}: {a.width.toFixed(1)} in{a.width<(layout.planning?.clearanceTarget??36)?' — below clearance target':''}</li>)}</ul></>}
    {layout.closetType==='island'&&!island&&<p role="status" className="text-sm text-amber-800 mt-2">Island omitted: this room cannot fit the island with the configured aisle clearance. Increase room dimensions or reduce storage depth.</p>}
  </section>;
}
