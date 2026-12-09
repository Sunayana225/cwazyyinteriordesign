import {expect,it} from 'vitest';
import {wrapDrawingText} from '@/renderer/drawingText';
it('keeps ordinary words intact within the drawing column',()=>{expect(wrapDrawingText('A / Accessories and shoes')).toEqual(['A / Accessories','and shoes']);expect(wrapDrawingText('  Main   dressing wall  ')).toEqual(['Main dressing wall']);});
it('wraps long Unicode labels without splitting supplementary characters or losing text',()=>{const text='👜'.repeat(39),lines=wrapDrawingText(text);expect(lines.map(line=>Array.from(line).length)).toEqual([18,18,3]);expect(lines.join('')).toBe(text);});
it('handles empty labels and invalid widths without unbounded loops',()=>{expect(wrapDrawingText('')).toEqual(['']);expect(wrapDrawingText('abc',0)).toEqual(['a','b','c']);expect(wrapDrawingText('abc',NaN)).toEqual(['abc']);});
