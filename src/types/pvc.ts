export type LengthUnit = 'mm' | 'cm' | 'in';
export type FitMode = 'contain' | 'cover' | 'manual';
export type CardSide = 'front' | 'back';
export type PaperOrientation = 'portrait' | 'landscape';
export type Arrangement = 'front-only' | 'back-only' | 'front-back';
export type DuplexMode = 'single-sided' | 'flip-long-edge' | 'flip-short-edge';
export type AlignH = 'left' | 'center' | 'right';
export type AlignV = 'top' | 'middle' | 'bottom';

export interface CutGuideSegment {
  x1Mm: number;
  y1Mm: number;
  x2Mm: number;
  y2Mm: number;
}

/** Canonical physical dimensions in millimetres. */
export interface CardDimensions {
  widthMm: number;
  heightMm: number;
}

export interface CardPreset {
  id: string;
  name: string;
  description: string;
  /** Canonical millimetre dimensions. Configurable — an administrator can update presets in a future phase. */
  dimensions: CardDimensions;
  dimensionsNote: string;
  custom?: boolean;
}

export interface Transform {
  rotation: 0 | 90 | 180 | 270;
  flipH: boolean;
  flipV: boolean;
}

/** brightness/contrast are percentages (100 = neutral); sharpness is an amount 0–100. */
export interface Adjustments {
  brightness: number;
  contrast: number;
  sharpness: number;
}

/** Normalised (0–1) rectangle relative to the oriented image. */
export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SideEditState {
  transform: Transform;
  adjustments: Adjustments;
  crop: CropRect | null;
  zoom: number;
}

export interface SideImageInfo {
  source: HTMLImageElement;
  objectUrl: string;
  fileName: string;
  fileSize: number;
  sourceWidth: number;
  sourceHeight: number;
}

export type SideMap<T> = Record<CardSide, T>;

export interface DimensionSettings {
  presetId: string;
  widthMm: number;
  heightMm: number;
  unit: LengthUnit;
  lockRatio: boolean;
}

export interface PrintSettings {
  orientation: PaperOrientation;
  arrangement: Arrangement;
  copies: number;
  marginMm: number;
  gapXMm: number;
  gapYMm: number;
  alignH: AlignH;
  alignV: AlignV;
}

export interface LayoutCard {
  xMm: number;
  yMm: number;
  widthMm: number;
  heightMm: number;
  side: CardSide;
}

export interface LayoutPage {
  side: CardSide;
  cards: LayoutCard[];
}

export interface SheetLayout {
  pages: LayoutPage[];
  cardsPerSheet: number;
  gridColumns: number;
  gridRows: number;
  fits: boolean;
  warnings: string[];
  orientation: PaperOrientation;
}

export interface ResolutionAssessment {
  sourceWidthPx: number;
  sourceHeightPx: number;
  requiredWidthPx: number;
  requiredHeightPx: number;
  effectiveDpi: number;
  sufficient: boolean;
  message: string | null;
}

export type ExportDpi = 150 | 300 | 600;
