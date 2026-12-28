import type {
  CardDimensions,
  CardSide,
  CutGuideSegment,
  DuplexMode,
  LayoutCard,
  LayoutPage,
  PaperOrientation,
  PrintSettings,
  SheetLayout,
} from '@/types/pvc';

export const A4 = {
  widthMm: 210,
  heightMm: 297,
} as const;

export const MAX_COPIES = 1000;

export function pageWidthMm(orientation: PaperOrientation): number {
  return orientation === 'portrait' ? A4.widthMm : A4.heightMm;
}

export function pageHeightMm(orientation: PaperOrientation): number {
  return orientation === 'portrait' ? A4.heightMm : A4.widthMm;
}

function isValidCard(card: CardDimensions): boolean {
  return (
    Number.isFinite(card.widthMm) &&
    Number.isFinite(card.heightMm) &&
    card.widthMm > 0 &&
    card.heightMm > 0
  );
}

function areSettingsValid(settings: PrintSettings): boolean {
  return (
    Number.isFinite(settings.marginMm) &&
    settings.marginMm >= 0 &&
    Number.isFinite(settings.gapXMm) &&
    settings.gapXMm >= 0 &&
    Number.isFinite(settings.gapYMm) &&
    settings.gapYMm >= 0 &&
    Number.isInteger(settings.copies) &&
    settings.copies > 0 &&
    settings.copies <= MAX_COPIES
  );
}

/**
 * Compute a non-overlapping grid layout of cards on A4 sheets. Card
 * dimensions are respected exactly — the layout never shrinks cards to
 * force a fit. Invalid inputs or cards that cannot fit produce
 * `fits: false`, warnings, and no coordinates at all (no NaN/Infinity,
 * nothing outside the page).
 */
