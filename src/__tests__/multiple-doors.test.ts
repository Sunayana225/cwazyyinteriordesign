import {it,expect} from 'vitest';
import {DEFAULT_CONFIG} from '@/lib/design';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {configuredDoors} from '@/lib/doorSettings';
import {doorAssessment,obstacleSuggestions,doorDistance} from '@/lib/roomGeometry';
import {canonicalConfig,validConfig} from '@/lib/storage';
import {spatialOpenings} from '@/renderer/SpatialRenderer';
import {renderFloorPlan} from '@/renderer/FloorPlanRenderer';
import {confirmSurvey,surveyState} from '@/lib/surveyReview';
import {roomShell,applyRoomShell} from '@/lib/roomShells';
it('validates, preserves, renders and assesses every measured door',()=>{
 const c=structuredClone(DEFAULT_CONFIG);c.closetType='walkin-u';c.roomDimensions={roomWidth:144,roomDepth:144};c.planning={door:{wall:'front',offset:50,width:30,hinge:'left',swing:'in'},doors:[{id:'entry2',label:'Bathroom <entry>',wall:'back',offset:0,width:30,hinge:'right',swing:'in',check:'sector'}]};
 expect(validConfig(c)).toBe(true);expect(canonicalConfig(c).planning?.doors).toEqual(c.planning.doors);expect(roomShell(c).planning?.doors?.[0].id).toBe('entry2');
 const layout=new ClosetLayoutEngine(c).calculateLayout();expect(doorAssessment(layout).conflicts.some(message=>message.includes('Bathroom <entry>'))).toBe(true);expect(spatialOpenings(layout).filter(opening=>opening.kind==='door')).toHaveLength(2);
 const svg=renderFloorPlan(layout,{roomWidth:144,roomDepth:144,unitDepth:24,interactive:true});expect(svg).toContain('data-door-id="entry2"');expect(svg).toContain('Bathroom &lt;entry&gt;');expect(svg).toContain('data-door-id="room-door" aria-label="Edit room door"');
 c.surveyConfirmation=confirmSurvey(c);c.planning.doors![0].offset=2;expect(surveyState(c)).toBe('stale');expect(applyRoomShell(c,roomShell(DEFAULT_CONFIG)).planning?.doors).toBeUndefined();
 expect(validConfig({...c,planning:{doors:[{...c.planning.doors![0],id:'room-door'}]}})).toBe(false);expect(validConfig({...c,planning:{doors:[{...c.planning.doors![0],width:NaN}]}})).toBe(false);
});
it('detects conservative inter-door swing conflicts and avoids every door when moving furniture',()=>{
 const c=structuredClone(DEFAULT_CONFIG);c.closetType='walkin-single';c.roomDimensions={roomWidth:144,roomDepth:144};c.planning={door:{wall:'front',offset:40,width:30,hinge:'left',swing:'in'},doors:[{id:'second',label:'Second entry',wall:'front',offset:50,width:30,hinge:'left',swing:'in'}],obstacles:[{id:'seat',label:'Seat',x:50,y:120,width:15,depth:15,mobility:'movable'}]};
 const layout=new ClosetLayoutEngine(c).calculateLayout();expect(doorAssessment(layout).conflicts.some(message=>message.includes('envelopes overlap'))).toBe(true);
 const proposals=obstacleSuggestions(layout,'seat');expect(proposals.length).toBeGreaterThan(0);for(const proposal of proposals)for(const door of configuredDoors(layout.planning))expect(doorDistance({...proposal,width:15,depth:15},door,{width:144,depth:144})).toBeGreaterThan(0);
});
