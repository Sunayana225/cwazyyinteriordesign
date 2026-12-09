import {defaultFitting} from '@/lib/cabinetFittings';
import {expect,it} from 'vitest';
import {prepareSpatialScene,renderSpatial,type SpatialScene} from '@/renderer/SpatialRenderer';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {DEFAULT_CONFIG,EMPTY_WARDROBE} from '@/lib/design';

it('reuses unchanged prepared faces while matching fresh geometry through local edits, and removal',()=>{
 const config=structuredClone(DEFAULT_CONFIG);config.dimensions={width:336,height:108,depth:24};config.wardrobe={...EMPTY_WARDROBE};config.shoes={boots:0,heels:0,sneakers:0,flats:0};
 config.zoneOverrides={freeform:{back:{version:1,width:336,height:108,elements:Array.from({length:80},(_,i)=>({id:`s${i}`,kind:'shelves' as const,x:(i%8)*40,y:3+Math.floor(i/8)*10,width:30,height:9,count:1,label:`Shelf ${i}`}))}}};
 const design=config.zoneOverrides.freeform!.back!;let previous:SpatialScene|undefined;
 for(let step=0;step<3;step++){
  if(step===1)design.elements[0].width+=1;
  if(step===2)design.elements.splice(0,1);
  const layout=new ClosetLayoutEngine(config).calculateLayout(),fresh=prepareSpatialScene(layout,'modern',undefined,0,false),next=prepareSpatialScene(layout,'modern',undefined,0,false,previous);
  expect(next.parts.length).toBeGreaterThan(300);expect(next).toEqual(fresh);
  const normalize=(svg:string)=>svg.replace(/data-draft-model="\d+"/g,'data-draft-model="normalized"');expect(normalize(renderSpatial(layout,{detail:'draft',idPrefix:'reuse'},next))).toBe(normalize(renderSpatial(layout,{detail:'draft',idPrefix:'reuse'},fresh)));
  if(step===1){const old=new Set(previous!.faces);expect(next.faces.filter(f=>old.has(f)).length).toBeGreaterThan(next.faces.length*.9);}
  previous=next;
 }
});


it('invalidates moving hardware and section geometry rather than retaining stale faces',()=>{
 const config=structuredClone(DEFAULT_CONFIG);config.dimensions={width:96,height:108,depth:24};config.zoneOverrides={freeform:{back:{version:1,width:96,height:108,elements:[{id:'carousel',kind:'open',x:0,y:3,width:30,height:90,label:'Carousel',fitting:defaultFitting('corner-carousel')}]}}};
 let previous:SpatialScene|undefined;
 for(const position of [0,35,100]){config.zoneOverrides.freeform!.back!.elements[0].fitting!.position=position;const layout=new ClosetLayoutEngine(config).calculateLayout();for(const section of [undefined,45]){const fresh=prepareSpatialScene(layout,'modern',section,0,false),next=prepareSpatialScene(layout,'modern',section,0,false,previous);expect(next.parts.length).toBeGreaterThan(0);expect(next).toEqual(fresh);previous=next;}}
});
