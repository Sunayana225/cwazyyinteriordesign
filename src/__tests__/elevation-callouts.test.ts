import {it,expect} from 'vitest';
import {placeElevationCallouts} from '@/lib/elevationCallouts';

it('separates crowded level labels while keeping their measured anchors intact',()=>{
  const entries=[{y:600,main:'Floor',sub:'Finished floor',above:false},{y:597,main:'Toe',sub:'Toe kick',above:true},{y:560,main:'40 in',sub:'Lower rod',above:false},{y:530,main:'70 in',sub:'Long hang',above:false},{y:522,main:'78 in',sub:'Upper rod',above:false}];
  const before=structuredClone(entries),placed=placeElevationCallouts(entries);
  for(let i=1;i<placed.length;i++){
    const bottom=placed[i].labelY+(placed[i].above?-3:11),lowerTop=placed[i-1].labelY+(placed[i-1].above?-22:-12);
    expect(bottom).toBeLessThanOrEqual(lowerTop-5);
  }
  expect(placed.every(entry=>entry.y===entries.find(e=>e.main===entry.main)!.y)).toBe(true);
  expect(entries).toEqual(before);
});
