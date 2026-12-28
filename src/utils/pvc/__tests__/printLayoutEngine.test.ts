import { describe, expect, it } from 'vitest';
import {
  A4,
  MAX_COPIES,
  chooseOptimalOrientation,
  computeCutGuides,
  computeSheetLayout,
  pageHeightMm,
  pageWidthMm,
  suggestCardOrientationFit,
} from '@/utils/pvc/printLayoutEngine';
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
  it('fits 2 × 4 = 8 CR80 cards per portrait sheet with margins and gaps', () => {
    const layout = computeSheetLayout(CR80, settings());
    expect(layout.fits).toBe(true);
    expect(layout.gridColumns).toBe(2);
    expect(layout.gridRows).toBe(4);
    expect(layout.cardsPerSheet).toBe(8);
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
  it('uses the wider page for landscape (3 × 3 = 9 cards per sheet)', () => {
    const layout = computeSheetLayout(CR80, settings({ orientation: 'landscape' }));
    expect(layout.orientation).toBe('landscape');
    expect(layout.gridColumns).toBe(3);
    expect(layout.gridRows).toBe(3);
    expect(layout.cardsPerSheet).toBe(9);
  });

  it('landscape fits more columns than portrait', () => {
    const portrait = computeSheetLayout(CR80, settings());
    const landscape = computeSheetLayout(CR80, settings({ orientation: 'landscape' }));
    expect(landscape.gridColumns).toBeGreaterThan(portrait.gridColumns);
  });
});

describe('multi-page layout & arrangements', () => {
  it('handles single-copy layout accurately', () => {
    const layout = computeSheetLayout(CR80, settings({ copies: 1 }));
    expect(layout.pages).toHaveLength(1);
    expect(layout.pages[0].cards).toHaveLength(1);
    expect(layout.pages[0].side).toBe('front');
  });

  it('splits 25 copies across 4 portrait pages (8 + 8 + 8 + 1)', () => {
    const layout = computeSheetLayout(CR80, settings({ copies: 25, orientation: 'portrait' }));
    expect(layout.pages).toHaveLength(4);
    expect(layout.pages.map((p) => p.cards.length)).toEqual([8, 8, 8, 1]);
  });

  it('splits 25 copies across 3 landscape pages (9 + 9 + 7)', () => {
    const layout = computeSheetLayout(CR80, settings({ copies: 25, orientation: 'landscape' }));
    expect(layout.pages).toHaveLength(3);
    expect(layout.pages.map((p) => p.cards.length)).toEqual([9, 9, 7]);
  });

  it('handles large valid copy counts cleanly (500 copies)', () => {
    const layout = computeSheetLayout(CR80, settings({ copies: 500, orientation: 'portrait' }));
    expect(layout.fits).toBe(true);
    expect(layout.pages).toHaveLength(Math.ceil(500 / 8));
    const totalCards = layout.pages.reduce((sum, p) => sum + p.cards.length, 0);
    expect(totalCards).toBe(500);
  });

  it('rejects copy counts above MAX_COPIES safely', () => {
    const layout = computeSheetLayout(CR80, settings({ copies: MAX_COPIES + 1 }));
    expect(layout.fits).toBe(false);
    expect(layout.pages).toHaveLength(0);
    expect(layout.warnings.join(' ')).toMatch(new RegExp(String(MAX_COPIES)));
  });

  it('front/back arrangement doubles the pages and preserves matching positions', () => {
    const layout = computeSheetLayout(CR80, settings({ copies: 12, arrangement: 'front-back' }));
    const frontPages = layout.pages.filter((p) => p.side === 'front');
    const backPages = layout.pages.filter((p) => p.side === 'back');
    expect(frontPages).toHaveLength(2);
    expect(backPages).toHaveLength(2);
    expect(layout.pages).toHaveLength(4);
    expect(frontPages.every((p) => p.cards.every((c) => c.side === 'front'))).toBe(true);
    expect(backPages.every((p) => p.cards.every((c) => c.side === 'back'))).toBe(true);
    expect(backPages[0].cards[0].xMm).toBeCloseTo(frontPages[0].cards[0].xMm, 6);
    expect(backPages[0].cards[0].yMm).toBeCloseTo(frontPages[0].cards[0].yMm, 6);
  });

  it('back-only arrangement produces only back pages with no front pages', () => {
    const layout = computeSheetLayout(CR80, settings({ copies: 5, arrangement: 'back-only' }));
    expect(layout.pages).toHaveLength(1);
    expect(layout.pages[0].side).toBe('back');
    expect(layout.pages[0].cards.every((c) => c.side === 'back')).toBe(true);
  });

  it('front/back zero-gap warning describes separate sheets rather than columns', () => {
    const layout = computeSheetLayout(CR80, settings({ copies: 2, arrangement: 'front-back', gapXMm: 0 }));
    const joined = layout.warnings.join(' ');
    expect(joined).toMatch(/separate front and back sheets/i);
    expect(joined).not.toMatch(/columns/i);
  });

  it('duplex configuration notes long-edge and short-edge flip without mirroring positions', () => {
    const longEdge = computeSheetLayout(
      CR80,
      settings({ copies: 2, arrangement: 'front-back' }),
      { duplexMode: 'flip-long-edge' },
    );
    const shortEdge = computeSheetLayout(
      CR80,
      settings({ copies: 2, arrangement: 'front-back' }),
      { duplexMode: 'flip-short-edge' },
    );
    expect(longEdge.warnings.join(' ')).toMatch(/long-edge flip/i);
    expect(shortEdge.warnings.join(' ')).toMatch(/short-edge flip/i);
    expect(longEdge.pages[1].cards[0].xMm).toBeCloseTo(longEdge.pages[0].cards[0].xMm, 6);
    expect(shortEdge.pages[1].cards[0].yMm).toBeCloseTo(shortEdge.pages[0].cards[0].yMm, 6);
  });

  it('front-only layout produces no back pages', () => {
    const layout = computeSheetLayout(CR80, settings({ copies: 5, arrangement: 'front-only' }));
    expect(layout.pages.every((p) => p.side === 'front')).toBe(true);
  });
});

