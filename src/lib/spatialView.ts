import type {SpatialCamera} from './spatialCamera';
export const SPATIAL_VIEW_KEY='alveo-spatial-view-v1';
export interface SpatialView {version:1;camera:SpatialCamera;zoom:number;labels:boolean;lighting:'daylight'|'warm'|'gallery';}
export function readSpatialView(raw:string|null):SpatialView|null {
 if(!raw||new TextEncoder().encode(raw).length>2048)return null;
 try{
  const value=JSON.parse(raw),camera=value?.camera;
  if(value?.version!==1||!camera||!Number.isFinite(camera.angle)||Math.abs(camera.angle)>180||!Number.isFinite(camera.elevation)||camera.elevation<10||camera.elevation>90||!Number.isFinite(value.zoom)||value.zoom<75||value.zoom>175||typeof value.labels!=='boolean'||!['daylight','warm','gallery'].includes(value.lighting))return null;
  return {version:1,camera:{angle:camera.angle,elevation:camera.elevation},zoom:value.zoom,labels:value.labels,lighting:value.lighting};
 }catch{return null;}
}
export function serializeSpatialView(view:Omit<SpatialView,'version'>):string {
 const snapshot={version:1,camera:{angle:((view.camera.angle+180)%360+360)%360-180,elevation:view.camera.elevation},zoom:view.zoom,labels:view.labels,lighting:view.lighting};
 const raw=JSON.stringify(snapshot);if(!readSpatialView(raw))throw new Error('Camera settings are outside the supported range.');return raw;
}
