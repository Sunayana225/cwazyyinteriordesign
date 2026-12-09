import {it,expect} from 'vitest';
import {truncateElementLabel} from '@/lib/elementLabel';
it('bounds text by schema units while retaining complete supplementary characters',()=>{expect(truncateElementLabel('a'.repeat(79)+'👗')).toBe('a'.repeat(79));expect(truncateElementLabel('a'.repeat(78)+'👗')).toBe('a'.repeat(78)+'👗');expect(truncateElementLabel('👗'.repeat(41))).toBe('👗'.repeat(40));});
it('preserves ordinary and non-Latin text and recovers isolated surrogate code units',()=>{expect(truncateElementLabel('冬の服 · Silk')).toBe('冬の服 · Silk');expect(truncateElementLabel('Silk\ud800 collection\udfff')).toBe('Silk collection');expect(truncateElementLabel('')).toBe('');});
it('supports bounded copy prefixes without exceeding the original label budget',()=>{expect(truncateElementLabel('a'.repeat(74)+'👗',75)+' copy').toBe('a'.repeat(74)+' copy');expect(truncateElementLabel('Silk',0)).toBe('');expect(truncateElementLabel('a'.repeat(90),NaN)).toHaveLength(80);});
