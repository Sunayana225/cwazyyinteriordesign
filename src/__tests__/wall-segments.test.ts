import {it,expect} from 'vitest';
import {DEFAULT_CONFIG} from '@/lib/design';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {segmentPlacement,placedBox,polygonOverlap,placedInOutline,localPoint,worldPoint,segmentsIssue} from '@/lib/wallSegments';
import {constraintReport} from '@/lib/constraintReport';
import {storageFootprints} from '@/lib/planning';
import {canonicalConfig,validConfig} from '@/lib/storage';
import {roomShell,applyRoomShell} from '@/lib/roomShells';
import {confirmSurvey,surveyState} from '@/lib/surveyReview';
import {surveyChanges} from '@/lib/surveyChanges';
import {spatialParts} from '@/renderer/SpatialRenderer';
import {segmentCirculation} from '@/lib/segmentCirculation';
const segment={wallId:'back' as const,label:'Angled wall',start:{x:20,y:0},end:{x:164,y:60}};
function config(){return {...structuredClone(DEFAULT_CONFIG),closetType:'walkin-single' as const,roomDimensions:{roomWidth:200,roomDepth:200},planning:{wallSegments:[structuredClone(segment)]}};}
it('rotates world and wall frames reversibly at every octant',()=>{for(let i=0;i<16;i++){const p={x:40,y:35,angle:i*Math.PI/8},q=localPoint(p,worldPoint(p,37,19));expect(q.x).toBeCloseTo(37,9);expect(q.y).toBeCloseTo(19,9);}});
it('preserves assessed capacity under 72 rotations inside a clear room',()=>{let baseline:unknown;for(let i=0;i<72;i++){const angle=i*Math.PI/36,c=config();c.roomDimensions={roomWidth:600,roomDepth:600};c.planning.wallSegments=[{wallId:'back',label:'Rotated run',start:{x:250,y:250},end:{x:250+120*Math.cos(angle),y:250+120*Math.sin(angle)}}];const layout=new ClosetLayoutEngine(c).calculateLayout(),capacity=layout.capacity?.map(row=>[row.label,Math.round(row.required*1e8)/1e8,Math.round(row.available*1e8)/1e8]);if(i===0)baseline=capacity;expect(capacity).toEqual(baseline);expect(constraintReport(layout).errors).toEqual([]);}});
it('separates rotated rectangles despite overlapping bounding boxes and allows touching',()=>{const a=placedBox({x:0,y:0,angle:Math.PI/4},0,0,100,10),b=placedBox({x:0,y:25,angle:Math.PI/4},0,0,100,10);expect(polygonOverlap(a,b)).toBe(false);expect(polygonOverlap(a,a)).toBe(true);expect(polygonOverlap({x:0,y:0,width:10,depth:10},{x:10,y:0,width:10,depth:10})).toBe(false);});
it('generates angled fitted cabinetry in the same world frame as 3D and collision checks',()=>{
 const c=config(),layout=new ClosetLayoutEngine(c).calculateLayout(),wall=layout.walls[0];expect(wall.width).toBeCloseTo(156);expect(wall.placement).toEqual(segmentPlacement(segment));expect(wall.zones.length).toBeGreaterThan(0);expect(storageFootprints(layout).every(b=>b.polygon?.length===4)).toBe(true);expect(constraintReport(layout).errors).toEqual([]);expect(spatialParts(layout).every(p=>p.corners.every(([x,y])=>x>=0&&x<=200&&y>=0&&y<=200))).toBe(true);
});
it('reserves shared corners before spending inventory and retains only contained storage',()=>{
 const c=config();c.planning.wallSegments.push({wallId:'left' as 'back',label:'Return',start:{x:164,y:60},end:{x:164,y:190}});const layout=new ClosetLayoutEngine(c).calculateLayout(),boxes=storageFootprints(layout);for(let i=0;i<boxes.length;i++)for(const b of boxes.slice(i+1))if(boxes[i].wallId!==b.wallId)expect(polygonOverlap(boxes[i],b)).toBe(false);expect(constraintReport(layout).errors).toEqual([]);
 const outline=[{x:0,y:0},{x:200,y:0},{x:200,y:200},{x:0,y:200}];for(const wall of layout.walls)for(const z of wall.zones)expect(placedInOutline(wall.placement!,z.x,0,z.width,wall.unitDepth,outline)).toBe(true);
});
it('round trips segments, invalidates surveys, and replaces shells without leaking old geometry',()=>{const c=config();expect(validConfig(c)).toBe(true);expect(canonicalConfig(c).planning?.wallSegments).toEqual(c.planning.wallSegments);expect(roomShell(c).planning?.wallSegments).toEqual(c.planning.wallSegments);expect(applyRoomShell(c,roomShell(DEFAULT_CONFIG)).planning?.wallSegments).toBeUndefined();const reviewed={...c,surveyConfirmation:confirmSurvey(c)};reviewed.planning.wallSegments[0].end.x--;expect(surveyState(reviewed)).toBe('stale');expect(surveyChanges(reviewed)?.some(v=>v.field==='Measured fitted walls')).toBe(true);});
it('rejects duplicate slots, nonfinite endpoints and zero length segments',()=>{expect(segmentsIssue([segment])).toBeNull();for(const bad of [[segment,segment],[{...segment,end:segment.start}],[{...segment,start:{x:NaN,y:0}}]])expect(segmentsIssue(bad)).not.toBeNull();});
it('does not report entry routing as demonstrated without a measured entry',()=>{const layout=new ClosetLayoutEngine(config()).calculateLayout();expect(segmentCirculation(layout).status).toBe('unverified-no-entry');layout.planning={...layout.planning,door:{wall:'front',offset:82,width:36,hinge:'left',swing:'out'}};const route=segmentCirculation(layout);expect(route.reachableCells).toBeGreaterThan(0);expect(route.cell).toBe(3);layout.planning.door!.width=18;expect(segmentCirculation(layout).status).toBe('not-demonstrated');});
it('does not seed an entry through a missing portion of an irregular perimeter',()=>{const layout=new ClosetLayoutEngine(config()).calculateLayout();layout.planning={...layout.planning,roomOutline:[{x:0,y:0},{x:200,y:0},{x:200,y:200},{x:130,y:200},{x:130,y:150},{x:70,y:150},{x:70,y:200},{x:0,y:200}],door:{wall:'front',offset:82,width:36,hinge:'left',swing:'out'}};expect(segmentCirculation(layout).status).toBe('not-demonstrated');});
