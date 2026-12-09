import {expect,it,vi} from 'vitest';
import {IdleWork} from '@/lib/idleWork';
it('coalesces idle preparation, yields when busy, and rejects cancelled callbacks',()=>{
 const callbacks:Array<(deadline:{timeRemaining:()=>number})=>void>=[],work=vi.fn(),cancel=vi.fn();
 const idle=new IdleWork(work,callback=>{callbacks.push(callback);return callbacks.length-1;},cancel);
 idle.schedule();idle.schedule();expect(callbacks).toHaveLength(1);
 callbacks[0]({timeRemaining:()=>1});expect(work).not.toHaveBeenCalled();expect(callbacks).toHaveLength(2);
 idle.cancel();expect(cancel).toHaveBeenCalledWith(1);idle.schedule();callbacks[1]({timeRemaining:()=>40});expect(work).not.toHaveBeenCalled();
 callbacks[2]({timeRemaining:()=>40});expect(work).toHaveBeenCalledTimes(1);
 idle.schedule();idle.dispose();callbacks[3]({timeRemaining:()=>40});idle.schedule();expect(work).toHaveBeenCalledTimes(1);expect(callbacks).toHaveLength(4);
});
