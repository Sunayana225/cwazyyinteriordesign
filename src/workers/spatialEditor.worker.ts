import type {ClosetConfiguration,ClosetLayout} from '../types/closet';
import {elementPreview,reviewElements,type ElementDesigns} from '../lib/spatialElements';
import {prepareSpatialScene} from '../renderer/SpatialRenderer';
export interface SpatialEditorInput {config:ClosetConfiguration;base:ClosetLayout;designs:ElementDesigns;}
self.onmessage=(event:MessageEvent<SpatialEditorInput&{revision:number}>)=>{
 const {config,base,designs,revision}=event.data;
 try{const review=reviewElements(config,base,designs),preview=elementPreview(base,designs),scene=prepareSpatialScene(preview,config.userInfo.stylePreference);self.postMessage({revision,scene,review});}
 catch{self.postMessage({revision,error:'The draft could not be checked. Adjust the last edit or undo it to retry.'});}
};
