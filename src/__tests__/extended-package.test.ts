import {it,expect} from 'vitest';
import {DEFAULT_CONFIG} from '@/lib/design';
import {DEFAULT_FABRICATION,fabricationReport} from '@/lib/fabrication';
import {DEFAULT_ACCESS} from '@/lib/accessSettings';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {buildPrintDocument} from '@/engine/PDFExporter';
import {DEFAULT_PRINT,printSections} from '@/lib/printSettings';
import {exportPreflight} from '@/lib/exportPreflight';
import {fixtureHardware} from '@/evaluation/hardwareFixtures';
import {DEFAULT_TOLERANCES} from '@/lib/hardwareSettings';
import {recordPlanningReview} from '@/lib/planningReview';
it('prints the complete applied model with escaped collections, supplier references and all doors',()=>{
 const c=structuredClone(DEFAULT_CONFIG);c.closetType='walkin-u';c.roomDimensions={roomWidth:144,roomDepth:144};c.planning={fabrication:{...DEFAULT_FABRICATION},access:{...DEFAULT_ACCESS,ratingSource:'Supplier <A>',plannedShelfKg:20},roomOutline:[{x:0,y:0},{x:144,y:0},{x:144,y:144},{x:0,y:144}],walls:{back:{ceilingProfile:[{offset:0,height:40},{offset:96,height:96}]}},storageItems:[{id:'watches',name:'Watches <script>',quantity:10,width:3,depth:4,height:2,method:'drawer',category:'accessories',rotate:true,layers:1,collection:'jewelry',weightKg:.3}],doors:[{id:'entry2',label:'Bathroom <entry>',wall:'front',offset:0,width:30,hinge:'left',swing:'in'}]};
 const layout=new ClosetLayoutEngine(c).calculateLayout(),settings={...DEFAULT_PRINT,fabrication:true,roomSchedule:true},html=buildPrintDocument([{layout,config:c,settings}]);
 for(const phrase of ['Measured collection','Access and shelf load checks','Measured room boundary','ceiling profile','Cabinet construction, cutting, and quote','Watches &lt;script&gt;','Supplier &lt;A&gt;','Bathroom &lt;entry&gt;'])expect(html.toLowerCase()).toContain(phrase.toLowerCase());
 expect(html).not.toContain('Watches <script>');expect(html).not.toMatch(/NaN|Infinity/);
 expect(printSections(layout,c,settings)).toEqual(expect.arrayContaining(['Measured collection schedule','Access and shelf load checks','Measured room boundary','Measured ceiling profiles']));
 expect(exportPreflight(layout,c,{floorPlan:false}).scope.some(message=>message.includes('configured door'))).toBe(true);
});
it('cannot price unapplied construction geometry and splits supported shelf cuts into clear bays',()=>{
 const c=structuredClone(DEFAULT_CONFIG);const original=new ClosetLayoutEngine(c).calculateLayout();expect(fabricationReport(original,DEFAULT_FABRICATION).status).toBe('construction settings not applied');
 c.planning={fabrication:{...DEFAULT_FABRICATION},supportSpan:20};const layout=new ClosetLayoutEngine(c).calculateLayout(),report=fabricationReport(layout);
 const shelfParts=report.parts.filter(part=>part.label==='Shelf');expect(shelfParts.length).toBeGreaterThan(0);expect(shelfParts.every(part=>part.length<23)).toBe(true);
 const pins=layout.walls.flatMap(wall=>wall.zones).reduce((sum,zone)=>sum+(zone.shelves?.length??0)*((zone.supports?.length??0)+1)*4,0);expect(report.lines.find(line=>line.label==='Shelf pins')?.quantity).toBe(pins);
});
it('prints hardware, uncertainty and review evidence only with construction selected',()=>{const c=structuredClone(DEFAULT_CONFIG);c.planning={hardware:fixtureHardware(),tolerances:{...DEFAULT_TOLERANCES,siteError:.125},fabrication:DEFAULT_FABRICATION};c.planning.review=recordPlanningReview(c,'Reviewer <name>','changes-requested','Check <anchor>');const layout=new ClosetLayoutEngine(c).calculateLayout(),settings={...DEFAULT_PRINT,fabrication:true},html=buildPrintDocument([{layout,config:c,settings}]);for(const text of ['Hardware compatibility and tolerance analysis','Planning coordination review','Reviewer &lt;name&gt;','Check &lt;anchor&gt;'])expect(html).toContain(text);expect(html).not.toContain('Reviewer <name>');expect(printSections(layout,c,settings)).toContain('Planning coordination review');const hidden=buildPrintDocument([{layout,config:c,settings:{...settings,fabrication:false}}]);expect(hidden).not.toContain('<h2>Planning coordination review</h2>');});
