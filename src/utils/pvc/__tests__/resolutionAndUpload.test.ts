import { describe, expect, it } from 'vitest';
import { assessResolution } from '@/utils/pvc/resolutionUtils';
import { MAX_FILE_SIZE_BYTES, validateImageFile } from '@/utils/pvc/uploadValidation';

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

  it('rejects invalid target dimensions, DPI, or source pixels without false sufficient', () => {
    const invalidCases = [
      { sourceWidthPx: 1000, sourceHeightPx: 600, targetWidthMm: 0, targetHeightMm: 54, targetDpi: 300 },
      { sourceWidthPx: 1000, sourceHeightPx: 600, targetWidthMm: 85.6, targetHeightMm: 0, targetDpi: 300 },
      { sourceWidthPx: 1000, sourceHeightPx: 600, targetWidthMm: 85.6, targetHeightMm: 54, targetDpi: 0 },
      { sourceWidthPx: 1000, sourceHeightPx: 600, targetWidthMm: -10, targetHeightMm: 54, targetDpi: 300 },
      { sourceWidthPx: 1000, sourceHeightPx: 600, targetWidthMm: Number.NaN, targetHeightMm: 54, targetDpi: 300 },
      { sourceWidthPx: 0, sourceHeightPx: 600, targetWidthMm: 85.6, targetHeightMm: 54, targetDpi: 300 },
      { sourceWidthPx: 1000, sourceHeightPx: Number.POSITIVE_INFINITY, targetWidthMm: 85.6, targetHeightMm: 54, targetDpi: 300 },
    ];
    for (const c of invalidCases) {
      const result = assessResolution(c);
      expect(result.sufficient).toBe(false);
      expect(result.effectiveDpi).toBe(0);
      expect(result.message).toMatch(/invalid/i);
    }
  });

  it('warning never claims metadata DPI restores detail', () => {
    const result = assessResolution({ sourceWidthPx: 100, sourceHeightPx: 60, ...target });
    expect(result.sufficient).toBe(false);
    expect(result.message!.toLowerCase()).toMatch(/soften|sharper/);
    expect(result.message).not.toMatch(/restores? detail/);
  });
});

describe('validateImageFile', () => {
  it('accepts supported MIME types (case-insensitive)', () => {
    for (const type of ['image/jpeg', 'image/png', 'image/webp', 'IMAGE/JPEG', 'Image/Png']) {
      expect(validateImageFile({ type, size: 1024 })).toBeNull();
    }
  });

  it('accepts empty MIME type with supported lowercase or uppercase extension', () => {
    for (const name of ['card.jpg', 'card.JPG', 'card.jpeg', 'scan.PNG', 'photo.WebP']) {
      expect(validateImageFile({ type: '', size: 1024, name })).toBeNull();
    }
  });

  it('rejects empty MIME type when extension is missing, dotfile-only, or unsupported', () => {
    for (const name of [undefined, 'card', '.jpg', 'card.gif', 'document.pdf', 'notes.txt']) {
      expect(validateImageFile({ type: '', size: 1024, name })).toMatch(/unsupported file type/i);
    }
  });

  it('rejects unsupported explicit MIME type even when filename has an image extension', () => {
    expect(validateImageFile({ type: 'application/pdf', size: 1024, name: 'fake.jpg' })).toMatch(/unsupported file type/i);
    expect(validateImageFile({ type: 'image/gif', size: 1024, name: 'anim.png' })).toMatch(/unsupported file type/i);
  });

  it('rejects unsupported types with a clear message', () => {
    for (const type of ['image/gif', 'application/pdf', 'text/plain', '']) {
      const error = validateImageFile({ type, size: 1024 });
      expect(error).toMatch(/unsupported file type/i);
    }
  });

  it('rejects empty or corrupted files', () => {
    for (const size of [0, -100, Number.NaN]) {
      const error = validateImageFile({ type: 'image/png', size });
      expect(error).toMatch(/corrupted/i);
    }
  });

  it('enforces the 20 MB limit accurately', () => {
    expect(validateImageFile({ type: 'image/png', size: MAX_FILE_SIZE_BYTES })).toBeNull();
    expect(validateImageFile({ type: 'image/png', size: MAX_FILE_SIZE_BYTES + 1 })).toMatch(/20 mb/i);
  });
});
