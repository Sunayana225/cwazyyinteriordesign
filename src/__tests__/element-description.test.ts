import {it,expect} from 'vitest';
import {elementDescription} from '@/lib/elementDescription';
import {renderSpatial,prepareSpatialScene} from '@/renderer/SpatialRenderer';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {DEFAULT_CONFIG} from '@/lib/design';
const wall={wallId:'back' as const,label:'Back wall',width:96,height:96,unitDepth:24,elevationRef:'A',zones:[]};
const element={id:'silk',kind:'shelves' as const,x:12,y:3,width:24,height:24,label:'Silk collection'};
it('describes measured dimensions, position and wall-envelope distances without changing geometry',()=>{
 const before=structuredClone(element),text=elementDescription(element,wall);
 expect(text).toContain('Width 24 in; height 24 in');expect(text).toContain('From wall start 12 in; above floor 3 in');expect(text).toContain('Space to wall end 60 in');expect(text).toContain('Space to wall top 69 in');expect(element).toEqual(before);
});
it('explains outside geometry, locks and independent fronts without calling a negative distance free space',()=>{
 const text=elementDescription({...element,x:90,y:90,locked:true,frontOnly:true},wall);
 expect(text).toContain('Independent front');expect(text).toContain('Extends beyond wall end by 18 in');expect(text).toContain('Extends beyond wall top by 18 in');expect(text).toContain('Locked against movement');expect(elementDescription({...element,width:NaN},wall)).toContain('unavailable');
});
it('links selected SVG controls to escaped measured context without describing every scene part',()=>{
 const layout=new ClosetLayoutEngine(DEFAULT_CONFIG).calculateLayout(),scene=prepareSpatialScene(layout),svg=renderSpatial(layout,{elementEditing:true,compartments:true,selectedCompartment:'back:0',selectedDescription:'Silk <test> & "quoted"',idPrefix:'describe',angle:0},scene);
 expect(svg).toContain('<desc id="describe-selected-geometry">Silk &lt;test&gt; &amp; &quot;quoted&quot;</desc>');expect(svg.match(/aria-describedby="describe-selected-geometry"/g)).toHaveLength(2);expect(svg).not.toContain('>Silk <test>');
});
