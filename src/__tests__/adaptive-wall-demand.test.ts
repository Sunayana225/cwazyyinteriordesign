import {it,expect} from 'vitest';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {DEFAULT_CONFIG,EMPTY_WARDROBE} from '@/lib/design';

it('fits bags and belts in a narrow accessory-only closet',()=>{
  const config=structuredClone(DEFAULT_CONFIG);
  config.dimensions.width=24;
  config.wardrobe={...EMPTY_WARDROBE,bags:3,belts:4};
  config.shoes={boots:0,heels:0,sneakers:0,flats:0};
  const layout=new ClosetLayoutEngine(config).calculateLayout();
  expect(layout.capacity?.find(r=>r.label==='Bags')?.available).toBeGreaterThanOrEqual(3);
  expect(layout.capacity?.find(r=>r.label==='Belts')?.available).toBeGreaterThanOrEqual(4);
});

it('uses a shallow hanging wall for shoes while retaining hanging demand elsewhere',()=>{
  const config=structuredClone(DEFAULT_CONFIG);
  config.closetType='walkin-l';
  config.roomDimensions={roomWidth:96,roomDepth:144};
  config.wardrobe={...EMPTY_WARDROBE,shirts:10};
  config.shoes={boots:0,heels:0,sneakers:10,flats:0};
  config.planning={walls:{back:{depth:14}}};
  const layout=new ClosetLayoutEngine(config).calculateLayout();
  expect(layout.walls[0].zones.some(z=>z.type==='shoe-shelves')).toBe(true);
  expect(layout.capacity?.find(r=>r.label==='sneakers')?.available).toBeGreaterThanOrEqual(10);
  expect(layout.capacity?.find(r=>r.label.startsWith('Short'))?.available).toBeGreaterThanOrEqual(18);
});

it('does not reserve most of an accessory closet for items that cannot fit its depth',()=>{
  const config=structuredClone(DEFAULT_CONFIG);config.dimensions={width:96,height:96,depth:14};
  config.wardrobe={...EMPTY_WARDROBE,bags:18,longDresses:20};
  config.shoes={boots:0,heels:0,sneakers:10,flats:0};
  config.planning={shoeLengths:{sneakers:20}};
  const layout=new ClosetLayoutEngine(config).calculateLayout();
  expect(layout.zones.find(z=>z.shelves?.some(s=>s.purpose==='bags'))?.width).toBe(96);
  expect(layout.capacity?.find(r=>r.label==='Bags')?.available).toBeGreaterThanOrEqual(18);
  expect(layout.capacity?.find(r=>r.label==='sneakers')?.available).toBe(0);
  expect(layout.capacity?.find(r=>r.label.startsWith('Long'))?.available).toBe(0);
});
