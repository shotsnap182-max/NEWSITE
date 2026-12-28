import { describe, expect, it } from 'vitest';
import { A4, computeSheetLayout, pageHeightMm, pageWidthMm } from '@/utils/pvc/printLayoutEngine';
import type { CardDimensions, PrintSettings } from '@/types/pvc';

const CR80: CardDimensions = { widthMm: 85.6, heightMm: 54 };

function settings(overrides: Partial<PrintSettings> = {}): PrintSettings {
  return {
    orientation: 'portrait',
    arrangement: 'front-only',
    copies: 1,
    marginMm: 10,
    gapXMm: 3,
    gapYMm: 3,
    alignH: 'center',
    alignV: 'middle',
    ...overrides,
  };
}

describe('page dimensions', () => {
  it('A4 portrait is 210 × 297 mm, landscape is 297 × 210 mm', () => {
    expect(pageWidthMm('portrait')).toBe(210);
    expect(pageHeightMm('portrait')).toBe(297);
    expect(pageWidthMm('landscape')).toBe(297);
    expect(pageHeightMm('landscape')).toBe(210);
    expect(A4.widthMm).toBe(210);
    expect(A4.heightMm).toBe(297);
  });
});

describe('computeSheetLayout — portrait', () => {
  it('fits 2 CR80 cards per portrait sheet with margins and gaps', () => {
    const layout = computeSheetLayout(CR80, settings());
    expect(layout.fits).toBe(true);
    expect(layout.gridColumns).toBe(2);
    expect(layout.gridRows).toBe(5);
    expect(layout.cardsPerSheet).toBe(10);
    expect(layout.orientation).toBe('portrait');
  });

  it('centres the grid on the page', () => {
    const layout = computeSheetLayout(CR80, settings({ copies: 2 }));
    const page = layout.pages[0];
    const gridWidth = 2 * CR80.widthMm + 3;
    const left = page.cards[0].xMm;
    const right = page.cards[1].xMm + CR80.widthMm;
    expect(left).toBeCloseTo((210 - gridWidth) / 2, 6);
    expect(right).toBeCloseTo((210 + gridWidth) / 2, 6);
  });

  it('left-aligns when requested', () => {
    const layout = computeSheetLayout(CR80, settings({ alignH: 'left' }));
    expect(layout.pages[0].cards[0].xMm).toBe(10);
  });
});

describe('computeSheetLayout — landscape', () => {
  it('uses the wider page for landscape', () => {
    const layout = computeSheetLayout(CR80, settings({ orientation: 'landscape' }));
    expect(layout.orientation).toBe('landscape');
    // 297 mm usable width minus 20 mm margins => 277 mm
    expect(layout.gridColumns).toBe(Math.floor((277 + 3) / (85.6 + 3)));
    expect(layout.cardsPerSheet).toBeGreaterThan(10);
  });

  it('landscape fits more columns than portrait', () => {
    const portrait = computeSheetLayout(CR80, settings());
    const landscape = computeSheetLayout(CR80, settings({ orientation: 'landscape' }));
    expect(landscape.gridColumns).toBeGreaterThan(portrait.gridColumns);
  });
});

describe('multi-page layout', () => {
  it('splits copies across pages', () => {
    const layout = computeSheetLayout(CR80, settings({ copies: 25 }));
    expect(layout.pages).toHaveLength(3); // 10 + 10 + 5
    expect(layout.pages[0].cards).toHaveLength(10);
    expect(layout.pages[1].cards).toHaveLength(10);
    expect(layout.pages[2].cards).toHaveLength(5);
  });

  it('front/back arrangement doubles the pages and separates sides', () => {
    const layout = computeSheetLayout(CR80, settings({ copies: 12, arrangement: 'front-back' }));
    const frontPages = layout.pages.filter((p) => p.side === 'front');
    const backPages = layout.pages.filter((p) => p.side === 'back');
    expect(frontPages).toHaveLength(2);
    expect(backPages).toHaveLength(2);
    expect(layout.pages).toHaveLength(4);
    expect(frontPages.every((p) => p.cards.every((c) => c.side === 'front'))).toBe(true);
    expect(backPages.every((p) => p.cards.every((c) => c.side === 'back'))).toBe(true);
  });

  it('front-only layout produces no back pages', () => {
    const layout = computeSheetLayout(CR80, settings({ copies: 5, arrangement: 'front-only' }));
    expect(layout.pages.every((p) => p.side === 'front')).toBe(true);
  });
});

describe('card geometry invariants', () => {
  it('cards never overlap and stay inside the page', () => {
    const layout = computeSheetLayout(CR80, settings({ copies: 30 }));
    for (const page of layout.pages) {
      for (const card of page.cards) {
        expect(card.xMm).toBeGreaterThanOrEqual(10 - 1e-9);
        expect(card.yMm).toBeGreaterThanOrEqual(10 - 1e-9);
        expect(card.xMm + card.widthMm).toBeLessThanOrEqual(210 + 1e-9);
        expect(card.yMm + card.heightMm).toBeLessThanOrEqual(297 + 1e-9);
        expect(Number.isFinite(card.xMm)).toBe(true);
        expect(Number.isFinite(card.yMm)).toBe(true);
      }
      for (let i = 0; i < page.cards.length; i += 1) {
        for (let j = i + 1; j < page.cards.length; j += 1) {
          const a = page.cards[i];
          const b = page.cards[j];
          const overlapX = a.xMm < b.xMm + b.widthMm && b.xMm < a.xMm + a.widthMm;
          const overlapY = a.yMm < b.yMm + b.heightMm && b.yMm < a.yMm + a.heightMm;
          expect(overlapX && overlapY).toBe(false);
        }
      }
    }
  });
});

describe('invalid inputs and impossible fits', () => {
  it('rejects non-positive card dimensions', () => {
    for (const bad of [{ widthMm: 0, heightMm: 54 }, { widthMm: 85.6, heightMm: -1 }, { widthMm: Number.NaN, heightMm: 54 }]) {
      const layout = computeSheetLayout(bad, settings());
      expect(layout.fits).toBe(false);
      expect(layout.pages).toHaveLength(0);
      expect(layout.warnings.length).toBeGreaterThan(0);
    }
  });

  it('rejects negative margins or gaps', () => {
    for (const bad of [settings({ marginMm: -5 }), settings({ gapXMm: -2 }), settings({ gapYMm: -2 })]) {
      const layout = computeSheetLayout(CR80, bad);
      expect(layout.fits).toBe(false);
      expect(layout.pages).toHaveLength(0);
    }
  });

  it('rejects zero or non-integer copies', () => {
    for (const bad of [settings({ copies: 0 }), settings({ copies: 2.5 }), settings({ copies: -3 })]) {
      const layout = computeSheetLayout(CR80, bad);
      expect(layout.fits).toBe(false);
      expect(layout.pages).toHaveLength(0);
    }
  });

  it('reports an impossible fit without shrinking the card or emitting coordinates', () => {
    const huge: CardDimensions = { widthMm: 300, heightMm: 400 };
    const layout = computeSheetLayout(huge, settings());
    expect(layout.fits).toBe(false);
    expect(layout.pages).toHaveLength(0);
    expect(layout.cardsPerSheet).toBe(0);
    expect(layout.warnings.join(' ')).toMatch(/never shrunk/i);
  });

  it('margins larger than the page are rejected', () => {
    const layout = computeSheetLayout(CR80, settings({ marginMm: 200 }));
    expect(layout.fits).toBe(false);
    expect(layout.pages).toHaveLength(0);
  });
});
