import {suggestElementPlacements,type PlacementOptions} from '../lib/spatialEditing';
import type {ElementDesigns} from '../lib/spatialElements';
import type {ClosetConfiguration,ClosetLayout,ClosetWall} from '../types/closet';
export interface PlacementInput {config:ClosetConfiguration;base:ClosetLayout;designs:ElementDesigns;selection:{wall:ClosetWall['wallId'];id:string};options:PlacementOptions;}
self.onmessage=(event:MessageEvent<PlacementInput&{revision:number}>)=>{
 const {config,base,designs,selection,options,revision}=event.data;
 try{self.postMessage({revision,proposals:suggestElementPlacements(config,base,designs,selection,options)});}
 catch{self.postMessage({revision,error:'Positions could not be checked. Adjust the draft or choose a different wall, then try again.'});}
};
