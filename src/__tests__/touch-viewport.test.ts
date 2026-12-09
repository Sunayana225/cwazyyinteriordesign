import {expect,it} from 'vitest';
import {pinchViewport,frameSelection,zoomViewport,type PinchStart} from '@/lib/touchViewport';
const start:PinchStart={points:[{id:1,x:100,y:150},{id:2,x:200,y:150}],view:{zoom:100,pan:{x:10,y:20}},center:{x:200,y:200}};
it('anchors the initial world point while both zooming and translating',()=>{
 const result=pinchViewport(start,[{id:2,x:260,y:190},{id:1,x:110,y:190}])!;
 expect(result.zoom).toBe(150);
 const original={x:((150-200)-10),y:((150-200)-20)};
 expect(result.pan.x+original.x*1.5).toBe(-15);expect(result.pan.y+original.y*1.5).toBe(-10);
 expect(start.view).toEqual({zoom:100,pan:{x:10,y:20}});
});
it('bounds zoom without losing the anchored point and ignores unrelated fingers',()=>{
 const result=pinchViewport(start,[{id:1,x:-300,y:150},{id:2,x:700,y:150},{id:3,x:1000,y:1000}])!;
 expect(result.zoom).toBe(600);expect(result.pan.x+(-60)*6).toBe(0);
 expect(pinchViewport(start,[{id:1,x:149,y:150},{id:2,x:151,y:150}])!.zoom).toBe(60);
});
it('rejects missing fingers, degenerate starts and non-finite values',()=>{
 expect(pinchViewport(start,[{id:1,x:10,y:10}])).toBeNull();
 expect(pinchViewport({...start,points:[start.points[0],{id:2,x:101,y:150}]},start.points)).toBeNull();
 expect(pinchViewport(start,[{id:1,x:NaN,y:0},start.points[1]])).toBeNull();
});

it('frames a small face around the stage center with a bounded zoom and immutable inputs',()=>{
 const view={zoom:100,pan:{x:10,y:20}},face={x:350,y:150,width:20,height:10},stage={x:100,y:100,width:400,height:300};
 const result=frameSelection(view,face,stage)!;expect(result.zoom).toBe(600);
 const original={x:face.x+face.width/2-stage.x-stage.width/2-view.pan.x,y:face.y+face.height/2-stage.y-stage.height/2-view.pan.y};
 expect(original.x*6+result.pan.x).toBe(0);expect(original.y*6+result.pan.y).toBe(0);expect(view.pan).toEqual({x:10,y:20});
});
it('rejects degenerate and non-finite framing even for prototype-backed DOM-like bounds',()=>{
 const view={zoom:100,pan:{x:0,y:0}},stage={x:0,y:0,width:400,height:300};
 expect(frameSelection(view,{x:0,y:0,width:0,height:10},stage)).toBeNull();expect(frameSelection(view,Object.create({x:NaN,y:0,width:10,height:10}),stage)).toBeNull();
});

it('zooms around the stage centre without losing the central world point',()=>{const view={zoom:200,pan:{x:50,y:-30}},next=zoomViewport(view,300)!;expect(next).toEqual({zoom:300,pan:{x:75,y:-45}});expect(view.pan).toEqual({x:50,y:-30});});
it('preserves an arbitrary zoom anchor and applies clamped rather than requested magnification',()=>{const view={zoom:100,pan:{x:10,y:20}},anchor={x:60,y:-40},next=zoomViewport(view,1000,anchor)!;expect(next.zoom).toBe(600);expect(next.pan.x+(anchor.x-view.pan.x)*6).toBe(anchor.x);expect(next.pan.y+(anchor.y-view.pan.y)*6).toBe(anchor.y);expect(zoomViewport(view,1)!.zoom).toBe(60);});
it('rejects non-finite zoom and degenerate current views',()=>{const view={zoom:100,pan:{x:0,y:0}};expect(zoomViewport(view,NaN)).toBeNull();expect(zoomViewport({...view,zoom:0},200)).toBeNull();expect(zoomViewport(view,200,{x:Infinity,y:0})).toBeNull();expect(zoomViewport({...view,pan:{x:NaN,y:0}},200)).toBeNull();});
it('rounds magnification and leaves an unchanged view unchanged in value',()=>{const view={zoom:125,pan:{x:50,y:60}};expect(zoomViewport(view,125)).toEqual(view);expect(zoomViewport(view,156.25)!.zoom).toBe(156);});
