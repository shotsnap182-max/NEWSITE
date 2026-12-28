import { useRef, useState } from 'react';
import { Upload, RefreshCw, Trash2, AlertCircle, ImageIcon } from 'lucide-react';
import type { CardDimensions, CardSide, SideImageInfo } from '@/types/pvc';
import { ACCEPTED_FILE_INPUT, validateImageFile } from '@/utils/pvc/uploadValidation';
import { formatFileSize } from '../pvcEditorState';
import ResolutionWarning from './ResolutionWarning';

interface ImageUploadPanelProps {
  side: CardSide;
  image: SideImageInfo | null;
  orientedWidth: number;
  orientedHeight: number;
  card: CardDimensions;
  error: string | null;
  isDecoding: boolean;
  onSelectFile: (side: CardSide, file: File) => void;
  onRemoveImage: (side: CardSide) => void;
  onValidationError: (side: CardSide, message: string | null) => void;
}

export default function ImageUploadPanel({
  side,
  image,
  orientedWidth,
  orientedHeight,
  card,
  error,
  isDecoding,
  onSelectFile,
  onRemoveImage,
  onValidationError,
}: ImageUploadPanelProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const sideLabel = side === 'front' ? 'Front Side' : 'Back Side';

  const handleIncomingFile = (file: File | undefined) => {
    if (!file) return;
    const validationError = validateImageFile({
      type: file.type,
      size: file.size,
      name: file.name,
    });
    if (validationError) {
      onValidationError(side, validationError);
      return;
    }
    onValidationError(side, null);
    onSelectFile(side, file);
  };

  const triggerPicker = () => {
    inputRef.current?.click();
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Reset so selecting the same file again still triggers onChange.
    e.target.value = '';
    handleIncomingFile(file);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    handleIncomingFile(file);
  };

  return (
    <section className="card-surface p-4 sm:p-5" aria-labelledby="pvc-upload-heading">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-50 text-navy-700">
            <ImageIcon className="h-4 w-4" />
          </span>
          <div>
            <h2 id="pvc-upload-heading" className="text-sm font-bold text-navy-900">
              Upload {sideLabel}
            </h2>
            <p className="text-[11px] text-slate-500">JPG, PNG, or WebP · max 20 MB</p>
          </div>
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_FILE_INPUT}
        onChange={handleInputChange}
        className="sr-only"
        aria-label={`Upload ${sideLabel} image`}
      />

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`mt-4 rounded-xl border-2 border-dashed p-4 text-center transition-colors ${
          isDragging
            ? 'border-sky-accent bg-sky-50'
            : image
              ? 'border-slate-200 bg-slate-50'
              : 'border-slate-300 bg-slate-50/70 hover:border-navy-400'
        }`}
      >
        {image ? (
          <div className="text-left">
            <div className="flex items-center gap-3">
              <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white">
                <img
                  src={image.objectUrl}
                  alt={`${sideLabel} thumbnail`}
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-navy-900" title={image.fileName}>
                  {image.fileName}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-600">
                  {image.sourceWidth} × {image.sourceHeight} px · {formatFileSize(image.fileSize)}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">Drop a new image to replace</p>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={triggerPicker}
                disabled={isDecoding}
                className="btn-secondary !px-3 !py-2 !text-xs"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Replace
              </button>
              <button
                type="button"
                onClick={() => onRemoveImage(side)}
                disabled={isDecoding}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </button>
            </div>
          </div>
        ) : (
          <div className="py-2">
            <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-white text-navy-700 shadow-sm ring-1 ring-slate-200">
              <Upload className="h-5 w-5" />
            </span>
            <p className="mt-2.5 text-xs font-semibold text-navy-900">
              {isDecoding
                ? 'Decoding image…'
                : isDragging
                  ? `Drop image for ${sideLabel}`
                  : `Drag & drop ${sideLabel.toLowerCase()} image`}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">or choose a file from your device</p>
            <button
              type="button"
              onClick={triggerPicker}
              disabled={isDecoding}
              className="btn-primary mt-3 !px-4 !py-2 !text-xs"
            >
              Choose Image
            </button>
          </div>
        )}
      </div>

      {error && (
        <div
          className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-800"
          role="alert"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      <div className="mt-3">
        <ResolutionWarning
          image={image}
          orientedWidth={orientedWidth}
          orientedHeight={orientedHeight}
          card={card}
        />
      </div>
    </section>
  );
}
