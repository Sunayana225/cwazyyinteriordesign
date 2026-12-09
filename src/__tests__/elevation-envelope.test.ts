import {it,expect} from 'vitest';
import {DEFAULT_CONFIG,EMPTY_WARDROBE} from '@/lib/design';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {ceilingMinimum,elevationBands} from '@/lib/elevationEnvelope';
import {ceilingWarnings,windowStorageConflicts} from '@/lib/roomGeometry';
import {validConfig,canonicalConfig} from '@/lib/storage';
import {confirmSurvey,surveyState} from '@/lib/surveyReview';
import {surveyChanges} from '@/lib/surveyChanges';
import {wallElevation} from '@/lib/wallElevation';
import {ClosetSVGRenderer} from '@/renderer/ClosetSVGRenderer';
import {spatialOpenings} from '@/renderer/SpatialRenderer';

it('steps modules beneath every point of a sloped ceiling while preserving full inventory demand',()=>{
 const config=structuredClone(DEFAULT_CONFIG);config.dimensions.width=120;config.wardrobe={...EMPTY_WARDROBE,shirts:40,tShirts:100};config.shoes={boots:0,heels:0,sneakers:0,flats:0};
 const profile=[{offset:0,height:30},{offset:120,height:96}];config.planning={walls:{back:{ceilingProfile:profile}}};
 const engine=new ClosetLayoutEngine(config),layout=engine.calculateLayout();expect(layout.zones.length).toBeGreaterThan(2);expect(engine.calculateLayout()).toEqual(layout);
 for(const zone of layout.zones)expect(zone.y+zone.height).toBeLessThanOrEqual(ceilingMinimum(profile,zone.x,zone.x+zone.width,96)+.00001);
 expect(ceilingWarnings(layout)).toEqual([]);expect(layout.capacity!.find(row=>row.label.startsWith('Short'))?.required).toBe(72);
 expect(spatialOpenings(layout).some(opening=>opening.kind==='ceiling')).toBe(true);
 const svg=new ClosetSVGRenderer(wallElevation(layout,layout.walls[0]),{showDimensions:true,showLabels:true,style:'modern',woodFinish:'medium'}).renderElevation();expect(svg).toContain('data-ceiling-profile');expect(svg).not.toMatch(/NaN|Infinity/);
});
it('generates storage beneath and above openings without claiming the blocked height',()=>{
 const config=structuredClone(DEFAULT_CONFIG);config.wardrobe={...EMPTY_WARDROBE,tShirts:100};config.shoes={boots:0,heels:0,sneakers:0,flats:0};
 config.planning={windowStrategy:'fit-around',windows:[{id:'window',wall:'back',offset:0,width:96,sill:36,height:24}]};
 const layout=new ClosetLayoutEngine(config).calculateLayout();expect(layout.zones.some(zone=>zone.y<36)).toBe(true);expect(layout.zones.some(zone=>zone.y>=60)).toBe(true);
 expect(windowStorageConflicts(layout)).toEqual([]);for(const zone of layout.zones)expect(zone.y+zone.height<=36+.00001||zone.y>=60-.00001).toBe(true);
 config.planning.windowStrategy='reserve-column';expect(new ClosetLayoutEngine(config).calculateLayout().zones).toEqual([]);
});
it('handles overlapping windows, raised floors, valleys and openings that reach beyond the roof',()=>{
 const profile=[{offset:0,height:96},{offset:48,height:40},{offset:96,height:96}],windows=[{id:'a',wall:'back' as const,offset:0,width:72,sill:20,height:30},{id:'b',wall:'back' as const,offset:24,width:72,sill:40,height:50}];
 const bands=elevationBands(0,96,90,6,profile,windows,true);
 for(const band of bands){expect(band.top).toBeGreaterThan(band.bottom);expect(band.top+6).toBeLessThanOrEqual(ceilingMinimum(profile,band.start,band.end,96)+.00001);for(const window of windows)if(window.offset<band.end&&window.offset+window.width>band.start)expect(band.top+6<=window.sill+.00001||band.bottom+6>=window.sill+window.height-.00001).toBe(true);}
});
it('validates/persists profiles and makes survey confirmation stale after a roof changes',()=>{
 const config=structuredClone(DEFAULT_CONFIG);config.planning={windowStrategy:'fit-around',walls:{back:{ceilingProfile:[{offset:0,height:30},{offset:96,height:96}]}}};
 expect(validConfig(config)).toBe(true);expect(canonicalConfig(config).planning).toEqual(config.planning);config.surveyConfirmation=confirmSurvey(config);config.planning.walls!.back!.ceilingProfile![0].height=40;expect(surveyState(config)).toBe('stale');expect(surveyChanges(config)?.some(change=>change.field==='back ceiling profile')).toBe(true);
 for(const points of [[{offset:0,height:30}],[{offset:10,height:30},{offset:5,height:80}],[{offset:0,height:NaN},{offset:96,height:96}]])expect(validConfig({...config,planning:{walls:{back:{ceilingProfile:points}}}})).toBe(false);
});
