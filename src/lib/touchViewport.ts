export interface Viewport {zoom:number;pan:{x:number;y:number};}
export interface TouchPoint {id:number;x:number;y:number;}
export interface PinchStart {points:[TouchPoint,TouchPoint];view:Viewport;center:{x:number;y:number};}
export const VIEW_ZOOM={min:60,max:600};
export interface ScreenBox {x:number;y:number;width:number;height:number;}
/** Frame the selected face using measured screen bounds, preserving cabinet geometry. */
export function frameSelection(view:Viewport,selection:ScreenBox,stage:ScreenBox):Viewport|null{
 if(![view.zoom,view.pan.x,view.pan.y,selection.x,selection.y,selection.width,selection.height,stage.x,stage.y,stage.width,stage.height].every(Number.isFinite)||view.zoom<=0||selection.width<=0||selection.height<=0||stage.width<=0||stage.height<=0)return null;
 const margin=Math.min(48,stage.width*.15,stage.height*.15),factor=Math.min((stage.width-margin*2)/selection.width,(stage.height-margin*2)/selection.height);
 const zoom=Math.max(VIEW_ZOOM.min,Math.min(VIEW_ZOOM.max,Math.round(view.zoom*factor))),ratio=zoom/view.zoom;
 const x=selection.x+selection.width/2-stage.x-stage.width/2,y=selection.y+selection.height/2-stage.y-stage.height/2;
 return {zoom,pan:{x:(view.pan.x-x)*ratio,y:(view.pan.y-y)*ratio}};
}
/** Keep the world point under the initial midpoint anchored under the moving midpoint. */
export function pinchViewport(start:PinchStart,points:TouchPoint[]):Viewport|null{
 const a=points.find(p=>p.id===start.points[0].id),b=points.find(p=>p.id===start.points[1].id);if(!a||!b)return null;
 const [p,q]=start.points;if(![a.x,a.y,b.x,b.y,p.x,p.y,q.x,q.y,start.view.zoom,start.view.pan.x,start.view.pan.y,start.center.x,start.center.y].every(Number.isFinite)||start.view.zoom<=0)return null;
 const distance=Math.hypot(q.x-p.x,q.y-p.y);if(distance<8)return null;
 const zoom=Math.max(VIEW_ZOOM.min,Math.min(VIEW_ZOOM.max,Math.round(start.view.zoom*Math.hypot(b.x-a.x,b.y-a.y)/distance))),ratio=zoom/start.view.zoom;
 const x=(p.x+q.x)/2-start.center.x,y=(p.y+q.y)/2-start.center.y;
 return {zoom,pan:{x:(a.x+b.x)/2-start.center.x-(x-start.view.pan.x)*ratio,y:(a.y+b.y)/2-start.center.y-(y-start.view.pan.y)*ratio}};
}

/** Zoom around a screen anchor relative to the stage centre, preserving the world point beneath it. */
export function zoomViewport(view:Viewport,target:number,anchor={x:0,y:0}):Viewport|null{
 if(![view.zoom,view.pan.x,view.pan.y,target,anchor.x,anchor.y].every(Number.isFinite)||view.zoom<=0)return null;
 const zoom=Math.max(VIEW_ZOOM.min,Math.min(VIEW_ZOOM.max,Math.round(target))),ratio=zoom/view.zoom;
 return {zoom,pan:{x:anchor.x-(anchor.x-view.pan.x)*ratio,y:anchor.y-(anchor.y-view.pan.y)*ratio}};
}
