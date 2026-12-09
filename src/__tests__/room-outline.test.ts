import {it,expect} from 'vitest';
import {outlineIssue,rectInOutline,outlineExclusions} from '@/lib/roomOutline';
import {DEFAULT_CONFIG} from '@/lib/design';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {storageFootprints} from '@/lib/planning';
import {outlineConflicts} from '@/lib/roomGeometry';
import {validConfig,canonicalConfig} from '@/lib/storage';
import {confirmSurvey,surveyState} from '@/lib/surveyReview';
import {surveyChanges} from '@/lib/surveyChanges';
import {applyRoomShell,roomShell} from '@/lib/roomShells';
const notch=[{x:0,y:0},{x:48,y:0},{x:48,y:36},{x:72,y:36},{x:72,y:0},{x:144,y:0},{x:144,y:144},{x:0,y:144}];
it('rejects crossed, doubled-back, degenerate and malformed boundaries',()=>{
 expect(outlineIssue(notch)).toBe(null);
 for(const polygon of [[],notch.map(p=>({...p,x:NaN})),[{x:0,y:0},{x:20,y:20},{x:0,y:20},{x:20,y:0}],[{x:0,y:0},{x:20,y:0},{x:10,y:0},{x:10,y:20}]])expect(outlineIssue(polygon)).not.toBe(null);
});
it('detects concave notches even when all rectangle corners lie within the room',()=>{
 expect(rectInOutline({x:0,y:0,width:144,depth:60},notch)).toBe(false);
 expect(rectInOutline({x:0,y:0,width:48,depth:24},notch)).toBe(true);
 expect(outlineExclusions({x:0,y:0,width:144,depth:24},false,notch)).toEqual([[48,72]]);
});
it('excludes boundary violations before allocating storage and preserves demand',()=>{
 const c=structuredClone(DEFAULT_CONFIG);c.dimensions.width=144;c.closetType='walkin-u';c.roomDimensions={roomWidth:144,roomDepth:144};c.planning={roomOutline:notch};
 const engine=new ClosetLayoutEngine(c),layout=engine.calculateLayout();expect(engine.calculateLayout()).toEqual(layout);expect(layout.walls[0].zones.length).toBeGreaterThan(0);
 expect(storageFootprints(layout).every(box=>rectInOutline(box,notch))).toBe(true);expect(outlineConflicts(layout)).toEqual([]);
 expect(layout.capacity!.find(row=>row.label.startsWith('Short'))?.required).toBeGreaterThan(0);
 const diagonal=[{x:0,y:0},{x:144,y:50},{x:144,y:144},{x:0,y:144}];c.planning.roomOutline=diagonal;const slant=new ClosetLayoutEngine(c).calculateLayout();expect(storageFootprints(slant).every(box=>rectInOutline(box,diagonal))).toBe(true);
});
it('round trips polygon surveys and replaces room shells without dropping project assumptions',()=>{
 const c=structuredClone(DEFAULT_CONFIG);c.closetType='walkin-u';c.roomDimensions={roomWidth:144,roomDepth:144};c.planning={roomOutline:notch};expect(validConfig(c)).toBe(true);expect(canonicalConfig(c).planning?.roomOutline).toEqual(notch);expect(roomShell(c).planning?.roomOutline).toEqual(notch);
 c.surveyConfirmation=confirmSurvey(c);c.planning.roomOutline=notch.map(p=>({...p}));c.planning.roomOutline[1].x=47;expect(surveyState(c)).toBe('stale');expect(surveyChanges(c)?.some(change=>change.field==='Measured room boundary')).toBe(true);
 expect(applyRoomShell(c,roomShell(DEFAULT_CONFIG)).planning?.roomOutline).toBeUndefined();
});
