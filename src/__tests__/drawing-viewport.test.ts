import {expect,it} from 'vitest';
import {drawingPaperOffset,drawingZoomAnchor} from '@/lib/drawingViewport';
it('keeps a model point under its anchor when centered paper becomes scrollable and back',()=>{
 const enlarged=drawingZoomAnchor(600,.5,1.5,0,0,300,100);
 expect(enlarged).toEqual({zoom:1.5,left:150,top:200});
 expect(drawingZoomAnchor(600,1.5,.5,enlarged.left,enlarged.top,300,100)).toEqual({zoom:.5,left:0,top:0});
 expect(drawingPaperOffset(600,.5)).toBe(150);expect(drawingPaperOffset(600,2)).toBe(0);
});
it('bounds zoom and rejects a non-finite request without moving the drawing',()=>{
 expect(drawingZoomAnchor(600,1,NaN,20,30,300,200)).toEqual({zoom:1,left:20,top:30});
 expect(drawingZoomAnchor(600,1,10,0,0,300,200).zoom).toBe(4);
 expect(drawingZoomAnchor(600,1,0,0,0,300,200).zoom).toBe(.25);
});
