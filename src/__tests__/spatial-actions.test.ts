import {it,expect} from 'vitest';
import {duplicateElement} from '@/lib/spatialActions';
import {elementsOverlap} from '@/lib/freeform';
import type {ElementDesigns} from '@/lib/spatialElements';
const wall={wallId:'back' as const,label:'Back',width:96,height:96,unitDepth:24,elevationRef:'A',zones:[]};
const design=():ElementDesigns=>({back:{version:1,width:96,height:96,elements:[{id:'shelf',kind:'shelves',x:0,y:3,width:24,height:24,label:'My shelf',count:1,shelfAllowance:1.5,shelfDepth:22}]}});
it('duplicates into free space with unique identity and intact measured metadata without mutating the original',()=>{
 const source=design(),before=structuredClone(source),copy=duplicateElement(source,wall,'shelf')!,second=duplicateElement(copy.designs,wall,'shelf')!;
 expect(copy.id).not.toBe('shelf');expect(second.id).not.toBe(copy.id);expect(source).toEqual(before);const e=copy.designs.back!.elements.find(e=>e.id===copy.id)!;
 expect(e.width).toBe(24);expect(e.height).toBe(24);expect(e.shelfAllowance).toBe(1.5);expect(e.shelfDepth).toBe(22);expect(elementsOverlap(e,source.back!.elements[0])).toBe(false);
});
it('does not duplicate locked elements, overfill a wall, or silently resize a copy to squeeze it in',()=>{
 const source=design();source.back!.elements[0].locked=true;expect(duplicateElement(source,wall,'shelf')).toBeNull();source.back!.elements[0].locked=false;source.back!.elements[0].width=96;source.back!.elements[0].height=93;expect(duplicateElement(source,wall,'shelf')).toBeNull();
 const crowded=design();crowded.back!.elements=Array.from({length:100},(_,i)=>({...crowded.back!.elements[0],id:String(i)}));expect(duplicateElement(crowded,wall,'0')).toBeNull();
});

it('copies long labels without introducing an isolated surrogate at the suffix boundary',()=>{
 const source=design();source.back!.elements[0].label='a'.repeat(74)+'👗';const copy=duplicateElement(source,wall,'shelf')!,label=copy.designs.back!.elements.find(e=>e.id===copy.id)!.label;expect(label).toBe('a'.repeat(74)+' copy');expect(label.length).toBeLessThanOrEqual(80);
});
