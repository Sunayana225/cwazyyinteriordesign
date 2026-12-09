import {expect,it} from 'vitest';
import {createSpatialCamera,shortestOrbit,type SpatialCamera} from '@/lib/spatialCamera';

function harness(reduced=false){
 let id=0;const frames=new Map<number,(time:number)=>void>(),values:SpatialCamera[]=[],activity:boolean[]=[];
 const camera=createSpatialCamera({angle:-25,elevation:33},v=>values.push(v),{request:fn=>{frames.set(++id,fn);return id;},cancel:n=>{frames.delete(n);},reducedMotion:()=>reduced},active=>activity.push(active));
 const tick=(time:number)=>{const work=[...frames.values()];frames.clear();work.forEach(fn=>fn(time));};
 return {camera,frames,values,activity,tick};
}
it('coalesces rapid pointer input and commits the final position on release',()=>{
 const h=harness();for(let i=0;i<100;i++)h.camera.queue({angle:i,elevation:40});
 expect(h.frames.size).toBe(1);expect(h.values).toHaveLength(0);h.tick(16);
 expect(h.values).toEqual([{angle:99,elevation:40}]);
 h.camera.queue({angle:110,elevation:120});h.camera.stop(true);
 expect(h.values.at(-1)).toEqual({angle:110,elevation:90});expect(h.frames.size).toBe(0);expect(h.activity.at(-1)).toBe(false);
});
it('reset and disposal cancel stale pending frames',()=>{
 const h=harness();h.camera.queue({angle:100,elevation:60});h.camera.move({angle:-25,elevation:33});h.tick(300);
 expect(h.values).toEqual([{angle:-25,elevation:33}]);
 h.camera.transition({angle:140,elevation:70});h.tick(400);h.camera.stop();const value=h.camera.value;h.tick(800);
 expect(h.camera.value).toEqual(value);expect(h.frames.size).toBe(0);
});
it('animates the shortest orbit and settles exactly at the requested elevation',()=>{
 const h=harness();h.camera.move({angle:350,elevation:20});h.camera.transition({angle:10,elevation:50});
 h.tick(0);h.tick(140);expect(h.camera.value.angle).toBeGreaterThan(350);expect(h.camera.value.angle).toBeLessThan(370);
 h.tick(280);expect(h.camera.value).toEqual({angle:370,elevation:50});expect(h.frames.size).toBe(0);expect(h.activity.at(-1)).toBe(false);
 expect(shortestOrbit(10,350)).toBe(-10);expect(shortestOrbit(0,1080)).toBe(0);
});
it('reduced motion skips intermediate animation and superseding commands win',()=>{
 const h=harness(true);h.camera.transition({angle:90,elevation:15});expect(h.frames.size).toBe(0);expect(h.values).toEqual([{angle:90,elevation:15}]);
 const animated=harness();animated.camera.transition({angle:90,elevation:20});animated.tick(0);animated.tick(100);
 animated.camera.transition({angle:-90,elevation:80});animated.tick(101);animated.tick(381);
 expect(animated.camera.value).toEqual({angle:-90,elevation:80});expect(animated.frames.size).toBe(0);
});
it('a new pointer stream supersedes an in flight transition without a stale frame',()=>{
 const h=harness();h.camera.transition({angle:90,elevation:70});h.tick(0);h.tick(80);
 h.camera.queue({angle:15,elevation:25});expect(h.frames.size).toBe(1);h.tick(96);expect(h.camera.value).toEqual({angle:15,elevation:25});
 h.tick(400);expect(h.camera.value).toEqual({angle:15,elevation:25});expect(h.frames.size).toBe(0);
});
it('bookmarks use the requested camera while animation or pointer delivery is pending',()=>{
 const h=harness();h.camera.transition({angle:-90,elevation:15});h.tick(0);h.tick(50);
 expect(h.camera.value).not.toEqual({angle:-90,elevation:15});expect(h.camera.requestedValue).toEqual({angle:-90,elevation:15});
 h.camera.stop();expect(h.camera.requestedValue).toEqual(h.camera.value);
 h.camera.queue({angle:40,elevation:25});expect(h.camera.requestedValue).toEqual({angle:40,elevation:25});h.camera.move({angle:0,elevation:30});expect(h.camera.requestedValue).toEqual({angle:0,elevation:30});
});
