import { describe, expect, it } from 'vitest';
import { assessResolution } from '@/utils/pvc/resolutionUtils';
import { validateImageFile } from '@/utils/pvc/uploadValidation';

describe('assessResolution', () => {
  const target = { targetWidthMm: 85.6, targetHeightMm: 54, targetDpi: 300 };

  it('sufficient source produces no warning', () => {
    const result = assessResolution({ sourceWidthPx: 1011, sourceHeightPx: 638, ...target });
    expect(result.sufficient).toBe(true);
    expect(result.message).toMatch(/sufficient/i);
    expect(result.requiredWidthPx).toBe(1011);
    expect(result.requiredHeightPx).toBe(638);
  });

  it('flags insufficient width and height', () => {
    const result = assessResolution({ sourceWidthPx: 300, sourceHeightPx: 200, ...target });
    expect(result.sufficient).toBe(false);
    expect(result.message).toMatch(/both dimensions/);
    expect(result.effectiveDpi).toBe(Math.round(Math.min(300 / (85.6 / 25.4), 200 / (54 / 25.4))));
  });

  it('flags insufficient height only when width is adequate', () => {
    const result = assessResolution({ sourceWidthPx: 1011, sourceHeightPx: 300, ...target });
    expect(result.sufficient).toBe(false);
    expect(result.message).toMatch(/height/);
    expect(result.message).not.toMatch(/width fall/);
  });

  it('flags insufficient width only when height is adequate', () => {
    const result = assessResolution({ sourceWidthPx: 300, sourceHeightPx: 638, ...target });
    expect(result.sufficient).toBe(false);
    expect(result.message).toMatch(/width/);
  });

  it('effective DPI uses the lower of horizontal and vertical', () => {
    // 200 px wide over 85.6mm ≈ 59 DPI; 638 px tall over 54 mm ≈ 300 DPI.
    const result = assessResolution({ sourceWidthPx: 200, sourceHeightPx: 638, ...target });
    expect(result.effectiveDpi).toBe(Math.round(200 / (85.6 / 25.4)));
  });

  it('warning never claims metadata DPI restores detail', () => {
    const result = assessResolution({ sourceWidthPx: 100, sourceHeightPx: 60, ...target });
    expect(result.sufficient).toBe(false);
    expect(result.message!.toLowerCase()).toMatch(/soften|sharper/);
    expect(result.message).not.toMatch(/restores? detail/);
  });
});

describe('validateImageFile', () => {
  it('accepts supported types', () => {
    for (const type of ['image/jpeg', 'image/png', 'image/webp']) {
      expect(validateImageFile({ type, size: 1024 })).toBeNull();
    }
  });

  it('rejects unsupported types with a clear message', () => {
    for (const type of ['image/gif', 'application/pdf', 'text/plain', '']) {
      const error = validateImageFile({ type, size: 1024 });
      expect(error).toMatch(/unsupported file type/i);
    }
  });

  it('rejects empty or corrupted files', () => {
    const error = validateImageFile({ type: 'image/png', size: 0 });
    expect(error).toMatch(/corrupted/i);
  });

  it('rejects files above 20 MB', () => {
    const error = validateImageFile({ type: 'image/png', size: 21 * 1024 * 1024 });
    expect(error).toMatch(/20 mb/i);
  });
});
