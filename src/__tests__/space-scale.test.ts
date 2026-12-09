import {expect,it} from 'vitest';
import {getFloorAreaSqFt,getVillaFlag} from '@/lib/spaceScale';
it('classifies the villa threshold on the unrounded floor area, not the rounded display value',()=>{
 expect(getFloorAreaSqFt(143.9,150.1)).toBe(150);
 expect(getVillaFlag(143.9,150.1)).toBe(false);
 expect(getVillaFlag(144,150)).toBe(true);
});
