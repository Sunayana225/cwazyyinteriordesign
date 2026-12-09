import {it,expect} from 'vitest';
import {ClosetLayoutEngine} from '@/engine/ClosetLayoutEngine';
import {DEFAULT_CONFIG,EMPTY_WARDROBE} from '@/lib/design';
import {shortfallScore} from '@/lib/capacityScore';
import {alternativeIssues} from '@/lib/roomGeometry';
import {canonicalConfig,validConfig} from '@/lib/storage';

it('adaptive search improves real mixed inventories and never worsens the baseline score or room conflicts',()=>{
  let improvements=0;
  for(const shape of ['walkin-l','walkin-u','corridor'] as const)for(const shirts of [0,20,100])for(const dresses of [0,30]){
    const config=structuredClone(DEFAULT_CONFIG);
    config.closetType=shape;config.roomDimensions={roomWidth:144,roomDepth:144};
    config.wardrobe={...EMPTY_WARDROBE,shirts,longDresses:dresses,tShirts:80,bags:5};
    config.shoes={boots:10,heels:0,sneakers:30,flats:0};
    const baseline=new ClosetLayoutEngine(config).calculateLayout();
    config.planning={allocationMode:'adaptive'};
    const before=JSON.stringify(config),engine=new ClosetLayoutEngine(config),adaptive=engine.calculateLayout();
    const score=shortfallScore(adaptive,config.userInfo.priorityItems),original=shortfallScore(baseline,config.userInfo.priorityItems);
    expect(score).toBeLessThanOrEqual(original+1e-9);
    const conflicts=(layout:typeof adaptive)=>alternativeIssues(layout).reduce((n,[,issues])=>n+issues.length,0);
    expect(conflicts(adaptive)).toBeLessThanOrEqual(conflicts(baseline));
    const issues=(layout:typeof adaptive)=>alternativeIssues(layout).flatMap(([kind,messages])=>messages.map(message=>kind+':'+message));
    expect(issues(adaptive).every(issue=>issues(baseline).includes(issue))).toBe(true);
    if(score<original-1e-9)improvements++;
    expect(engine.calculateLayout()).toEqual(adaptive);
    expect(JSON.stringify(config)).toBe(before);
  }
  expect(improvements).toBeGreaterThan(0);
});

it('preserves manual recipes, wall priorities and adaptive settings through saved configuration',()=>{
  const config=structuredClone(DEFAULT_CONFIG);
  config.closetType='walkin-u';config.roomDimensions={roomWidth:144,roomDepth:144};
  config.planning={allocationMode:'adaptive',walls:{left:{priority:'shoes'}}};
  config.zoneOverrides={columns:{back:[{id:'manual',type:'long-hang',width:144}]}};
  const adaptive=new ClosetLayoutEngine(config).calculateLayout();
  const zoned=new ClosetLayoutEngine({...config,planning:{...config.planning,allocationMode:'zoned'}}).calculateLayout();
  expect(adaptive.walls[0]).toEqual(zoned.walls[0]);
  expect(adaptive.walls[1]).toEqual(zoned.walls[1]);
  expect(canonicalConfig(config).planning?.allocationMode).toBe('adaptive');
  expect(validConfig({...config,planning:{allocationMode:'unbounded'}})).toBe(false);
});
