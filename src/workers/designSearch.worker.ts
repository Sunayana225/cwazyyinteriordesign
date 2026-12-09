import {designRemedies} from '../lib/designRemedies';
import {wholeSpaceDesign} from '../lib/wholeSpaceDesign';
import {sameSpaceDesigns} from '../lib/sameSpaceDesigns';
import {ClosetLayoutEngine} from '../engine/ClosetLayoutEngine';
import type {ClosetConfiguration} from '../types/closet';
self.onmessage=(event:MessageEvent<{revision:string;config:ClosetConfiguration;mode?:'remedies'|'whole-space'|'same-space'}>)=>{
 const {revision,config}=event.data;
 if(event.data.mode==='same-space'){try{self.postMessage({revision,sameSpace:sameSpaceDesigns(config)});}catch{self.postMessage({revision,error:'Could not compare these layouts. Your current design is preserved.'});}return;}
 if(event.data.mode==='whole-space'){try{self.postMessage({revision,wholeSpace:wholeSpaceDesign(config)});}catch(error){self.postMessage({revision,error:error instanceof Error?error.message:'Whole-space search failed'});}return;}
 try{if(event.data.mode==='remedies'){self.postMessage({revision,remedies:designRemedies(config)});return;}const layout=new ClosetLayoutEngine({...config,planning:{...config.planning,searchBudget:192}}).calculateLayout();self.postMessage({revision,layout});}
 catch(error){self.postMessage({revision,error:error instanceof Error?error.message:'Search failed'});}
};
