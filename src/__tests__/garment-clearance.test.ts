import {it,expect} from 'vitest';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {DEFAULT_CONFIG,EMPTY_WARDROBE} from '@/lib/design';

it('keeps measured garments outstanding when the rod cannot provide their drop',()=>{
  for(const kind of ['long','short'] as const){
    const config=structuredClone(DEFAULT_CONFIG);
    config.dimensions.height=kind==='long'?72:36;
    config.wardrobe={...EMPTY_WARDROBE,[kind==='long'?'longDresses':'shirts']:10};
    config.shoes={boots:0,heels:0,sneakers:0,flats:0};
    config.planning={garmentLengths:{long:90,short:50}};
    const layout=new ClosetLayoutEngine(config).calculateLayout();
    expect(layout.walls.flatMap(w=>w.zones).flatMap(z=>z.rods??[])).toEqual([]);
    expect(layout.capacity?.find(r=>r.label.startsWith(kind==='long'?'Long':'Short'))?.available).toBe(0);
    expect(layout.inputWarnings?.some(w=>w.includes('demand remains unallocated'))).toBe(true);
  }
});

it('every generated rod provides measured clearance to the floor or next rod',()=>{
  for(const height of [36,60,72,84,96,144])for(const short of [12,30,50,60]){
    const config=structuredClone(DEFAULT_CONFIG);
    config.dimensions.height=height;
    config.wardrobe={...EMPTY_WARDROBE,shirts:50};
    config.shoes={boots:0,heels:0,sneakers:0,flats:0};
    config.planning={garmentLengths:{long:60,short}};
    const layout=new ClosetLayoutEngine(config).calculateLayout();
    for(const zone of layout.zones){
      const rods=[...(zone.rods??[])].sort((a,b)=>a.height-b.height);
      rods.forEach((rod,i)=>expect(rod.height-(i?rods[i-1].height:zone.y)).toBeGreaterThanOrEqual(short));
    }
  }
});

it('does not let impossible long garments consume width needed by fitting short garments',()=>{
  const config=structuredClone(DEFAULT_CONFIG);config.dimensions={width:36,height:72,depth:24};
  config.wardrobe={...EMPTY_WARDROBE,longDresses:100,shirts:5};
  config.shoes={boots:0,heels:0,sneakers:0,flats:0};
  config.planning={garmentLengths:{long:90,short:30}};
  const layout=new ClosetLayoutEngine(config).calculateLayout();
  expect(layout.capacity?.find(r=>r.label.startsWith('Short'))?.available).toBeGreaterThanOrEqual(9);
  expect(layout.capacity?.find(r=>r.label.startsWith('Long'))?.available).toBe(0);
});

it('discloses rejected direct-engine planning constraints instead of silently dropping them',()=>{
  const config=structuredClone(DEFAULT_CONFIG);config.planning={clearanceTarget:NaN};
  const layout=new ClosetLayoutEngine(config).calculateLayout();
  expect(layout.inputWarnings?.join(' ')).toContain('Invalid planning constraints were not applied: planning.clearanceTarget');
});
