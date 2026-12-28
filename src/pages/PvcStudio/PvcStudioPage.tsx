import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, LayoutGrid, SlidersHorizontal } from 'lucide-react';
import type {
  Adjustments,
  CardDimensions,
  CardSide,
  CropRect,
  DimensionSettings,
  FitMode,
  SideImageInfo,
  SideMap,
} from '@/types/pvc';
import { usePageTitle } from '@/hooks/usePageTitle';
import { usePvcHistory } from '@/hooks/pvc/usePvcHistory';
import { getPresetById } from '@/utils/pvc/cardPresets';
import { DEFAULT_ADJUSTMENTS, getOrientedDimensions } from '@/utils/pvc/imageProcessing';
import {
  DEFAULT_TRANSFORM,
  DEFAULT_ZOOM,
  applyFitModeChange,
  clampAdjustment,
  clampCropRect,
  clampZoom,
  createDefaultDimensionSettings,
  createDefaultSideState,
  getHistoryShortcutAction,
  hasSideEdits,
  rotateTransform,
  shouldIgnoreEditorShortcut,
  toggleFlip,
  type EditableSideState,
} from './pvcEditorState';
import PvcWorkspaceHeader from './components/PvcWorkspaceHeader';
import CardSideTabs from './components/CardSideTabs';
import CardPresetPanel from './components/CardPresetPanel';
import ImageUploadPanel from './components/ImageUploadPanel';
import ImageCanvasEditor from './components/ImageCanvasEditor';
import CropControls from './components/CropControls';
import TransformControls from './components/TransformControls';
import AdjustmentControls from './components/AdjustmentControls';
import EditorToolbar from './components/EditorToolbar';
import PrintLayoutWorkspace from './components/PrintLayoutWorkspace';

function decodeImageFile(file: File): Promise<SideImageInfo> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      if (!img.naturalWidth || !img.naturalHeight) {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('This image could not be decoded. Please upload a valid JPG, PNG or WebP file.'));
        return;
      }
      resolve({
        source: img,
        objectUrl,
        fileName: file.name,
        fileSize: file.size,
        sourceWidth: img.naturalWidth,
        sourceHeight: img.naturalHeight,
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('This file could not be decoded as an image. It may be corrupted or unsupported.'));
    };
    img.src = objectUrl;
  });
}

