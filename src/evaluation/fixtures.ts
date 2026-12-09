import {DEFAULT_CONFIG,EMPTY_WARDROBE} from '../lib/design';
import type {ClosetConfiguration} from '../types/closet';
export const FIXTURE_VERSION=1;
export function evaluationFixtures():Array<{id:string;config:ClosetConfiguration}>{
 const fixtures:Array<{id:string;config:ClosetConfiguration}>=[];
 for(const shape of ['reach-in','walkin-l','walkin-u','corridor','island'] as const)for(const width of [48,96,144,240])for(let scenario=0;scenario<10;scenario++){
  const c=structuredClone(DEFAULT_CONFIG);c.closetType=shape;c.dimensions={width,height:96,depth:scenario===1?12:24};c.roomDimensions={roomWidth:width,roomDepth:Math.max(96,width)};
  c.wardrobe={...EMPTY_WARDROBE,shirts:scenario*7,longDresses:scenario*3,tShirts:scenario*12,bags:scenario};c.shoes={boots:scenario,heels:0,sneakers:scenario*3,flats:0};c.planning={allocationMode:'adaptive'};
  if(scenario>=3)c.planning.storageItems=[{id:'large',name:'Large',quantity:100,width:20,depth:18,height:20,method:'shelf',category:'accessories',rotate:false,layers:1},{id:'small',name:'Small',quantity:1,width:8,depth:8,height:2,method:'shelf',category:'accessories',rotate:false,layers:1}];
  if(scenario===4)c.planning.windows=[{id:'window',wall:'back',offset:12,width:24,sill:36,height:24}];
  if(scenario===5)c.planning.walls={back:{ceilingProfile:[{offset:0,height:40},{offset:width,height:96}]}};
  if(scenario===6)c.zoneOverrides={columns:{back:[{id:'locked',type:'long-hang',width}]}};
  if(scenario===7)c.planning.windowStrategy='fit-around';
  if(scenario===8)c.planning.obstacles=[{id:'column',label:'Column',x:0,y:0,width:12,depth:30}];
  if(scenario===9)c.planning.roomOutline=[{x:0,y:0},{x:width,y:0},{x:width,y:96},{x:width/2,y:80},{x:0,y:96}];
  fixtures.push({id:`${shape}-${width}-${scenario}`,config:c});
 }
 const c=structuredClone(DEFAULT_CONFIG);c.dimensions={width:48,height:96,depth:24};c.wardrobe={...EMPTY_WARDROBE};c.shoes={boots:0,heels:0,sneakers:0,flats:0};c.planning={storageItems:structuredClone(fixtures.find(f=>f.config.planning?.storageItems)?.config.planning?.storageItems??[])};
 fixtures.push({id:'order-large-small',config:c},{id:'order-small-large',config:{...structuredClone(c),planning:{storageItems:[...c.planning!.storageItems!].reverse()}}});
 return fixtures;
}
