import {it,expect} from 'vitest';
import {DEFAULT_CONFIG,EMPTY_WARDROBE,capacityReport} from '@/lib/design';
import {DEFAULT_FABRICATION} from '@/lib/fabrication';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {elementPreview,reviewElements,usableElementDepth,type ElementDesigns} from '@/lib/spatialElements';
import {elementCollisions} from '@/lib/spatialEditing';
it('live shelves retain the reviewed usable depth, supports and capacity with a baseboard and back panel',()=>{
 const config={...structuredClone(DEFAULT_CONFIG),wardrobe:{...EMPTY_WARDROBE,bags:6},shoes:{boots:0,heels:0,sneakers:0,flats:0},planning:{fabrication:{...DEFAULT_FABRICATION},walls:{back:{baseboard:1}},supportSpan:24}};
 const base=new ClosetLayoutEngine(config).calculateLayout(),designs:ElementDesigns={back:{version:1,width:base.walls[0].width,height:base.walls[0].height,elements:[{id:'wide',kind:'shelves',x:0,y:3,width:80,height:40,label:'Bags',purpose:'bags',count:1,shelfDepth:24}]}};
 const preview=elementPreview(base,designs),review=reviewElements(config,base,designs);expect(preview.walls[0].unitDepth).toBe(base.walls[0].unitDepth);expect(preview.walls[0].zones[0].shelves![0].depth).toBe(22.75);expect(preview.walls[0].zones[0].supports).toEqual(review.layout.walls[0].zones[0].supports);expect(capacityReport(config,preview.walls)).toEqual(review.layout.capacity);
});
it('immediate warnings reject measured hanging that fits the outside case but exceeds the usable depth',()=>{
 const config={...structuredClone(DEFAULT_CONFIG),planning:{fabrication:{...DEFAULT_FABRICATION,backThickness:1},walls:{back:{baseboard:2}},storageItems:[{id:'coats',name:'Deep coats',quantity:2,width:8,depth:20,height:20,method:'hanging' as const,category:'hanging' as const,rotate:false,layers:1}]}};
 const base=new ClosetLayoutEngine(config).calculateLayout(),designs:ElementDesigns={back:{version:1,width:96,height:96,elements:[{id:'rail',kind:'short-hang',x:0,y:3,width:24,height:30,label:'Coats',storageItemId:'coats'}]}};
 expect(usableElementDepth(base.walls[0],config.planning)).toBe(21);expect(elementCollisions(base,designs).messages.join(' ')).toContain('measured hanging item');expect(reviewElements(config,base,designs).errors.join(' ')).toContain('measured hanging item');expect(usableElementDepth({...base.walls[0],wallId:'island-unit'},config.planning)).toBe(23);
});
