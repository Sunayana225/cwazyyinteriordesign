import {suggestElementPlacements} from '../lib/spatialEditing';
export type PlacementSearchInput=Parameters<typeof suggestElementPlacements>;
self.onmessage=(event:MessageEvent<PlacementSearchInput>)=>{
 try{self.postMessage({suggestions:suggestElementPlacements(...event.data)});}
 catch{self.postMessage({error:true});}
};
