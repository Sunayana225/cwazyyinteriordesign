import {expect,it} from 'vitest';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {DEFAULT_CONFIG} from '@/lib/design';
import {architecturalDrawingSet} from '@/renderer/ArchitecturalDrawingSet';
import {renderSpatial} from '@/renderer/SpatialRenderer';
it('coordinates every wall elevation with the measured plan and full axonometric model',()=>{
 const layout=new ClosetLayoutEngine({...structuredClone(DEFAULT_CONFIG),closetType:'walkin-u',roomDimensions:{roomWidth:144,roomDepth:144}}).calculateLayout();
 layout.walls[0].label='<script>bad()</script>';
 const html=architecturalDrawingSet(layout,{hiddenWalls:layout.walls.map(w=>w.wallId),islandOnly:true});
 expect(html).toContain('Room plan');expect(html).toContain('Axonometric cabinet study');
 expect(html.match(/class="sheet"/g)).toHaveLength(layout.walls.length+2);
 for(const w of layout.walls)expect(html).toContain(`Unit ${w.wallId}:`);
 expect(html).not.toMatch(/<script|<link|tabindex=/);expect(html).toContain('&lt;script&gt;');expect(html).toContain('Use written dimensions');
 expect(html).toContain('data-spatial-wall="back"');expect(html).toContain('@page{size:A3 landscape');expect(html).not.toContain('NaN');
 expect(html).toContain('height:100%!important');
});
it('keeps the same geometry and occlusion for architectural and blueprint line views',()=>{
 const layout=new ClosetLayoutEngine(structuredClone(DEFAULT_CONFIG)).calculateLayout();
 const material=renderSpatial(layout),ink=renderSpatial(layout,{drawingStyle:'architectural'}),blue=renderSpatial(layout,{drawingStyle:'blueprint'});
 const count=(svg:string)=>(svg.match(/data-spatial-wall=/g)??[]).length;
 expect(count(ink)).toBe(count(material));expect(count(blue)).toBe(count(material));
 expect(ink).toContain('stroke="#252525"');expect(blue).toContain('stroke="#173d77"');expect(ink).not.toContain('data-material-grain');expect(ink).not.toContain('data-contact-shadow');
 expect(ink).toContain('drawingStyle&quot;:&quot;architectural');
});
