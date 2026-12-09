import {expect,it} from 'vitest';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {DEFAULT_CONFIG} from '@/lib/design';
import {spatialPresentation} from '@/renderer/SpatialPresentation';
it('exports a self contained material and camera study with explicit view coverage',()=>{
 const layout=new ClosetLayoutEngine({...structuredClone(DEFAULT_CONFIG),closetType:'island',roomDimensions:{roomWidth:192,roomDepth:180}}).calculateLayout();
 const html=spatialPresentation(layout,{woodFinish:'dark',lighting:'gallery',islandOnly:true,angle:60,elevation:40,interactive:true});
 expect(html).toContain('Dark Espresso');expect(html).toContain('Island isolated');expect(html).toContain('lighting&quot;:&quot;gallery');expect(html).toContain('angle&quot;:60');
 expect(html).toContain('presentation-wood-0');expect(html).not.toContain('tabindex');expect(html).not.toContain('data-spatial-wall="back"');expect(html).toContain('not a scaled fabrication drawing');
 expect(html).toContain('@page{size:Letter');expect(html).not.toMatch(/<script|<link|<img/);
});
it('escapes renamed storage and identifies an intentionally empty view',()=>{
 const layout=new ClosetLayoutEngine(structuredClone(DEFAULT_CONFIG)).calculateLayout();layout.walls[0].label='<img src=x onerror=alert(1)>';
 const html=spatialPresentation(layout);expect(html).toContain('&lt;img');expect(html).not.toContain('<img');
 expect(spatialPresentation(layout,{hiddenWalls:layout.walls.map(w=>w.wallId)})).toContain('no visible storage units');
});
