import {expect,it} from 'vitest';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {DEFAULT_CONFIG} from '@/lib/design';
import {DEFAULT_FABRICATION} from '@/lib/fabrication';
import {cupboardIssue,cupboardFitIssues,freeformIssue,type CupboardDesign} from '@/lib/freeform';
import {canonicalConfig,serializeDesigns,readBackup} from '@/lib/storage';
import {constraintReport} from '@/lib/constraintReport';
import {designFromWall,addCupboardElement,splitCupboardElement,updateElement,cupboardSVG,readCupboardFile} from '@/lib/cupboardCanvas';
import {cupboardFromSketch,type SketchStroke} from '@/lib/cupboardSketch';
import {drawerTargets,defaultInterior,validInteriors} from '@/lib/drawers';
import {ClosetSVGRenderer} from '@/renderer/ClosetSVGRenderer';
import {renderSpatial} from '@/renderer/SpatialRenderer';
import {wholeSpaceDesign} from '@/lib/wholeSpaceDesign';
const design=():CupboardDesign=>({version:1,width:96,height:96,elements:[{id:'drawer-left',kind:'drawer',x:0,y:3,width:24,height:8,label:'Daily clothes'},{id:'drawer-second',kind:'drawer',x:0,y:11,width:24,height:8,label:'Socks'},{id:'hanging-middle',kind:'long-hang',x:32,y:3,width:32,height:90,label:'Hanging in the middle'},{id:'shelves-right',kind:'shelves',x:72,y:3,width:24,height:90,count:5,label:'Open shelves'}]});
const config=(value=design())=>({...structuredClone(DEFAULT_CONFIG),zoneOverrides:{freeform:{back:value}}});
it('keeps drawers on the left and hanging in the middle without imposing a column template',()=>{
 const c=config(),layout=new ClosetLayoutEngine(c).calculateLayout(),zones=layout.walls[0].zones;
 expect(zones.map(z=>[z.elementId,z.x,z.y,z.width,z.height])).toEqual(design().elements.map(e=>[e.id,e.x,e.y,e.width,e.height]));
 expect(zones[2].rods).toHaveLength(1);expect(zones[0].drawers?.[0].position).toBe(3);expect(zones[3].shelves).toHaveLength(5);
 expect(constraintReport(layout).errors).toEqual([]);expect(layout.capacity?.find(r=>r.label==='Folded storage')?.available).toBeGreaterThan(0);
 expect(layout.inputWarnings?.some(w=>w.startsWith('Free design'))).toBeFalsy();
});
it('preserves stable drawer targets and organizer identities after moving or reordering elements',()=>{
 const original=new ClosetLayoutEngine(config()).calculateLayout(),targets=drawerTargets(original),plan=defaultInterior(targets[0].drawer);
 expect(validInteriors({[targets[0].id]:plan})).toBe(true);
 const changed=design();changed.elements.reverse();changed.elements.find(e=>e.id==='drawer-left')!.x=4;
 const updated=drawerTargets(new ClosetLayoutEngine(config(changed)).calculateLayout());
 expect(updated.find(t=>t.id===targets[0].id)?.identity).toBe(targets[0].identity);
 const c=config(changed);Object.assign(c,{drawerInteriors:{[targets[0].id]:plan}});
 const saved=readBackup(serializeDesigns([{id:'d',name:'Custom cupboard',savedAt:new Date().toISOString(),config:c}]))[0];
 expect(saved.config.zoneOverrides?.freeform?.back).toEqual(changed);expect(saved.config.drawerInteriors?.[targets[0].id]).toBeDefined();
});
it('does not replace an empty manual wall or a changed room with a different automatic template',()=>{
 const empty=design();empty.elements=[];expect(new ClosetLayoutEngine(config(empty)).calculateLayout().zones).toEqual([]);
 const c=config();c.dimensions.width=60;const layout=new ClosetLayoutEngine(c).calculateLayout();expect(layout.zones).toEqual([]);expect(layout.inputWarnings?.join(' ')).toContain('was not applied');expect(constraintReport(layout).errors.some(e=>e.rule==='corrected-input')).toBe(true);
 const result=wholeSpaceDesign(config());expect(result.locked).toBe(true);expect(result.examined).toBe(1);expect(result.candidates.every(o=>o.type==='reach-in')).toBe(true);
});
it('reports the same physical island envelope for a free design as the automatic island',()=>{
 const base={...structuredClone(DEFAULT_CONFIG),closetType:'island' as const,roomDimensions:{roomWidth:400,roomDepth:400},planning:{fabrication:{...DEFAULT_FABRICATION,backThickness:1}}};
 const auto=new ClosetLayoutEngine(base).calculateLayout().walls.find(w=>w.wallId==='island-unit');
 const free=new ClosetLayoutEngine({...base,zoneOverrides:{freeform:{'island-unit':design()}}}).calculateLayout().walls.find(w=>w.wallId==='island-unit');
 expect(free?.unitDepth).toBe(auto?.unitDepth);
});
it('rejects overlaps, out of bounds, roofs, window volumes and insufficient hanging depth',()=>{
 const wall=new ClosetLayoutEngine(DEFAULT_CONFIG).calculateLayout().walls[0],overlap=design();overlap.elements[1].y=5;
 expect(cupboardFitIssues(overlap,wall).join(' ')).toContain('overlaps');
 expect(cupboardFitIssues(design(),{...wall,unitDepth:12}).join(' ')).toContain('hanging needs');
 const c=config();c.planning={windowStrategy:'fit-around',windows:[{id:'w',wall:'back',offset:36,width:20,sill:40,height:20}]};
 expect(new ClosetLayoutEngine(c).calculateLayout().zones).toEqual([]);
 c.planning={walls:{back:{ceilingProfile:[{offset:0,height:96},{offset:96,height:60}]}}};expect(new ClosetLayoutEngine(c).calculateLayout().zones).toEqual([]);
 expect(cupboardFitIssues(design(),wall,{}, {spans:[[30,96]]}).join(' ')).toContain('reserved');
});
it('validates and canonicalizes imported element data without retaining unknown fields',()=>{
 const value=design();Object.assign(value,{foreign:'discard'});Object.assign(value.elements[0],{script:'discard'});
 const canonical=canonicalConfig(config(value)).zoneOverrides!.freeform!.back!;expect(canonical).not.toHaveProperty('foreign');expect(canonical.elements[0]).not.toHaveProperty('script');
 expect(readCupboardFile(JSON.stringify(value))).toEqual(canonical);
 for(const change of [{id:'bad" onclick="x'},{id:'drawer-second'},{width:NaN},{height:0},{label:'x'.repeat(81)},{kind:'unsafe'},{count:25}]){const broken=design();Object.assign(broken.elements[0],change);expect(cupboardIssue(broken)).not.toBeNull();}
 expect(freeformIssue({unknown:design()})).not.toBeNull();expect(()=>readCupboardFile('x'.repeat(150001))).toThrow('150 KB');expect(()=>readCupboardFile('ü'.repeat(80000))).toThrow('150 KB');
});
it('imports generated drawers separately and supports split, add, move and grouped vector labels',()=>{
 const wall=new ClosetLayoutEngine(DEFAULT_CONFIG).calculateLayout().walls[0],imported=designFromWall(wall);
 expect(imported.elements.filter(e=>e.kind==='drawer').length).toBe(drawerTargets(new ClosetLayoutEngine(DEFAULT_CONFIG).calculateLayout()).length);
 let value:CupboardDesign={version:1,width:96,height:96,elements:[]};value=addCupboardElement(value,'shelves');const id=value.elements[0].id;
 value=splitCupboardElement(value,id,2,'horizontal');expect(value.elements).toHaveLength(2);expect(value.elements[0].height).toBe(12);
 value=updateElement(value,id,{x:30,label:'<Scarves & hats>'});expect(cupboardSVG(value)).toContain('&lt;Scarves &amp; hats&gt;');expect(cupboardSVG(value)).toContain(`id="${id}"`);
});
const rectangle=(x:number,y:number,w:number,h:number):SketchStroke=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h},{x,y}];
it('converts rough rectangular compartments, an outer frame and partial dividers into editable cells',()=>{
 const rectangles=cupboardFromSketch([rectangle(0,3,24,8),rectangle(32,3,32,90)],96,96);expect(rectangles.design.elements).toHaveLength(2);expect(rectangles.design.elements[1].x).toBe(32);
 expect(cupboardFromSketch([rectangle(0,3,96,93)],96,96).design.elements).toHaveLength(1);
 const divided=cupboardFromSketch([[{x:0,y:30},{x:32,y:30}],[{x:32,y:3},{x:32,y:96}]],96,96);expect(divided.design.elements).toHaveLength(3);
 expect(cupboardFitIssues(divided.design,{wallId:'back',width:96,height:96,unitDepth:24})).toEqual([]);
 expect(()=>cupboardFromSketch([rectangle(0,3,30,40),rectangle(15,20,30,40)],96,96)).toThrow('overlap');
 expect(()=>cupboardFromSketch([[{x:0,y:3},{x:80,y:80}]],96,96)).toThrow('No compartments');
});
it('escapes user labels in elevation and vector output while keeping capacity purpose separate',()=>{
 const value=design();value.elements[0].label='<script>alert(1)</script>';
 const layout=new ClosetLayoutEngine(config(value)).calculateLayout();const svg=new ClosetSVGRenderer(layout,{showLabels:true,showDimensions:true,interactiveDrawers:true,style:'modern',woodFinish:'medium'}).renderElevation();
 expect(svg).toContain('&lt;script&gt;');expect(svg).not.toContain('<script>');expect(svg).toContain('back:e-drawer-left:0');
 expect(layout.zones[0].drawers?.[0].purpose).toBe('folded');expect(renderSpatial(layout,{interactive:true})).toContain('back:e-drawer-left:0');
});