describe('orientation optimization & card rotation advisory', () => {
  it('chooses landscape for CR80 when auto orientation is enabled (9 vs 8)', () => {
    const result = chooseOptimalOrientation(CR80, settings({ orientation: 'portrait', copies: 25 }));
    expect(result.orientation).toBe('landscape');
    expect(result.layout.cardsPerSheet).toBe(9);
    expect(result.layout.pages).toHaveLength(3);
  });

  it('reports when rotating the card 90° yields higher capacity without mutating card size', () => {
    const card: CardDimensions = { widthMm: 85.6, heightMm: 54 };
    const advice = suggestCardOrientationFit(card, settings({ orientation: 'portrait' }));
    // On portrait A4: 85.6×54 gives 2×4 = 8; rotated 54×85.6 gives 3×3 = 9!
    expect(advice.currentPerSheet).toBe(8);
    expect(advice.rotatedPerSheet).toBe(9);
    expect(advice.betterWhenRotated).toBe(true);
  });

  it('respects impossible fit when neither orientation fits', () => {
    const giant: CardDimensions = { widthMm: 350, heightMm: 350 };
    const result = chooseOptimalOrientation(giant, settings({ orientation: 'portrait' }));
    expect(result.layout.fits).toBe(false);
    expect(result.orientation).toBe('portrait');
  });
});

describe('cut guides', () => {
  it('places trim marks strictly outside card interiors and within A4 page boundaries', () => {
    const layout = computeSheetLayout(CR80, settings({ copies: 4, orientation: 'portrait' }));
    const page = layout.pages[0];
    const segments = computeCutGuides(page, 'portrait', 2.5, 0.5);
    expect(segments.length).toBeGreaterThan(0);

    for (const seg of segments) {
      expect(seg.x1Mm).toBeGreaterThanOrEqual(0);
      expect(seg.y1Mm).toBeGreaterThanOrEqual(0);
      expect(seg.x2Mm).toBeLessThanOrEqual(210);
      expect(seg.y2Mm).toBeLessThanOrEqual(297);
    }

    // No segment midpoint may lie strictly inside any card box.
    for (const seg of segments) {
      const mx = (seg.x1Mm + seg.x2Mm) / 2;
      const my = (seg.y1Mm + seg.y2Mm) / 2;
      for (const c of page.cards) {
        const insideX = mx > c.xMm + 1e-6 && mx < c.xMm + c.widthMm - 1e-6;
        const insideY = my > c.yMm + 1e-6 && my < c.yMm + c.heightMm - 1e-6;
        expect(insideX && insideY).toBe(false);
      }
    }
  });

  it('omits zero-length cut guides when a card sits flush against page edge', () => {
    const layout = computeSheetLayout(CR80, settings({ copies: 1, marginMm: 0, alignH: 'left', alignV: 'top' }));
    const segments = computeCutGuides(layout.pages[0], 'portrait', 2.5, 0.5);
    // Top-left ticks are clipped out; bottom-right ticks remain visible (2 per corner = 4 minus clipped).
    expect(segments.length).toBe(4);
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

  it('landscape cards stay inside the 297 × 210 mm page and do not overlap', () => {
    const layout = computeSheetLayout(CR80, settings({ orientation: 'landscape', copies: 18 }));
    for (const page of layout.pages) {
      for (const card of page.cards) {
        expect(card.xMm).toBeGreaterThanOrEqual(10 - 1e-9);
        expect(card.yMm).toBeGreaterThanOrEqual(10 - 1e-9);
        expect(card.xMm + card.widthMm).toBeLessThanOrEqual(297 + 1e-9);
        expect(card.yMm + card.heightMm).toBeLessThanOrEqual(210 + 1e-9);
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
