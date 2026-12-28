import type { LengthUnit } from '@/types/pvc';

export const MM_PER_INCH = 25.4;

export function roundTo(value: number, digits = 2): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

export function toMm(value: number, unit: LengthUnit): number {
  switch (unit) {
    case 'mm':
      return value;
    case 'cm':
      return value * 10;
    case 'in':
      return value * MM_PER_INCH;
    default: {
      const exhaustive: never = unit;
      return exhaustive;
    }
  }
}

export function fromMm(valueMm: number, unit: LengthUnit): number {
  switch (unit) {
    case 'mm':
      return valueMm;
    case 'cm':
      return valueMm / 10;
    case 'in':
      return valueMm / MM_PER_INCH;
    default: {
      const exhaustive: never = unit;
      return exhaustive;
    }
  }
}

export function formatLength(valueMm: number, unit: LengthUnit, digits = 1): string {
  return `${roundTo(fromMm(valueMm, unit), digits)} ${unit}`;
}

/** pixels = (millimetres / 25.4) × DPI */
export function mmToPx(mm: number, dpi: number): number {
  return Math.max(1, Math.round((mm / MM_PER_INCH) * dpi));
}

/** PDF points (1 pt = 1/72 inch). */
export function mmToPoints(mm: number): number {
  return (mm / MM_PER_INCH) * 72;
}

export function aspectRatio(widthMm: number, heightMm: number): number {
  if (!Number.isFinite(widthMm) || !Number.isFinite(heightMm) || widthMm <= 0 || heightMm <= 0) {
    return Number.NaN;
  }
  return widthMm / heightMm;
}

export function describeAspectRatio(widthMm: number, heightMm: number): string {
  const ratio = aspectRatio(widthMm, heightMm);
  if (!Number.isFinite(ratio) || ratio <= 0) return '—';
  return ratio >= 1 ? `${roundTo(ratio, 2)} : 1` : `1 : ${roundTo(1 / ratio, 2)}`;
}
