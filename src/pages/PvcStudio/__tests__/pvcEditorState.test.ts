import { describe, expect, it } from 'vitest';
import { createHistory, historyPush, historyRedo, historyUndo } from '@/hooks/pvc/historyCore';
import { services } from '@/utils/services';
import {
  ADJUSTMENT_BOUNDS,
  applyFitModeChange,
  changeDimensionUnit,
  clampAdjustment,
  clampCropRect,
  clampZoom,
  computeDetailedResolution,
  computeNextCrop,
  createDefaultDimensionSettings,
  createDefaultSideState,
  formatFileSize,
  getDisplayDimension,
  getHistoryShortcutAction,
  hasSideEdits,
  rotateTransform,
  selectPresetDimensions,
  shouldIgnoreEditorShortcut,
  toggleFlip,
  updateCustomDimension,
} from '../pvcEditorState';

describe('pvcEditorState — independent front/back state & history', () => {
  it('creates distinct default state objects without DOM/blob fields', () => {
    const front = createDefaultSideState();
    const back = createDefaultSideState();
    expect(front).toEqual(back);
    expect(front).not.toBe(back);
    expect(front.transform).not.toBe(back.transform);
    expect(front.adjustments).not.toBe(back.adjustments);
    expect(Object.keys(front).sort()).toEqual(['adjustments', 'crop', 'fitMode', 'transform', 'zoom']);
  });

  it('maintains completely independent undo/redo stacks for front and back', () => {
    const front = createHistory(createDefaultSideState());
    const back = createHistory(createDefaultSideState());

    historyPush(front, { ...front.present, transform: rotateTransform(front.present.transform, 90) }, 50);
    historyPush(front, { ...front.present, adjustments: { ...front.present.adjustments, brightness: 120 } }, 50);
    historyPush(back, { ...back.present, transform: toggleFlip(back.present.transform, 'h') }, 50);

    expect(front.present.transform.rotation).toBe(90);
    expect(front.present.adjustments.brightness).toBe(120);
    expect(back.present.transform.rotation).toBe(0);
    expect(back.present.transform.flipH).toBe(true);

    historyUndo(front);
    expect(front.present.adjustments.brightness).toBe(100);
    expect(front.present.transform.rotation).toBe(90);
    expect(back.present.transform.flipH).toBe(true);

    historyRedo(front);
    expect(front.present.adjustments.brightness).toBe(120);
  });

  it('tracks hasSideEdits accurately', () => {
    const clean = createDefaultSideState();
    expect(hasSideEdits(clean)).toBe(false);
    expect(hasSideEdits({ ...clean, fitMode: 'cover' })).toBe(true);
    expect(hasSideEdits({ ...clean, zoom: 1.5 })).toBe(true);
    expect(hasSideEdits({ ...clean, transform: toggleFlip(clean.transform, 'v') })).toBe(true);
  });
});

describe('pvcEditorState — presets, units & aspect-ratio lock', () => {
  it('switches presets using canonical CR80 dimensions', () => {
    const initial = createDefaultDimensionSettings('aadhaar');
    expect(initial.widthMm).toBe(85.6);
    expect(initial.heightMm).toBe(54);
    const pan = selectPresetDimensions(initial, 'pan');
    expect(pan.presetId).toBe('pan');
    expect(pan.widthMm).toBe(85.6);
    expect(pan.heightMm).toBe(54);
  });

  it('preserves canonical mm values when switching units', () => {
    const mm = createDefaultDimensionSettings('aadhaar');
    const cm = changeDimensionUnit(mm, 'cm');
    const inches = changeDimensionUnit(cm, 'in');
    expect(cm.widthMm).toBe(85.6);
    expect(inches.widthMm).toBe(85.6);
    expect(getDisplayDimension(cm.widthMm, 'cm')).toBe(8.56);
    expect(getDisplayDimension(inches.widthMm, 'in')).toBeCloseTo(3.37, 2);
  });

  it('updates height proportionally when aspect ratio is locked and independently when unlocked', () => {
    const locked = createDefaultDimensionSettings('custom');
    const lockedResult = updateCustomDimension(locked, 'width', 171.2);
    expect(lockedResult.error).toBeNull();
    expect(lockedResult.settings.widthMm).toBeCloseTo(171.2, 2);
    expect(lockedResult.settings.heightMm).toBeCloseTo(108, 2);

    const unlocked = { ...locked, lockRatio: false };
    const unlockedResult = updateCustomDimension(unlocked, 'width', 100);
    expect(unlockedResult.error).toBeNull();
    expect(unlockedResult.settings.widthMm).toBe(100);
    expect(unlockedResult.settings.heightMm).toBe(54);
  });

  it('rejects zero, negative, and non-finite custom dimensions', () => {
    const initial = createDefaultDimensionSettings('custom');
    for (const bad of [0, -5, Number.NaN, Number.POSITIVE_INFINITY]) {
      const result = updateCustomDimension(initial, 'width', bad);
      expect(result.error).toMatch(/positive/i);
      expect(result.settings).toEqual(initial);
    }
  });
});

