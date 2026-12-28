import { useEffect, useMemo, useState } from 'react';
import type {
  CardDimensions,
  CardSide,
  DuplexMode,
  PrintSettings,
  SideImageInfo,
  SideMap,
} from '@/types/pvc';
import {
  chooseOptimalOrientation,
  computeSheetLayout,
  suggestCardOrientationFit,
} from '@/utils/pvc/printLayoutEngine';
import { getOrientedDimensions, renderEditedCanvas } from '@/utils/pvc/imageProcessing';
import { getEffectiveCropForMode, type EditableSideState } from '../pvcEditorState';
import PrintSettingsPanel from './PrintSettingsPanel';
import DuplexSettingsPanel from './DuplexSettingsPanel';
import CutGuideSettingsPanel from './CutGuideSettingsPanel';
import A4SheetPreview, { type SidePreviewAsset } from './A4SheetPreview';
import ExportPanel from './ExportPanel';

interface PrintLayoutWorkspaceProps {
  card: CardDimensions;
  images: SideMap<SideImageInfo | null>;
  edits: SideMap<EditableSideState>;
}

const DEFAULT_PRINT_SETTINGS: PrintSettings = {
  orientation: 'portrait',
  arrangement: 'front-only',
  copies: 1,
  marginMm: 10,
  gapXMm: 3,
  gapYMm: 3,
  alignH: 'center',
  alignV: 'middle',
};

function buildSidePreviewAsset(
  image: SideImageInfo | null,
  edit: EditableSideState,
  card: CardDimensions,
): SidePreviewAsset | null {
  if (!image) return null;
  const oriented = getOrientedDimensions(
    image.sourceWidth,
    image.sourceHeight,
    edit.transform.rotation,
  );
  const imageRatio = oriented.width > 0 && oriented.height > 0 ? oriented.width / oriented.height : 1;
  const cardRatio = card.widthMm > 0 && card.heightMm > 0 ? card.widthMm / card.heightMm : 85.6 / 54;
  const effectiveCrop = getEffectiveCropForMode(edit, imageRatio, cardRatio);

  const canvas = renderEditedCanvas({
    source: image.source,
    transform: edit.transform,
    adjustments: edit.adjustments,
    crop: effectiveCrop,
  });
  if (!canvas) return null;

  // Cap preview data URL size for fast rendering across many copies.
  const maxDim = 700;
  const scale = Math.min(1, maxDim / Math.max(canvas.width, canvas.height));
  let outputCanvas = canvas;
  if (scale < 1) {
    const scaled = document.createElement('canvas');
    scaled.width = Math.max(1, Math.round(canvas.width * scale));
    scaled.height = Math.max(1, Math.round(canvas.height * scale));
    const ctx = scaled.getContext('2d');
    if (ctx) {
      ctx.drawImage(canvas, 0, 0, scaled.width, scaled.height);
      outputCanvas = scaled;
    }
  }

  return {
    dataUrl: outputCanvas.toDataURL('image/png'),
    widthPx: outputCanvas.width,
    heightPx: outputCanvas.height,
    fitMode: edit.fitMode,
  };
}

export default function PrintLayoutWorkspace({
  card,
  images,
  edits,
}: PrintLayoutWorkspaceProps) {
  const [settings, setSettings] = useState<PrintSettings>(DEFAULT_PRINT_SETTINGS);
  const [autoOrientation, setAutoOrientation] = useState(false);
  const [duplexMode, setDuplexMode] = useState<DuplexMode>('single-sided');
  const [showCutGuides, setShowCutGuides] = useState(true);
  const [pageIndex, setPageIndex] = useState(0);
  const [zoom, setZoom] = useState(1);

  const frontPreview = useMemo(
    () => buildSidePreviewAsset(images.front, edits.front, card),
    [images.front, edits.front, card],
  );
  const backPreview = useMemo(
    () => buildSidePreviewAsset(images.back, edits.back, card),
    [images.back, edits.back, card],
  );

  const previews: SideMap<SidePreviewAsset | null> = useMemo(
    () => ({ front: frontPreview, back: backPreview }),
    [frontPreview, backPreview],
  );

  const layout = useMemo(() => {
    if (autoOrientation) {
      return chooseOptimalOrientation(card, settings, { duplexMode }).layout;
    }
    return computeSheetLayout(card, settings, { duplexMode });
  }, [card, settings, autoOrientation, duplexMode]);

  const cardRotationSuggestion = useMemo(
    () =>
      suggestCardOrientationFit(card, {
        ...settings,
        orientation: layout.orientation,
      }),
    [card, settings, layout.orientation],
  );

  // Keep current page valid when copies, arrangement, or orientation change.
  useEffect(() => {
    if (pageIndex >= layout.pages.length) {
      setPageIndex(Math.max(0, layout.pages.length - 1));
    }
  }, [layout.pages.length, pageIndex]);

  const handleSelectSidePreview = (side: CardSide) => {
    const firstIndex = layout.pages.findIndex((p) => p.side === side);
    if (firstIndex >= 0) setPageIndex(firstIndex);
  };

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[330px_minmax(0,1fr)]">
      <div className="min-w-0 space-y-5">
        <PrintSettingsPanel
          settings={settings}
          autoOrientation={autoOrientation}
          effectiveOrientation={layout.orientation}
          card={card}
          cardsPerSheet={layout.cardsPerSheet}
          gridColumns={layout.gridColumns}
          gridRows={layout.gridRows}
          cardRotationSuggestion={cardRotationSuggestion}
          onChange={setSettings}
          onAutoOrientationChange={setAutoOrientation}
        />

        <DuplexSettingsPanel duplexMode={duplexMode} onChange={setDuplexMode} />

        <CutGuideSettingsPanel enabled={showCutGuides} onChange={setShowCutGuides} />
      </div>

      <div className="min-w-0 space-y-5">
        <A4SheetPreview
          layout={layout}
          settings={settings}
          duplexMode={duplexMode}
          showCutGuides={showCutGuides}
          pageIndex={pageIndex}
          zoom={zoom}
          previews={previews}
          onPageChange={setPageIndex}
          onZoomChange={setZoom}
          onSelectSidePreview={handleSelectSidePreview}
        />

        <ExportPanel
          layout={layout}
          card={card}
          settings={settings}
          duplexMode={duplexMode}
          showCutGuides={showCutGuides}
          pageIndex={pageIndex}
          images={images}
          edits={edits}
        />
      </div>
    </div>
  );
}
