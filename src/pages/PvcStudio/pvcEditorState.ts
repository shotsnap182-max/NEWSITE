import type {
  Adjustments,
  CardDimensions,
  CropRect,
  DimensionSettings,
  FitMode,
  LengthUnit,
  ResolutionAssessment,
  SideEditState,
  Transform,
} from '@/types/pvc';
import { getPresetById, validateCardDimensions } from '@/utils/pvc/cardPresets';
import { FULL_CROP, computeFitCrop } from '@/utils/pvc/cropUtils';
import { MM_PER_INCH, aspectRatio, fromMm, roundTo, toMm } from '@/utils/pvc/dimensionUtils';
import { DEFAULT_ADJUSTMENTS } from '@/utils/pvc/imageProcessing';
import { assessResolution } from '@/utils/pvc/resolutionUtils';

export interface EditableSideState extends SideEditState {
  fitMode: FitMode;
}

export const DEFAULT_TRANSFORM: Transform = {
  rotation: 0,
  flipH: false,
  flipV: false,
};

export const DEFAULT_FIT_MODE: FitMode = 'contain';
export const DEFAULT_ZOOM = 1;
export const MIN_ZOOM = 1;
export const MAX_ZOOM = 4;
export const ZOOM_STEP = 0.25;
export const MIN_CROP_SIZE = 0.05;

export const ADJUSTMENT_BOUNDS = {
  brightness: { min: 50, max: 150, defaultValue: DEFAULT_ADJUSTMENTS.brightness },
  contrast: { min: 50, max: 150, defaultValue: DEFAULT_ADJUSTMENTS.contrast },
  sharpness: { min: 0, max: 100, defaultValue: DEFAULT_ADJUSTMENTS.sharpness },
} as const;

export function createDefaultSideState(): EditableSideState {
  return {
    transform: { ...DEFAULT_TRANSFORM },
    adjustments: { ...DEFAULT_ADJUSTMENTS },
    crop: null,
    zoom: DEFAULT_ZOOM,
    fitMode: DEFAULT_FIT_MODE,
  };
}

export function createDefaultDimensionSettings(presetId = 'aadhaar'): DimensionSettings {
  const preset = getPresetById(presetId);
  return {
    presetId: preset.id,
    widthMm: preset.dimensions.widthMm,
    heightMm: preset.dimensions.heightMm,
    unit: 'mm',
    lockRatio: true,
  };
}

export function rotateTransform(transform: Transform, delta: 90 | -90 | 180): Transform {
  const next = (((transform.rotation + delta) % 360) + 360) % 360;
  const rotation: Transform['rotation'] =
    next === 90 || next === 180 || next === 270 ? next : 0;
  return { ...transform, rotation };
}

export function toggleFlip(transform: Transform, axis: 'h' | 'v'): Transform {
  return axis === 'h'
    ? { ...transform, flipH: !transform.flipH }
    : { ...transform, flipV: !transform.flipV };
}

export function isDefaultTransform(transform: Transform): boolean {
  return transform.rotation === 0 && !transform.flipH && !transform.flipV;
}

export function clampAdjustment(value: number, key: keyof Adjustments): number {
  const bounds = ADJUSTMENT_BOUNDS[key];
  if (!Number.isFinite(value)) return bounds.defaultValue;
  return Math.round(Math.min(bounds.max, Math.max(bounds.min, value)));
}

export function isDefaultAdjustments(adjustments: Adjustments): boolean {
  return (
    adjustments.brightness === DEFAULT_ADJUSTMENTS.brightness &&
    adjustments.contrast === DEFAULT_ADJUSTMENTS.contrast &&
    adjustments.sharpness === DEFAULT_ADJUSTMENTS.sharpness
  );
}

export function clampZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return DEFAULT_ZOOM;
  return roundTo(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom)), 2);
}

/**
 * Clamp a normalised crop rectangle so it stays strictly inside [0, 1] and
 * preserves a minimum selectable width/height.
 */
export function clampCropRect(crop: CropRect, minSize = MIN_CROP_SIZE): CropRect {
  const safeMin = Math.min(1, Math.max(0.01, minSize));
  if (
    !Number.isFinite(crop.x) ||
    !Number.isFinite(crop.y) ||
    !Number.isFinite(crop.width) ||
    !Number.isFinite(crop.height)
  ) {
    return { ...FULL_CROP };
  }

  const width = Math.min(1, Math.max(safeMin, crop.width));
  const height = Math.min(1, Math.max(safeMin, crop.height));
  const x = Math.min(1 - width, Math.max(0, crop.x));
  const y = Math.min(1 - height, Math.max(0, crop.y));

  return {
    x: roundTo(x, 4),
    y: roundTo(y, 4),
    width: roundTo(width, 4),
    height: roundTo(height, 4),
  };
}

export type DragHandle = 'move' | 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

export function computeNextCrop(
  origin: CropRect,
  handle: DragHandle,
  dx: number,
  dy: number,
  minSize = MIN_CROP_SIZE,
): CropRect {
  if (handle === 'move') {
    return clampCropRect({ x: origin.x + dx, y: origin.y + dy, width: origin.width, height: origin.height }, minSize);
  }

  let left = origin.x;
  let right = origin.x + origin.width;
  let top = origin.y;
  let bottom = origin.y + origin.height;

  if (handle.includes('w')) left += dx;
  if (handle.includes('e')) right += dx;
  if (handle.includes('n')) top += dy;
  if (handle.includes('s')) bottom += dy;

  left = Math.max(0, Math.min(1 - minSize, left));
  top = Math.max(0, Math.min(1 - minSize, top));
  right = Math.min(1, Math.max(minSize, right));
  bottom = Math.min(1, Math.max(minSize, bottom));

  if (right - left < minSize) {
    if (handle.includes('w')) left = Math.max(0, right - minSize);
    else right = Math.min(1, left + minSize);
  }
  if (bottom - top < minSize) {
    if (handle.includes('n')) top = Math.max(0, bottom - minSize);
    else bottom = Math.min(1, top + minSize);
  }

  return clampCropRect({ x: left, y: top, width: right - left, height: bottom - top }, minSize);
}

