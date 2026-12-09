import {expect,it} from 'vitest';
import {InteractionResolution} from '@/lib/interactionResolution';
it('reduces density in one allocation after slow active frames and never below half resolution',()=>{const r=new InteractionResolution();expect(r.begin(true)).toBe(1);r.record(13);expect(r.begin(true)).toBe(.5);r.record(18);expect(r.begin(true)).toBe(.5);r.record(100);expect(r.begin(true)).toBe(.5);r.record(2);expect(r.begin(true)).toBe(.5);});
it('restores finished views and fresh gestures, ignoring inactive and invalid timing',()=>{const r=new InteractionResolution();r.record(30);expect(r.begin(true)).toBe(1);for(const ms of [NaN,Infinity,-1,12])r.record(ms);expect(r.begin(true)).toBe(1);r.record(14);expect(r.begin(false)).toBe(1);r.record(100);expect(r.begin(true)).toBe(1);r.record(20);r.reset();expect(r.begin(true)).toBe(1);});

it('starts dense mobile gestures at their bounded interaction density without stepping through allocations',()=>{const r=new InteractionResolution();expect(r.begin(true,true)).toBe(.5);r.record(30);expect(r.begin(true,true)).toBe(.5);expect(r.begin(false,true)).toBe(1);expect(r.begin(true,false)).toBe(1);r.reset();expect(r.begin(true,true)).toBe(.5);});
