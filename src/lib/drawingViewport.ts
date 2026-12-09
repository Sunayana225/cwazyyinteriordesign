/** Center fitted paper; preserve the same model point when zoom crosses 100%. */
export const drawingPaperOffset=(width:number,zoom:number)=>Math.max(0,width*(1-zoom)/2);
export function drawingZoomAnchor(width:number,zoom:number,next:number,left:number,top:number,x:number,y:number){
 const bounded=Number.isFinite(next)?Math.max(.25,Math.min(4,next)):zoom,ratio=bounded/zoom;
 return {zoom:bounded,left:(left+x-drawingPaperOffset(width,zoom))*ratio+drawingPaperOffset(width,bounded)-x,top:(top+y)*ratio-y};
}