describe('pvcEditorState — transforms, adjustments & zoom', () => {
  it('rotates in all directions and wraps cleanly at 360°', () => {
    const base = { rotation: 0 as const, flipH: false, flipV: false };
    expect(rotateTransform(base, 90).rotation).toBe(90);
    expect(rotateTransform(base, -90).rotation).toBe(270);
    expect(rotateTransform(base, 180).rotation).toBe(180);
    expect(rotateTransform(rotateTransform(base, 270 as 180), 90).rotation).toBe(0);
    const fullCircle = rotateTransform(
      rotateTransform(rotateTransform(rotateTransform(base, 90), 90), 90),
      90,
    );
    expect(fullCircle.rotation).toBe(0);
  });

  it('toggles horizontal and vertical flips independently', () => {
    const base = { rotation: 0 as const, flipH: false, flipV: false };
    const fh = toggleFlip(base, 'h');
    expect(fh).toEqual({ rotation: 0, flipH: true, flipV: false });
    const fhv = toggleFlip(fh, 'v');
    expect(fhv).toEqual({ rotation: 0, flipH: true, flipV: true });
    expect(toggleFlip(fhv, 'h')).toEqual({ rotation: 0, flipH: false, flipV: true });
  });

  it('clamps brightness, contrast, sharpness, and zoom within bounds', () => {
    expect(clampAdjustment(10, 'brightness')).toBe(ADJUSTMENT_BOUNDS.brightness.min);
    expect(clampAdjustment(300, 'brightness')).toBe(ADJUSTMENT_BOUNDS.brightness.max);
    expect(clampAdjustment(Number.NaN, 'contrast')).toBe(ADJUSTMENT_BOUNDS.contrast.defaultValue);
    expect(clampAdjustment(-10, 'sharpness')).toBe(0);
    expect(clampAdjustment(150, 'sharpness')).toBe(100);
    expect(clampZoom(0.2)).toBe(1);
    expect(clampZoom(10)).toBe(4);
    expect(clampZoom(Number.NaN)).toBe(1);
  });
});

