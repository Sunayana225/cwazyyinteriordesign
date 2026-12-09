import {it,expect} from 'vitest';
import {DEFAULT_FABRICATION,fabricationReport,fabricationIssue,nestParts,fabricationCSV,type CutPart} from '@/lib/fabrication';
import {DEFAULT_CONFIG} from '@/lib/design';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {canonicalConfig,validConfig} from '@/lib/storage';
import {buildPrintDocument} from '@/engine/PDFExporter';
import {DEFAULT_PRINT} from '@/lib/printSettings';
const options=()=>({...DEFAULT_FABRICATION,stockLength:120,stockWidth:60,carcassSheetPrice:100,backSheetPrice:30,drawerSheetPrice:50,slidePairPrice:10,handlePrice:2,rodFootPrice:3,bracketPrice:1,shelfPinPrice:.1,edgeBandFootPrice:.2,taxPercent:10,laborHours:2,laborRate:20});
const part=(patch:Partial<CutPart>={}):CutPart=>({id:'part',wallId:'back',label:'Test board',material:'carcass',length:20,width:10,thickness:.75,quantity:4,edgeBand:20,...patch});
it('nests every cut rectangle inside trimmed stock with no overlap and explicit saw clearance',()=>{
 const settings={...options(),stockLength:42,stockWidth:22,margin:1,kerf:.125,grainLocked:false},parts=[part({quantity:9}),part({id:'other',length:8,width:6,quantity:11})],result=nestParts(parts,settings);
 expect(result.unplaced).toEqual([]);expect(result.placed).toHaveLength(20);
 for(const [index,piece]of result.placed.entries()){
  expect(piece.x).toBeGreaterThanOrEqual(1);expect(piece.y).toBeGreaterThanOrEqual(1);expect(piece.x+piece.length).toBeLessThanOrEqual(41+.00001);expect(piece.y+piece.width).toBeLessThanOrEqual(21+.00001);
  for(const other of result.placed.slice(index+1))if(other.sheet===piece.sheet&&other.material===piece.material){const separated=piece.x+piece.length+settings.kerf<=other.x+.00001||other.x+other.length+settings.kerf<=piece.x+.00001||piece.y+piece.width+settings.kerf<=other.y+.00001||other.y+other.width+settings.kerf<=piece.y+.00001;expect(separated).toBe(true);}
 }
});
it('honors grain and reports oversized pieces instead of pricing them as nested',()=>{
 const settings={...options(),stockLength:24,stockWidth:12,margin:0};
 expect(nestParts([part({length:10,width:20,quantity:1})],settings).unplaced[0].quantity).toBe(1);
 const rotated=nestParts([part({length:10,width:20,quantity:1})],{...settings,grainLocked:false});expect(rotated.unplaced).toEqual([]);expect(rotated.placed[0].rotated).toBe(true);
});
it('links construction depth, measured fit, cut dimensions and entered prices',()=>{
 const c=structuredClone(DEFAULT_CONFIG);c.planning={fabrication:options()};
 const layout=new ClosetLayoutEngine(c).calculateLayout(),report=fabricationReport(layout);
 expect(report.parts.length).toBeGreaterThan(0);expect(report.unplaced).toEqual([]);expect(report.status).toBe('priced worksheet');expect(report.missingPrices).toEqual([]);expect(report.total).toBeCloseTo(report.subtotal+report.tax,2);
 expect(report.parts.filter(p=>p.label==='Cabinet sides').every(p=>p.width===23.75)).toBe(true);
 expect(report.lines.find(line=>line.label==='Labor')?.total).toBe(40);
 expect(canonicalConfig(c).planning?.fabrication).toEqual(c.planning.fabrication);
 expect(fabricationCSV(layout)).toContain('length_in');
 const html=buildPrintDocument([{layout,config:c,settings:{...DEFAULT_PRINT,fabrication:true}}]);expect(html).toContain('Cabinet construction, cutting, and quote');expect(html).toContain('INR');expect(html).toContain('Butt-jointed');
});
it('does not claim a complete quote when supplier rates or stock capacity are missing',()=>{
 const c=structuredClone(DEFAULT_CONFIG);c.planning={fabrication:{...DEFAULT_FABRICATION}};let report=fabricationReport(new ClosetLayoutEngine(c).calculateLayout());expect(report.missingPrices.length).toBeGreaterThan(0);expect(report.status).not.toBe('priced worksheet');
 c.planning.fabrication={...options(),stockLength:10,stockWidth:10};report=fabricationReport(new ClosetLayoutEngine(c).calculateLayout());expect(report.status).toBe('incomplete nesting');expect(report.unplaced.length).toBeGreaterThan(0);
});
it('validates rates, currency and manufacturing dimensions before persistence',()=>{
 expect(fabricationIssue(options())).toBeNull();for(const patch of [{panelThickness:2},{backThickness:0},{kerf:-1},{taxPercent:101},{currency:'usd'},{stockWidth:1,margin:1},{laborRate:Infinity}])expect(fabricationIssue({...options(),...patch})).not.toBeNull();
 expect(validConfig({...DEFAULT_CONFIG,planning:{fabrication:options()}})).toBe(true);
});
