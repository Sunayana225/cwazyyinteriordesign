import {it,expect} from 'vitest';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {DEFAULT_CONFIG,EMPTY_WARDROBE,capacityReport} from '@/lib/design';
import {canonicalConfig,validConfig} from '@/lib/storage';
import {packItems,customStorageRows,storageItemsIssue,type StorageItem} from '@/lib/customStorage';
import {columnsFromWall} from '@/lib/layoutColumns';
import {buildPrintDocument} from '@/engine/PDFExporter';
import {unassessedStorage} from '@/lib/storageFit';
const item=(method:StorageItem['method']='shelf'):StorageItem=>({id:'collection',name:'Scarves & <keepsakes>',quantity:30,width:3,depth:5,height:2,method,category:'accessories',rotate:true,layers:1,collection:'custom'});
const config=()=>({...structuredClone(DEFAULT_CONFIG),wardrobe:{...EMPTY_WARDROBE},shoes:{boots:0,heels:0,sneakers:0,flats:0}});

it.each(['shelf','drawer','hanging'] as const)('allocates actual measured %s items without crediting unrelated storage',method=>{
  const c=config();c.planning={storageItems:[item(method)]};
  const layout=new ClosetLayoutEngine(c).calculateLayout(),row=layout.capacity!.find(row=>row.itemId==='collection')!;
  expect(row.required).toBe(30);expect(row.available).toBeGreaterThan(0);
  expect(layout.capacity!.filter(row=>!row.itemId).every(row=>row.available===0)).toBe(true);
  const snapshot=structuredClone(c);expect(new ClosetLayoutEngine(c).calculateLayout()).toEqual(layout);expect(c).toEqual(snapshot);
  const print=buildPrintDocument([{config:c,layout}]);expect(print).toContain('Measured collections');expect(print).toContain('Scarves &amp; &lt;keepsakes&gt;');expect(print).not.toContain('Scarves & <keepsakes>');
});
it('uses measured layers and rotation rather than volume-only packing',()=>{
  expect(packItems(item(),5,3,2)).toBe(1);
  expect(packItems({...item(),rotate:false},5,3,2)).toBe(0);
  expect(packItems({...item(),layers:3},6,10,6)).toBe(12);
  expect(packItems({...item(),layers:3},6,10,5.99)).toBe(8);
});
it('leaves impossible or too-deep items outstanding and respects shelf dividers',()=>{
  const c=config();c.dimensions.depth=12;c.planning={storageItems:[{...item(),depth:20,rotate:false}]};
  const layout=new ClosetLayoutEngine(c).calculateLayout();expect(layout.capacity!.find(row=>row.itemId)?.available).toBe(0);
  c.planning={storageItems:[{...item(),width:40,depth:8,rotate:false}],supportSpan:32};
  expect(new ClosetLayoutEngine(c).calculateLayout().capacity!.find(row=>row.itemId)?.available).toBe(0);
});
it('spends measured demand once across walls and preserves custom column assignments',()=>{
  const c=config();c.closetType='walkin-u';c.roomDimensions={roomWidth:144,roomDepth:144};c.planning={storageItems:[item()]};
  const layout=new ClosetLayoutEngine(c).calculateLayout();
  expect(layout.walls.filter(w=>w.zones.some(z=>z.storageItemId))).toHaveLength(1);
  const recipe=columnsFromWall(layout.walls[0]);expect(recipe.some(column=>column.storageItemId==='collection')).toBe(true);
  c.zoneOverrides={columns:{back:recipe}};
  const edited=new ClosetLayoutEngine(c).calculateLayout();expect(edited.capacity!.find(row=>row.itemId)?.available).toBeGreaterThanOrEqual(30);
  expect(canonicalConfig(c).zoneOverrides?.columns?.back?.some(column=>column.storageItemId==='collection')).toBe(true);
  expect(canonicalConfig(c).planning?.storageItems).toEqual(c.planning.storageItems);
});
it('measures jewelry quantity in dedicated drawers and keeps other capacities separate',()=>{
  const c=config();c.wardrobe.jewelry=true;c.planning={storageItems:[{...item('drawer'),name:'Jewelry',collection:'jewelry'}]};
  const layout=new ClosetLayoutEngine(c).calculateLayout();expect(unassessedStorage(c)).toBe('');
  expect(layout.capacity!.find(row=>row.label==='Folded storage')?.available).toBe(0);
  expect(customStorageRows(c.planning.storageItems,layout.zones,c.planning)[0].available).toBeGreaterThanOrEqual(30);
});
it('rejects malformed inventories, duplicates and unsupported hanging stacks',()=>{
  const c=config();c.planning={storageItems:[item()]};expect(validConfig(c)).toBe(true);
  for(const patch of [{quantity:-1},{quantity:1.5},{depth:121},{width:NaN},{height:0},{layers:21},{rotate:'yes'},{method:'unknown'}])expect(storageItemsIssue([{...item(),...patch}])).not.toBeNull();
  expect(storageItemsIssue([item(),item()])).toContain('id');
  expect(storageItemsIssue([{...item('hanging'),layers:2}])).toContain('layers');
  expect(capacityReport({...c,includeCustom:false},[]).some(row=>row.itemId)).toBe(false);
});
