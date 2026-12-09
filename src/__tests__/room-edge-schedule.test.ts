import {expect,it} from 'vitest';
import {roomEdgeSchedule,roomBoundaryMetrics} from '@/renderer/roomEdgeSchedule';
import {pointInOutline} from '@/lib/roomOutline';
import {renderFloorPlan} from '@/renderer/FloorPlanRenderer';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {DEFAULT_CONFIG} from '@/lib/design';
import {architecturalDrawingSet} from '@/renderer/ArchitecturalDrawingSet';
const outline=[{x:0,y:0},{x:120,y:0},{x:120,y:60},{x:96,y:78},{x:96,y:120},{x:0,y:120}];
it('measures the actual recessed floor area and perimeter in either winding',()=>{
 for(const points of [outline,[...outline].reverse()])expect(roomBoundaryMetrics(points)).toEqual({areaSqFt:91.5,perimeterInches:468});
 expect(roomBoundaryMetrics(undefined)).toBeNull();expect(roomBoundaryMetrics([{x:0,y:0},{x:0,y:0},{x:0,y:0}])).toBeNull();
});
it('preserves boundary measurements in the exported architectural drawing set',()=>{
 const config=structuredClone(DEFAULT_CONFIG);config.closetType='walkin-u';config.roomDimensions={roomWidth:120,roomDepth:120};config.planning={roomOutline:outline};
 const sheet=architecturalDrawingSet(new ClosetLayoutEngine(config).calculateLayout());
 expect(sheet).toContain('E03 / 30 in');expect(sheet).toContain('data-room-edge-entry="E06"');
});
it('measures every boundary edge including diagonals and closure without mutating the survey',()=>{const before=structuredClone(outline),edges=roomEdgeSchedule(outline);expect(edges).toHaveLength(6);expect(edges[2].length).toBe(30);expect(edges[5].length).toBe(120);expect(edges.map(e=>e.id)).toEqual(['E01','E02','E03','E04','E05','E06']);expect(outline).toEqual(before);edges[0].from.x=99;expect(outline).toEqual(before);});
it('places sparse references outside either winding and retains short edges in the schedule',()=>{for(const points of [outline,[...outline].reverse()])for(const edge of roomEdgeSchedule(points))if(edge.label)expect(pointInOutline(edge.label,points)).toBe(false);const tiny=[{x:0,y:0},{x:1,y:0},{x:1,y:1},{x:0,y:1}];expect(roomEdgeSchedule(tiny)).toHaveLength(4);expect(roomEdgeSchedule(tiny).every(e=>!e.label)).toBe(true);expect(roomEdgeSchedule([{x:0,y:0},{x:NaN,y:1},{x:2,y:2}])).toEqual([]);});
it('coordinates irregular-plan references and the complete measured schedule in all presentations',()=>{const config=structuredClone(DEFAULT_CONFIG);config.closetType='walkin-u';config.roomDimensions={roomWidth:120,roomDepth:120};config.dimensions.width=120;config.planning={roomOutline:outline};const layout=new ClosetLayoutEngine(config).calculateLayout();for(const presentation of ['luxury','technical','blueprint'] as const){const svg=renderFloorPlan(layout,{roomWidth:120,roomDepth:120,unitDepth:24,presentation});expect(svg.match(/data-room-edge-entry=/g)).toHaveLength(6);expect(svg).toContain('E03 / 30 in');expect(svg).toContain('(120, 60)');expect(svg).toContain('(96, 78)');expect(svg).toContain('ROOM BOUNDARY / EDGES');expect(svg).not.toMatch(/NaN|Infinity/);}});
