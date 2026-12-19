import { test, expect } from 'bun:test';
import { PDFDocument } from 'pdf-lib';
import { brochureSchema, DEFAULT_BROCHURE, OUTSIDE, INSIDE, WIDTHS, validateMedia } from '../src/lib/brochure';
import { renderBrochure } from '../src/lib/brochure-render';

function withoutPhotos() {
 const b=structuredClone(DEFAULT_BROCHURE);
 b.design.logo='';
 b.panels.forEach(p=>{p.image='';});
 return b;
}
test('brochure requires exactly six panels in roll-fold order',()=>{
 expect(brochureSchema.safeParse({...DEFAULT_BROCHURE,panels:DEFAULT_BROCHURE.panels.slice(1)}).success).toBe(false);
 expect(OUTSIDE).toEqual([1,2,0]);
 expect(INSIDE).toEqual([3,4,5]);
 expect(WIDTHS[0]![0]).toBeLessThan(WIDTHS[0]![1]!);
 expect(WIDTHS[1]![2]).toBeLessThan(WIDTHS[1]![0]!);
});
test('French copy including œ exports to exactly two A4 landscape pages',async()=>{
 const result=await renderBrochure(withoutPhotos(),{});
 expect(result.warnings).toEqual([]);
 expect(result.svgs[1]).toContain('Mettre en œuvre et intégrer');
 const pdf=await PDFDocument.load(result.pdf);
 expect(pdf.getPageCount()).toBe(2);
 for(const page of pdf.getPages()){
  expect(page.getWidth()).toBeCloseTo(841.89,2);
  expect(page.getHeight()).toBeCloseTo(595.276,2);
 }
});
test('3 mm bleed retains A4 trim',async()=>{
 const result=await renderBrochure(withoutPhotos(),{},false,true);
 const page=(await PDFDocument.load(result.pdf)).getPage(0);
 expect(page.getWidth()).toBeCloseTo(858.898,2);
 expect(page.getTrimBox().width).toBeCloseTo(841.89,2);
});
test('overflow and unsupported characters are flagged before publication',async()=>{
 const b=withoutPhotos(); b.panels[0]!.title='Titre très long '.repeat(30)+'🚀';
 const result=await renderBrochure(b,{});
 expect(result.warnings.some(w=>w.includes('texte trop long'))).toBe(true);
 expect(result.warnings.some(w=>w.includes('caractères'))).toBe(true);
});
test('media references cannot point to arbitrary external resources',()=>{
 const b=withoutPhotos();b.panels[0]!.image='https://example.test/private';
 expect(validateMedia(b)).toBe(false);
 b.panels[0]!.image='uploads/12345678-abcd-1234-abcd-123456789abc.png';
 expect(validateMedia(b)).toBe(true);
});