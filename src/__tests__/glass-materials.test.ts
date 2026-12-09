import {expect,it} from 'vitest';
import {DEFAULT_CONFIG} from '@/lib/design';
import {defaultFront} from '@/lib/cabinetFittings';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {renderSpatial} from '@/renderer/SpatialRenderer';
import {spatialGlassFinish} from '@/renderer/spatialMaterials';

it('coordinates glass tint and transparency across finished and draft lighting modes',()=>{
 const config=structuredClone(DEFAULT_CONFIG);
 config.zoneOverrides={freeform:{back:{version:1,width:96,height:96,elements:[{id:'display',kind:'shelves',label:'Glass display',x:0,y:3,width:30,height:90,count:3,front:{...defaultFront(),finish:'glass'}}]}}};
 const layout=new ClosetLayoutEngine(config).calculateLayout();
 for(const lighting of ['daylight','warm','gallery'] as const)for(const detail of ['studio','draft'] as const){
  const svg=renderSpatial(layout,{lighting,detail});
  expect(svg).toContain(`fill="${spatialGlassFinish(lighting)}" fill-opacity=".22"`);
  expect(svg).not.toMatch(/NaN|Infinity/);
 }
});