export default function PvcStudioPage() {
  usePageTitle('PVC Card Studio');

  const [activeSide, setActiveSide] = useState<CardSide>('front');
  const [dimensions, setDimensions] = useState<DimensionSettings>(() =>
    createDefaultDimensionSettings('aadhaar'),
  );
  const [images, setImages] = useState<SideMap<SideImageInfo | null>>({
    front: null,
    back: null,
  });
  const [uploadErrors, setUploadErrors] = useState<SideMap<string | null>>({
    front: null,
    back: null,
  });
  const [decoding, setDecoding] = useState<SideMap<boolean>>({
    front: false,
    back: false,
  });
  const [workspaceTab, setWorkspaceTab] = useState<'editor' | 'layout'>('editor');
  const [mobileToolsOpen, setMobileToolsOpen] = useState(true);

  // Independent Front and Back undo/redo histories (never contain object URLs or DOM elements).
  const frontHistory = usePvcHistory<EditableSideState>(createDefaultSideState(), 50);
  const backHistory = usePvcHistory<EditableSideState>(createDefaultSideState(), 50);

  const imagesRef = useRef(images);
  imagesRef.current = images;
  const uploadSeqRef = useRef<SideMap<number>>({ front: 0, back: 0 });

  // Clean up all remaining object URLs on unmount.
  useEffect(() => {
    return () => {
      const current = imagesRef.current;
      if (current.front) URL.revokeObjectURL(current.front.objectUrl);
      if (current.back) URL.revokeObjectURL(current.back.objectUrl);
    };
  }, []);

  const activeHistory = activeSide === 'front' ? frontHistory : backHistory;
  const activeImage = images[activeSide];
  const activeEdit = activeHistory.state;

  const card: CardDimensions = useMemo(
    () => ({ widthMm: dimensions.widthMm, heightMm: dimensions.heightMm }),
    [dimensions.widthMm, dimensions.heightMm],
  );
  const cardRatio = card.widthMm > 0 && card.heightMm > 0 ? card.widthMm / card.heightMm : 85.6 / 54;
  const preset = getPresetById(dimensions.presetId);

  const orientedSize = useMemo(() => {
    if (!activeImage) return { width: 0, height: 0 };
    return getOrientedDimensions(
      activeImage.sourceWidth,
      activeImage.sourceHeight,
      activeEdit.transform.rotation,
    );
  }, [activeImage, activeEdit.transform.rotation]);

  const orientedRatio =
    orientedSize.width > 0 && orientedSize.height > 0
      ? orientedSize.width / orientedSize.height
      : 1;

  // Global keyboard shortcuts (Ctrl+Z / Ctrl+Y / Cmd+Shift+Z) for the active side.
  useEffect(() => {
    if (workspaceTab !== 'editor') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (shouldIgnoreEditorShortcut(event.target)) return;
      const action = getHistoryShortcutAction(event);
      if (!action) return;
      event.preventDefault();
      if (action === 'undo') activeHistory.undo();
      else activeHistory.redo();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeHistory, workspaceTab]);

  const handleSelectFile = useCallback(async (side: CardSide, file: File) => {
    const nextSeq = uploadSeqRef.current[side] + 1;
    uploadSeqRef.current[side] = nextSeq;
    setDecoding((prev) => ({ ...prev, [side]: true }));
    setUploadErrors((prev) => ({ ...prev, [side]: null }));

    try {
      const decoded = await decodeImageFile(file);
      // Guard against stale async decodes when the user replaces rapidly.
      if (uploadSeqRef.current[side] !== nextSeq) {
        URL.revokeObjectURL(decoded.objectUrl);
        return;
      }

      setImages((prev) => {
        const previous = prev[side];
        if (previous) URL.revokeObjectURL(previous.objectUrl);
        return { ...prev, [side]: decoded };
      });
    } catch (err) {
      if (uploadSeqRef.current[side] === nextSeq) {
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to read this image file. Please try a different image.';
        setUploadErrors((prev) => ({ ...prev, [side]: message }));
      }
    } finally {
      if (uploadSeqRef.current[side] === nextSeq) {
        setDecoding((prev) => ({ ...prev, [side]: false }));
      }
    }
  }, []);

  const handleRemoveImage = useCallback((side: CardSide) => {
    uploadSeqRef.current[side] += 1;
    setImages((prev) => {
      const existing = prev[side];
      if (existing) URL.revokeObjectURL(existing.objectUrl);
      return { ...prev, [side]: null };
    });
    setUploadErrors((prev) => ({ ...prev, [side]: null }));
    setDecoding((prev) => ({ ...prev, [side]: false }));
  }, []);

  const handleValidationError = useCallback((side: CardSide, message: string | null) => {
    setUploadErrors((prev) => ({ ...prev, [side]: message }));
  }, []);

  const handleRotate = useCallback(
    (delta: 90 | -90 | 180) => {
      activeHistory.set((prev) => ({
        ...prev,
        transform: rotateTransform(prev.transform, delta),
        // Reset crop to avoid invalid framing across swapped aspect ratios.
        crop: prev.fitMode === 'manual' ? clampCropRect(prev.crop ?? { x: 0, y: 0, width: 1, height: 1 }) : null,
      }));
    },
    [activeHistory],
  );

  const handleFlip = useCallback(
    (axis: 'h' | 'v') => {
      activeHistory.set((prev) => ({
        ...prev,
        transform: toggleFlip(prev.transform, axis),
      }));
    },
    [activeHistory],
  );

  const handleResetTransform = useCallback(() => {
    activeHistory.set((prev) => ({
      ...prev,
      transform: { ...DEFAULT_TRANSFORM },
    }));
  }, [activeHistory]);

  const handleAdjustmentChange = useCallback(
    (key: keyof Adjustments, value: number) => {
      const clamped = clampAdjustment(value, key);
      activeHistory.set((prev) => ({
        ...prev,
        adjustments: { ...prev.adjustments, [key]: clamped },
      }));
    },
    [activeHistory],
  );

  const handleResetSingleAdjustment = useCallback(
    (key: keyof Adjustments) => {
      activeHistory.set((prev) => ({
        ...prev,
        adjustments: { ...prev.adjustments, [key]: DEFAULT_ADJUSTMENTS[key] },
      }));
    },
    [activeHistory],
  );

  const handleResetAllAdjustments = useCallback(() => {
    activeHistory.set((prev) => ({
      ...prev,
      adjustments: { ...DEFAULT_ADJUSTMENTS },
    }));
  }, [activeHistory]);

  const handleFitModeChange = useCallback(
    (mode: FitMode) => {
      activeHistory.set((prev) => applyFitModeChange(prev, mode, orientedRatio, cardRatio));
    },
    [activeHistory, orientedRatio, cardRatio],
  );

  const handleZoomChange = useCallback(
    (zoom: number) => {
      const clamped = clampZoom(zoom);
      activeHistory.set((prev) => ({ ...prev, zoom: clamped }));
    },
    [activeHistory],
  );

  const handleCommitCrop = useCallback(
    (crop: CropRect) => {
      activeHistory.set((prev) => ({
        ...prev,
        fitMode: 'manual',
        crop: clampCropRect(crop),
      }));
    },
    [activeHistory],
  );

  const handleResetCrop = useCallback(() => {
    activeHistory.set((prev) => ({
      ...prev,
      fitMode: 'contain',
      crop: null,
      zoom: DEFAULT_ZOOM,
    }));
  }, [activeHistory]);

  const handleResetSide = useCallback(() => {
    activeHistory.reset(createDefaultSideState());
  }, [activeHistory]);

  const handleResetAllEdits = useCallback(() => {
    frontHistory.reset(createDefaultSideState());
    backHistory.reset(createDefaultSideState());
  }, [frontHistory, backHistory]);

  const activeHasEdits = hasSideEdits(activeEdit);
  const anyHasEdits = hasSideEdits(frontHistory.state) || hasSideEdits(backHistory.state);
  const controlsDisabled = !activeImage;

  return (
    <div className="min-w-0 animate-fade-in">
      <PvcWorkspaceHeader
        presetName={preset.name}
        widthMm={dimensions.widthMm}
        heightMm={dimensions.heightMm}
        unit={dimensions.unit}
      />

      <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        {/* Workspace step switcher */}
        <div
          className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-white p-1.5 shadow-card sm:inline-grid sm:w-auto sm:min-w-[360px]"
          role="tablist"
          aria-label="PVC Studio workflow step"
        >
          <button
            type="button"
            role="tab"
            aria-selected={workspaceTab === 'editor'}
            onClick={() => setWorkspaceTab('editor')}
            className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-colors sm:text-sm ${
              workspaceTab === 'editor'
                ? 'bg-sky-accent text-white shadow-sm'
                : 'text-navy-700 hover:bg-navy-50'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            1. Edit Cards
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={workspaceTab === 'layout'}
            onClick={() => setWorkspaceTab('layout')}
            className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-colors sm:text-sm ${
              workspaceTab === 'layout'
                ? 'bg-sky-accent text-white shadow-sm'
                : 'text-navy-700 hover:bg-navy-50'
            }`}
          >
            <LayoutGrid className="h-4 w-4" />
            2. A4 Print Layout
          </button>
        </div>

        {workspaceTab === 'editor' ? (
          <>
            <CardSideTabs
              activeSide={activeSide}
              onSelectSide={setActiveSide}
              images={images}
            />

            {/* Desktop 3-column workspace; stacks cleanly on tablet & mobile */}
            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[310px_minmax(0,1fr)_290px]">
              {/* Left panel: Presets, Dimensions, Upload */}
              <div className="min-w-0 space-y-5">
                <ImageUploadPanel
                  side={activeSide}
                  image={activeImage}
                  orientedWidth={orientedSize.width}
                  orientedHeight={orientedSize.height}
                  card={card}
                  error={uploadErrors[activeSide]}
                  isDecoding={decoding[activeSide]}
                  onSelectFile={handleSelectFile}
                  onRemoveImage={handleRemoveImage}
                  onValidationError={handleValidationError}
                />
                <CardPresetPanel dimensions={dimensions} onChange={setDimensions} />
              </div>

              {/* Center panel: Card preview & interactive crop stage */}
              <div className="min-w-0">
                <ImageCanvasEditor
                  side={activeSide}
                  image={activeImage}
                  edit={activeEdit}
                  card={card}
                  onCommitCrop={handleCommitCrop}
                  onEnterManualCrop={() => handleFitModeChange('manual')}
                />
              </div>

              {/* Right panel: Transform, Crop, Adjustments (collapsible on mobile) */}
              <aside
                className="card-surface min-w-0 overflow-hidden"
                aria-label="Editing controls"
              >
                <button
                  type="button"
                  onClick={() => setMobileToolsOpen((open) => !open)}
                  aria-expanded={mobileToolsOpen}
                  className="flex w-full items-center justify-between gap-2 border-b border-slate-100 px-4 py-3.5 text-left lg:pointer-events-none"
                >
                  <span className="inline-flex items-center gap-2 text-sm font-bold text-navy-900">
                    <SlidersHorizontal className="h-4 w-4 text-sky-700" />
                    Editing Controls
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-slate-500 transition-transform lg:hidden ${
                      mobileToolsOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                <div
                  className={`divide-y divide-slate-100 p-4 sm:p-5 ${
                    mobileToolsOpen ? 'block' : 'hidden lg:block'
                  }`}
                >
                  <div className="pb-5">
                    <TransformControls
                      transform={activeEdit.transform}
                      disabled={controlsDisabled}
                      onRotate={handleRotate}
                      onFlip={handleFlip}
                      onReset={handleResetTransform}
                    />
                  </div>

                  <div className="py-5">
                    <CropControls
                      fitMode={activeEdit.fitMode}
                      zoom={activeEdit.zoom}
                      crop={activeEdit.crop}
                      disabled={controlsDisabled}
                      onFitModeChange={handleFitModeChange}
                      onZoomChange={handleZoomChange}
                      onResetCrop={handleResetCrop}
                    />
                  </div>

                  <div className="pt-5">
                    <AdjustmentControls
                      adjustments={activeEdit.adjustments}
                      disabled={controlsDisabled}
                      onChange={handleAdjustmentChange}
                      onResetSingle={handleResetSingleAdjustment}
                      onResetAll={handleResetAllAdjustments}
                    />
                  </div>
                </div>
              </aside>
            </div>

            <EditorToolbar
              activeSide={activeSide}
              canUndo={activeHistory.canUndo}
              canRedo={activeHistory.canRedo}
              hasActiveEdits={activeHasEdits}
              hasAnyEdits={anyHasEdits}
              hasActiveImage={Boolean(activeImage)}
              onUndo={activeHistory.undo}
              onRedo={activeHistory.redo}
              onResetSide={handleResetSide}
              onResetAllEdits={handleResetAllEdits}
            />
          </>
        ) : (
          <PrintLayoutWorkspace
            card={card}
            images={images}
            edits={{ front: frontHistory.state, back: backHistory.state }}
          />
        )}

        <p className="text-center text-xs text-slate-500">
          All image editing, A4 layout calculations, and PDF/PNG exports run locally inside your
          browser — no files are uploaded to any server.
        </p>
      </div>
    </div>
  );
}