export function computeSheetLayout(
  card: CardDimensions,
  settings: PrintSettings,
  options?: { duplexMode?: DuplexMode },
): SheetLayout {
  const pageW = pageWidthMm(settings.orientation);
  const pageH = pageHeightMm(settings.orientation);

  const empty: SheetLayout = {
    pages: [],
    cardsPerSheet: 0,
    gridColumns: 0,
    gridRows: 0,
    fits: false,
    warnings: [],
    orientation: settings.orientation,
  };

  if (Number.isInteger(settings.copies) && settings.copies > MAX_COPIES) {
    return {
      ...empty,
      warnings: [`Maximum supported copy count is ${MAX_COPIES} per layout preview.`],
    };
  }

  if (!isValidCard(card) || !areSettingsValid(settings) || pageW <= 0 || pageH <= 0) {
    return { ...empty, warnings: ['Invalid card size, margins, gaps or copies. Check the dimension settings.'] };
  }

  const usableW = pageW - settings.marginMm * 2;
  const usableH = pageH - settings.marginMm * 2;
  if (usableW <= 0 || usableH <= 0) {
    return { ...empty, warnings: ['Margins exceed the page size. Reduce the page margins.'] };
  }

  const warnings: string[] = [];
  const columns = Math.floor((usableW + settings.gapXMm) / (card.widthMm + settings.gapXMm));
  const rows = Math.floor((usableH + settings.gapYMm) / (card.heightMm + settings.gapYMm));
  const cardsPerSheet = Math.max(0, columns) * Math.max(0, rows);

  if (columns <= 0 || rows <= 0 || cardsPerSheet <= 0) {
    return {
      ...empty,
      warnings: [
        `A ${card.widthMm} × ${card.heightMm} mm card does not fit on this page with the current margins. ` +
          'Reduce the margins or card size — cards are never shrunk to force a fit.',
      ],
    };
  }

  const fits = true;

  if (settings.arrangement === 'front-back' && (settings.gapXMm <= 0 || settings.gapYMm <= 0)) {
    warnings.push('A gap of 0 mm leaves no cut space between cards on the separate front and back sheets. A small gap (3–5 mm) is recommended.');
  }
  if (settings.marginMm === 0) {
    warnings.push('A 0 mm page margin leaves no room for printer hardware margins; some printers may clip the edges.');
  }
  if (settings.arrangement === 'front-back') {
    const duplexMode = options?.duplexMode ?? 'single-sided';
    if (duplexMode === 'single-sided') {
      warnings.push('Front and back are placed on separate sheets with identical coordinates; long-edge vs short-edge duplex alignment depends on your printer, so verify with a test page.');
    } else {
      const edgeLabel = duplexMode === 'flip-long-edge' ? 'long-edge' : 'short-edge';
      warnings.push(`Duplex mode is set to ${edgeLabel} flip. Logical card positions remain identical and artwork is never mirrored — your printer driver controls physical flipping. Test with a plain sheet first.`);
    }
  }

  const gridColumns = columns;
  const gridRows = rows;

  const totalGridW = gridColumns * card.widthMm + (gridColumns - 1) * settings.gapXMm;
  const totalGridH = gridRows * card.heightMm + (gridRows - 1) * settings.gapYMm;

  const startXMm =
    settings.alignH === 'left'
      ? settings.marginMm
      : settings.alignH === 'right'
        ? pageW - settings.marginMm - totalGridW
        : (pageW - totalGridW) / 2;

  const startYMm =
    settings.alignV === 'top'
      ? settings.marginMm
      : settings.alignV === 'bottom'
        ? pageH - settings.marginMm - totalGridH
        : (pageH - totalGridH) / 2;

  const buildPages = (side: CardSide, copies: number): LayoutPage[] => {
    const pages: LayoutPage[] = [];
    const pageCount = Math.ceil(copies / cardsPerSheet);
    for (let p = 0; p < pageCount; p += 1) {
      const cards: LayoutCard[] = [];
      const start = p * cardsPerSheet;
      const count = Math.min(cardsPerSheet, copies - start);
      for (let i = 0; i < count; i += 1) {
        const col = i % gridColumns;
        const row = Math.floor(i / gridColumns);
        cards.push({
          xMm: startXMm + col * (card.widthMm + settings.gapXMm),
          yMm: startYMm + row * (card.heightMm + settings.gapYMm),
          widthMm: card.widthMm,
          heightMm: card.heightMm,
          side,
        });
      }
      pages.push({ side, cards });
    }
    return pages;
  };

  let pages: LayoutPage[];
  if (settings.arrangement === 'front-only') {
    pages = buildPages('front', settings.copies);
  } else if (settings.arrangement === 'back-only') {
    pages = buildPages('back', settings.copies);
  } else {
    pages = [
      ...buildPages('front', settings.copies),
      ...buildPages('back', settings.copies),
    ];
  }

  return { pages, cardsPerSheet, gridColumns, gridRows, fits, warnings, orientation: settings.orientation };
}

/**
 * Compare A4 portrait and landscape orientations and return the one that fits
 * the most cards per sheet (tie-breaking by fewer pages, then preferred
 * orientation). Never alters card dimensions.
 */
export function chooseOptimalOrientation(
  card: CardDimensions,
  settings: PrintSettings,
  options?: { duplexMode?: DuplexMode },
): { orientation: PaperOrientation; layout: SheetLayout } {
  const portrait = computeSheetLayout(card, { ...settings, orientation: 'portrait' }, options);
  const landscape = computeSheetLayout(card, { ...settings, orientation: 'landscape' }, options);

  if (!portrait.fits && !landscape.fits) {
    return {
      orientation: settings.orientation,
      layout: settings.orientation === 'portrait' ? portrait : landscape,
    };
  }
  if (portrait.fits && !landscape.fits) {
    return { orientation: 'portrait', layout: portrait };
  }
  if (landscape.fits && !portrait.fits) {
    return { orientation: 'landscape', layout: landscape };
  }

  if (landscape.cardsPerSheet > portrait.cardsPerSheet) {
    return { orientation: 'landscape', layout: landscape };
  }
  if (portrait.cardsPerSheet > landscape.cardsPerSheet) {
    return { orientation: 'portrait', layout: portrait };
  }

  if (landscape.pages.length < portrait.pages.length) {
    return { orientation: 'landscape', layout: landscape };
  }
  if (portrait.pages.length < landscape.pages.length) {
    return { orientation: 'portrait', layout: portrait };
  }

  return {
    orientation: settings.orientation,
    layout: settings.orientation === 'portrait' ? portrait : landscape,
  };
}

