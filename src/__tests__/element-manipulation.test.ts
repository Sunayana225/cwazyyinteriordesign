import {expect,it} from 'vitest';
import {constrainElement} from '@/lib/elementManipulation';
import type {CupboardElement} from '@/lib/freeform';
const original:CupboardElement={id:'silk',kind:'shelves',x:12,y:3,width:40,height:20,label:'Silk'};
it('locks the requested movement axis without mutating the source or metadata',()=>{
 const proposed={...original,x:28,y:18};expect(constrainElement(original,proposed,false,'horizontal',false)).toEqual({...original,x:28});expect(constrainElement(original,proposed,false,'vertical',false)).toEqual({...original,y:18});expect(original.x).toBe(12);
});
it('supports width-only and height-only resizing independently of position',()=>{
 const proposed={...original,width:60,height:35};expect(constrainElement(original,proposed,true,'horizontal',false)).toEqual({...original,width:60});expect(constrainElement(original,proposed,true,'vertical',false)).toEqual({...original,height:35});
});
it('retains proportions from the dominant gesture axis and respects physical size limits',()=>{
 const proposed={...original,width:60,height:22};expect(constrainElement(original,proposed,true,'free',true)).toEqual({...original,width:60,height:30});expect(constrainElement(original,{...original,width:2000,height:1000},true,'free',true)).toEqual({...original,width:1200,height:600});expect(constrainElement(original,{...original,width:.1,height:.1},true,'free',true)).toEqual({...original,width:2,height:1});
});
it('rejects a non-finite manipulation instead of creating invalid draft geometry',()=>{expect(constrainElement(original,{...original,width:NaN},true,'free',true)).toBe(original);});