describe('pvcEditorState — crop clamping, fit modes & pointer drag', () => {
  it('clamps crop rectangles strictly within [0, 1]', () => {
    expect(clampCropRect({ x: -0.2, y: -0.3, width: 0.5, height: 0.5 })).toEqual({
      x: 0,
      y: 0,
      width: 0.5,
      height: 0.5,
    });
    expect(clampCropRect({ x: 0.8, y: 0.9, width: 0.5, height: 0.5 })).toEqual({
      x: 0.5,
      y: 0.5,
      width: 0.5,
      height: 0.5,
    });
    const tiny = clampCropRect({ x: 0.4, y: 0.4, width: 0, height: -1 });
    expect(tiny.width).toBe(0.05);
    expect(tiny.height).toBe(0.05);
  });

  it('moves and resizes crop handles without escaping image bounds', () => {
    const origin = { x: 0.2, y: 0.2, width: 0.5, height: 0.5 };
    expect(computeNextCrop(origin, 'move', -0.5, -0.5)).toEqual({
      x: 0,
      y: 0,
      width: 0.5,
      height: 0.5,
    });
    const draggedRight = computeNextCrop(origin, 'move', 0.8, 0);
    expect(draggedRight.x + draggedRight.width).toBeCloseTo(1, 4);

    const shrunk = computeNextCrop(origin, 'se', -0.8, -0.8);
    expect(shrunk.width).toBeGreaterThanOrEqual(0.05);
    expect(shrunk.height).toBeGreaterThanOrEqual(0.05);

    const expandedNW = computeNextCrop(origin, 'nw', -0.5, -0.5);
    expect(expandedNW.x).toBe(0);
    expect(expandedNW.y).toBe(0);
    expect(expandedNW.x + expandedNW.width).toBeCloseTo(0.7, 4);
    expect(expandedNW.y + expandedNW.height).toBeCloseTo(0.7, 4);
  });

  it('switches fit modes cleanly and seeds manual crop from current view', () => {
    const base = createDefaultSideState();
    const cover = applyFitModeChange(base, 'cover', 2, 85.6 / 54);
    expect(cover.fitMode).toBe('cover');
    expect(cover.crop).not.toBeNull();
    expect(cover.crop!.width).toBeLessThan(1);

    const manual = applyFitModeChange(cover, 'manual', 2, 85.6 / 54);
    expect(manual.fitMode).toBe('manual');
    expect(manual.crop!.x).toBeCloseTo(cover.crop!.x, 4);
    expect(manual.crop!.y).toBeCloseTo(cover.crop!.y, 4);
    expect(manual.crop!.width).toBeCloseTo(cover.crop!.width, 4);
    expect(manual.crop!.height).toBeCloseTo(cover.crop!.height, 4);

    const contain = applyFitModeChange(manual, 'contain', 2, 85.6 / 54);
    expect(contain.fitMode).toBe('contain');
    expect(contain.crop).toBeNull();
  });
});

describe('pvcEditorState — shortcuts, resolution & service status', () => {
  it('recognizes undo/redo shortcuts and ignores text inputs', () => {
    expect(getHistoryShortcutAction({ key: 'z', ctrlKey: true, metaKey: false, shiftKey: false })).toBe('undo');
    expect(getHistoryShortcutAction({ key: 'Z', ctrlKey: false, metaKey: true, shiftKey: true })).toBe('redo');
    expect(getHistoryShortcutAction({ key: 'y', ctrlKey: true, metaKey: false, shiftKey: false })).toBe('redo');
    expect(getHistoryShortcutAction({ key: 'z', ctrlKey: false, metaKey: false, shiftKey: false })).toBeNull();

    expect(shouldIgnoreEditorShortcut({ tagName: 'INPUT' } as unknown as EventTarget)).toBe(true);
    expect(shouldIgnoreEditorShortcut({ tagName: 'TEXTAREA' } as unknown as EventTarget)).toBe(true);
    expect(shouldIgnoreEditorShortcut({ tagName: 'SELECT' } as unknown as EventTarget)).toBe(true);
    expect(shouldIgnoreEditorShortcut({ tagName: 'DIV', isContentEditable: true } as unknown as EventTarget)).toBe(true);
    expect(shouldIgnoreEditorShortcut({ tagName: 'DIV' } as unknown as EventTarget)).toBe(false);
  });

  it('computes independent horizontal/vertical/effective DPI and formats file sizes', () => {
    const metrics = computeDetailedResolution(600, 638, { widthMm: 85.6, heightMm: 54 }, 300);
    expect(metrics.horizontalDpi).toBeLessThan(metrics.verticalDpi);
    expect(metrics.assessment.effectiveDpi).toBe(metrics.horizontalDpi);
    expect(metrics.assessment.sufficient).toBe(false);

    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(2048)).toBe('2 KB');
    expect(formatFileSize(2 * 1024 * 1024)).toBe('2 MB');
  });

  it('marks only pvc-studio as available while preserving all other services as coming-soon', () => {
    const pvc = services.find((s) => s.id === 'pvc-studio');
    const others = services.filter((s) => s.id !== 'pvc-studio');
    expect(pvc?.status).toBe('available');
    expect(pvc?.path).toBe('/pvc-studio');
    expect(others.every((s) => s.status === 'coming-soon')).toBe(true);
  });
});
