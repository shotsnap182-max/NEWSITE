import type {
  CardDimensions,
  CardSide,
  LayoutCard,
  LayoutPage,
  PrintSettings,
  SheetLayout,
} from '@/types/pvc';

export const A4 = {
  widthMm: 210,
  heightMm: 297,
} as const;

export function pageWidthMm(orientation: 'portrait' | 'landscape'): number {
  return orientation === 'portrait' ? A4.widthMm : A4.heightMm;
}

export function pageHeightMm(orientation: 'portrait' | 'landscape'): number {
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
    settings.copies > 0
  );
}

/**
 * Compute a non-overlapping grid layout of cards on A4 sheets. Card
 * dimensions are respected exactly — the layout never shrinks cards to
 * force a fit. Invalid inputs or cards that cannot fit produce
 * `fits: false`, warnings, and no coordinates at all (no NaN/Infinity,
 * nothing outside the page).
 */
export function computeSheetLayout(card: CardDimensions, settings: PrintSettings): SheetLayout {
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

  if (settings.arrangement === 'front-back' && settings.gapXMm <= 0) {
    warnings.push('A horizontal gap of 0 mm makes front and back columns hard to cut apart. A small gap (3–5 mm) is recommended.');
  }
  if (settings.marginMm === 0) {
    warnings.push('A 0 mm page margin leaves no room for printer hardware margins; some printers may clip the edges.');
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

  const pages: LayoutPage[] =
    settings.arrangement === 'front-only'
      ? buildPages('front', settings.copies)
      : [...buildPages('front', settings.copies), ...buildPages('back', settings.copies)];

  return { pages, cardsPerSheet, gridColumns, gridRows, fits, warnings, orientation: settings.orientation };
}
