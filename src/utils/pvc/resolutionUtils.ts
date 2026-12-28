import type { ResolutionAssessment } from '@/types/pvc';
import { MM_PER_INCH } from './dimensionUtils';

/**
 * Compare the source pixel resolution with what the target print size
 * requires. Effective DPI is the lower of the horizontal and vertical
 * values, computed from the source pixels and the physical target size. A
 * DPI number written into image metadata cannot restore missing pixels —
 * insufficient sources are warned about, never silently upscaled.
 */
export function assessResolution(options: {
  sourceWidthPx: number;
  sourceHeightPx: number;
  targetWidthMm: number;
  targetHeightMm: number;
  targetDpi: number;
}): ResolutionAssessment {
  const { sourceWidthPx, sourceHeightPx, targetWidthMm, targetHeightMm, targetDpi } = options;

  const requiredWidthPx = Math.round((targetWidthMm / MM_PER_INCH) * targetDpi);
  const requiredHeightPx = Math.round((targetHeightMm / MM_PER_INCH) * targetDpi);

  const horizontalDpi = targetWidthMm > 0 ? sourceWidthPx / (targetWidthMm / MM_PER_INCH) : 0;
  const verticalDpi = targetHeightMm > 0 ? sourceHeightPx / (targetHeightMm / MM_PER_INCH) : 0;
  const effectiveDpi = Math.round(Math.min(horizontalDpi, verticalDpi));

  const widthOk = sourceWidthPx >= requiredWidthPx;
  const heightOk = sourceHeightPx >= requiredHeightPx;
  const sufficient = widthOk && heightOk;

  let message: string | null = null;
  if (sufficient) {
    message = `Source resolution is sufficient for ${targetDpi} DPI at this print size.`;
  } else {
    const lacking = !widthOk && !heightOk ? 'both dimensions' : widthOk ? 'height' : 'width';
    message =
      `This image is ${sourceWidthPx} × ${sourceHeightPx} px. Printing at ${targetDpi} DPI for ` +
      `${targetWidthMm} × ${targetHeightMm} mm needs about ${requiredWidthPx} × ${requiredHeightPx} px ` +
      `(effective ≈ ${effectiveDpi} DPI; ${lacking} fall short). The image will be enlarged to fit the layout, ` +
      `which softens fine detail — a higher-resolution scan or original file will give a sharper print.`;
  }

  return {
    sourceWidthPx,
    sourceHeightPx,
    requiredWidthPx,
    requiredHeightPx,
    effectiveDpi,
    sufficient,
    message,
  };
}