/**
 * Advisory check showing whether rotating the card 90° would increase sheet
 * capacity at the current paper orientation. Does not modify the card.
 */
export function suggestCardOrientationFit(
  card: CardDimensions,
  settings: PrintSettings,
): { betterWhenRotated: boolean; currentPerSheet: number; rotatedPerSheet: number } {
  const current = computeSheetLayout(card, settings);
  const rotated = computeSheetLayout(
    { widthMm: card.heightMm, heightMm: card.widthMm },
    settings,
  );
  return {
    betterWhenRotated: rotated.fits && rotated.cardsPerSheet > current.cardsPerSheet,
    currentPerSheet: current.cardsPerSheet,
    rotatedPerSheet: rotated.cardsPerSheet,
  };
}

/**
 * Generate corner trim cut-guide segments strictly outside each card's
 * interior area so lines never cross card artwork. Segments are clamped to the
 * physical page boundaries and zero-length segments at page edges are omitted.
 */
export function computeCutGuides(
  page: LayoutPage,
  orientation: PaperOrientation,
  tickLengthMm = 2.5,
  offsetMm = 0.5,
): CutGuideSegment[] {
  const pageW = pageWidthMm(orientation);
  const pageH = pageHeightMm(orientation);
  const safeTick = Number.isFinite(tickLengthMm) && tickLengthMm > 0 ? tickLengthMm : 0;
  const safeOffset = Number.isFinite(offsetMm) && offsetMm >= 0 ? offsetMm : 0;
  if (safeTick === 0) return [];

  const segments: CutGuideSegment[] = [];
  const pushIfVisible = (x1: number, y1: number, x2: number, y2: number) => {
    const cx1 = Math.max(0, Math.min(pageW, x1));
    const cy1 = Math.max(0, Math.min(pageH, y1));
    const cx2 = Math.max(0, Math.min(pageW, x2));
    const cy2 = Math.max(0, Math.min(pageH, y2));
    if (Math.abs(cx2 - cx1) > 1e-6 || Math.abs(cy2 - cy1) > 1e-6) {
      segments.push({ x1Mm: cx1, y1Mm: cy1, x2Mm: cx2, y2Mm: cy2 });
    }
  };

  for (const c of page.cards) {
    const left = c.xMm;
    const right = c.xMm + c.widthMm;
    const top = c.yMm;
    const bottom = c.yMm + c.heightMm;

    // Top-left corner (horizontal left + vertical up)
    pushIfVisible(left - safeOffset - safeTick, top, left - safeOffset, top);
    pushIfVisible(left, top - safeOffset - safeTick, left, top - safeOffset);

    // Top-right corner
    pushIfVisible(right + safeOffset, top, right + safeOffset + safeTick, top);
    pushIfVisible(right, top - safeOffset - safeTick, right, top - safeOffset);

    // Bottom-left corner
    pushIfVisible(left - safeOffset - safeTick, bottom, left - safeOffset, bottom);
    pushIfVisible(left, bottom + safeOffset, left, bottom + safeOffset + safeTick);

    // Bottom-right corner
    pushIfVisible(right + safeOffset, bottom, right + safeOffset + safeTick, bottom);
    pushIfVisible(right, bottom + safeOffset, right, bottom + safeOffset + safeTick);
  }

  return segments;
}
