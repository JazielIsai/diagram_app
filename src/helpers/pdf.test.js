import { describe, expect, it } from 'vitest';
import { fitToPage } from './storage';

describe('PDF: ajuste a hoja carta', () => {
    it('diagramas anchos van en horizontal; altos, en vertical', () => {
        expect(fitToPage(1200, 600).orientation).toBe('landscape');
        expect(fitToPage(500, 1100).orientation).toBe('portrait');
    });

    it('la imagen cabe dentro de los márgenes y queda centrada', () => {
        for (const [w, h] of [[3000, 900], [400, 2600], [800, 800], [5000, 5000]]) {
            const f = fitToPage(w, h);
            expect(f.x).toBeGreaterThanOrEqual(36 - 0.01);
            expect(f.y).toBeGreaterThanOrEqual(36 - 0.01);
            expect(f.x + f.w).toBeLessThanOrEqual(f.pageW - 36 + 0.01);
            expect(f.y + f.h).toBeLessThanOrEqual(f.pageH - 36 + 0.01);
            expect(f.x).toBeCloseTo(f.pageW - f.x - f.w, 5); // centrado horizontal
            expect(f.w / f.h).toBeCloseTo(w / h, 5); // sin deformar
        }
    });

    it('no agranda de más un diagrama pequeño', () => {
        const f = fitToPage(100, 50);
        expect(f.w).toBeLessThanOrEqual(150);
    });
});