export function getEffectiveCropForMode(
  state: EditableSideState,
  imageRatio: number,
  cardRatio: number,
): CropRect {
  if (state.fitMode === 'manual') {
    return clampCropRect(state.crop ?? FULL_CROP);
  }
  return computeFitCrop(state.fitMode, imageRatio, cardRatio, state.crop);
}

export function applyFitModeChange(
  prev: EditableSideState,
  mode: FitMode,
  imageRatio: number,
  cardRatio: number,
): EditableSideState {
  if (prev.fitMode === mode) return prev;
  if (mode === 'manual') {
    // Seed manual crop from whatever the user was currently seeing.
    const seed =
      prev.crop ??
      computeFitCrop(prev.fitMode === 'cover' ? 'cover' : 'contain', imageRatio, cardRatio, null);
    return {
      ...prev,
      fitMode: 'manual',
      crop: clampCropRect(seed),
    };
  }
  return {
    ...prev,
    fitMode: mode,
    crop: mode === 'cover' ? computeFitCrop('cover', imageRatio, cardRatio) : null,
  };
}

export function selectPresetDimensions(
  current: DimensionSettings,
  presetId: string,
): DimensionSettings {
  const preset = getPresetById(presetId);
  return {
    ...current,
    presetId: preset.id,
    widthMm: preset.dimensions.widthMm,
    heightMm: preset.dimensions.heightMm,
  };
}

export function changeDimensionUnit(
  current: DimensionSettings,
  unit: LengthUnit,
): DimensionSettings {
  if (current.unit === unit) return current;
  return { ...current, unit };
}

export function updateCustomDimension(
  current: DimensionSettings,
  axis: 'width' | 'height',
  valueInCurrentUnit: number,
): { settings: DimensionSettings; error: string | null } {
  if (!Number.isFinite(valueInCurrentUnit) || valueInCurrentUnit <= 0) {
    return {
      settings: current,
      error: 'Please enter a positive number greater than 0.',
    };
  }

  const nextMm = toMm(valueInCurrentUnit, current.unit);
  const currentRatio = aspectRatio(current.widthMm, current.heightMm);
  let widthMm = axis === 'width' ? nextMm : current.widthMm;
  let heightMm = axis === 'height' ? nextMm : current.heightMm;

  if (current.lockRatio && Number.isFinite(currentRatio) && currentRatio > 0) {
    if (axis === 'width') {
      heightMm = widthMm / currentRatio;
    } else {
      widthMm = heightMm * currentRatio;
    }
  }

  const validationError = validateCardDimensions({ widthMm, heightMm });
  if (validationError) {
    return { settings: current, error: validationError };
  }

  return {
    settings: {
      ...current,
      presetId: 'custom',
      widthMm: roundTo(widthMm, 3),
      heightMm: roundTo(heightMm, 3),
    },
    error: null,
  };
}

export function getDisplayDimension(mm: number, unit: LengthUnit): number {
  const digits = unit === 'mm' ? 1 : unit === 'cm' ? 2 : 3;
  return roundTo(fromMm(mm, unit), digits);
}

export function hasSideEdits(state: EditableSideState): boolean {
  return (
    !isDefaultTransform(state.transform) ||
    !isDefaultAdjustments(state.adjustments) ||
    state.crop !== null ||
    state.zoom !== DEFAULT_ZOOM ||
    state.fitMode !== DEFAULT_FIT_MODE
  );
}

export function shouldIgnoreEditorShortcut(target: EventTarget | null): boolean {
  if (!target || typeof target !== 'object') return false;
  const el = target as { tagName?: string; isContentEditable?: boolean };
  const tag = (el.tagName ?? '').toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (el.isContentEditable) return true;
  return false;
}

export function getHistoryShortcutAction(event: {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
}): 'undo' | 'redo' | null {
  if (!event.ctrlKey && !event.metaKey) return null;
  const key = event.key.toLowerCase();
  if (key === 'z') {
    return event.shiftKey ? 'redo' : 'undo';
  }
  if (key === 'y' && !event.shiftKey) {
    return 'redo';
  }
  return null;
}

export interface DetailedResolutionMetrics {
  assessment: ResolutionAssessment;
  horizontalDpi: number;
  verticalDpi: number;
}

export function computeDetailedResolution(
  sourceWidthPx: number,
  sourceHeightPx: number,
  card: CardDimensions,
  targetDpi = 300,
): DetailedResolutionMetrics {
  const assessment = assessResolution({
    sourceWidthPx,
    sourceHeightPx,
    targetWidthMm: card.widthMm,
    targetHeightMm: card.heightMm,
    targetDpi,
  });

  const valid =
    Number.isFinite(sourceWidthPx) &&
    Number.isFinite(sourceHeightPx) &&
    sourceWidthPx > 0 &&
    sourceHeightPx > 0 &&
    Number.isFinite(card.widthMm) &&
    Number.isFinite(card.heightMm) &&
    card.widthMm > 0 &&
    card.heightMm > 0;

  return {
    assessment,
    horizontalDpi: valid ? Math.round(sourceWidthPx / (card.widthMm / MM_PER_INCH)) : 0,
    verticalDpi: valid ? Math.round(sourceHeightPx / (card.heightMm / MM_PER_INCH)) : 0,
  };
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${roundTo(bytes / 1024, 1)} KB`;
  return `${roundTo(bytes / (1024 * 1024), 2)} MB`;
}
