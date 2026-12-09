import {expect,it} from 'vitest';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {DEFAULT_CONFIG} from '@/lib/design';
import {renderFloorPlan} from '@/renderer/FloorPlanRenderer';
it('keeps the graphic scale calibrated to world inches in every drawing finish',()=>{const layout=new ClosetLayoutEngine(structuredClone(DEFAULT_CONFIG)).calculateLayout();for(const presentation of ['luxury','technical','blueprint'] as const){const svg=renderFloorPlan(layout,{roomWidth:120,roomDepth:80,unitDepth:24,presentation});const inches=Number(/data-plan-graphic-scale="(\d+)"/.exec(svg)![1]);expect(svg).toContain(`h ${inches*3} m`);expect(svg).toContain(`Graphic scale: ${inches} inches`);expect(svg).toContain('no fixed print scale');expect(svg).not.toMatch(/NaN|Infinity/);}});


it('orients every plan with model axes without implying surveyed north',()=>{
 const layout=new ClosetLayoutEngine(structuredClone(DEFAULT_CONFIG)).calculateLayout();
 for(const presentation of ['luxury','technical','blueprint'] as const){
  const svg=renderFloorPlan(layout,{roomWidth:96,roomDepth:24,unitDepth:24,presentation});
  expect(svg).toContain('data-plan-coordinate-axes="true"');expect(svg).toContain('X right, Y down. This is not a north arrow.');expect(svg).toContain('MODEL AXES');
 }
});
