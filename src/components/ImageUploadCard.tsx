import { useRef, useState, type DragEvent, type ClipboardEvent as ReactClipboardEvent } from 'react';
import { ImagePlus, Loader2, RefreshCw, X } from 'lucide-react';
import type { FitMode, UploadedImage } from '../types/studio';
import { ACCEPT_ATTR, formatBytes, getClipboardImage, mimeToLabel, truncateFilename } from '../utils/imageHelpers';

interface ImageUploadCardProps {
  slotLabel: string; // "IMAGE 1"
  fieldKey: string; // "image1"
  title: string;
  fieldName: string;
  image: UploadedImage | null;
  processing: boolean;
  fitMode: FitMode;
  disabled?: boolean;
  onFile: (file: File) => void;
  onClear: () => void;
  onPreview: () => void;
}

export default function ImageUploadCard({
  slotLabel,
  fieldKey,
  title,
  fieldName,
  image,
  processing,
  fitMode,
  disabled,
  onFile,
  onClear,
  onPreview,
}: ImageUploadCardProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const dragDepth = useRef(0);

  const openPicker = () => {
    if (!disabled) inputRef.current?.click();
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    dragDepth.current = 0;
    setDragOver(false);
    if (disabled) return;
    const file = Array.from(e.dataTransfer.files).find((f) => f.type.startsWith('image/')) ?? e.dataTransfer.files[0];
    if (file) onFile(file);
  };

  const handlePaste = (e: ReactClipboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const file = getClipboardImage(e.nativeEvent);
    if (file) {
      e.preventDefault(); // tells the global paste handler this paste is consumed
      onFile(file);
    }
  };

  return (
    <div className="flex min-w-0 flex-col">
      <div
        role="button"
        tabIndex={0}
        aria-label={`${title} (${fieldKey}) — nhấn để chọn, kéo thả hoặc dán ảnh`}
        onClick={image ? onPreview : openPicker}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openPicker();
          }
        }}
        onPaste={handlePaste}
        onDragEnter={(e) => {
          e.preventDefault();
          dragDepth.current += 1;
          setDragOver(true);
        }}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={() => {
          dragDepth.current -= 1;
          if (dragDepth.current <= 0) setDragOver(false);
        }}
        onDrop={handleDrop}
        className={`group relative aspect-[3/4] cursor-pointer overflow-hidden rounded-[14px] outline-none transition ${
          dragOver
            ? 'bg-accent/10 ring-2 ring-accent ring-offset-2'
            : 'bg-surface/60 hover:bg-surface focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2'
        } ${disabled ? 'cursor-not-allowed opacity-80' : ''}`}
      >
        {image ? (
          <img
            src={image.previewUrl}
            alt={`${fieldName} (${fieldKey})`}
            className={`h-full w-full animate-fade-in ${fitMode === 'cover' ? 'object-cover' : 'object-contain'}`}
            draggable={false}
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center px-3 pt-6 text-center sm:px-6 sm:pt-0">
            {processing ? (
              <Loader2 size={36} className="animate-spin text-accent" />
            ) : (
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-sm transition group-hover:scale-105 sm:h-16 sm:w-16">
                <ImagePlus size={24} strokeWidth={1.5} className={dragOver ? 'text-accent' : 'text-black'} />
              </span>
            )}
            <p className="mt-3 text-[13px] font-bold leading-tight text-black sm:mt-4 sm:text-[15px]">
              {processing ? 'Đang đọc ảnh…' : title}
            </p>
            <p className="mt-1.5 text-[11px] leading-snug text-muted sm:text-[12px]">
              {dragOver ? 'Thả ảnh vào đây' : 'Kéo thả hoặc nhấn chọn • JPEG, WebP, PNG'}
            </p>
            <p className="mt-1 hidden text-[11px] text-gray-400 sm:block">hoặc dán ảnh (Ctrl+V)</p>
          </div>
        )}

        <span className="absolute right-2 top-2 rounded-[4px] bg-black px-2 py-0.5 text-[10px] font-bold text-white sm:right-3 sm:top-3 sm:px-2.5 sm:py-1 sm:text-[11px]">
          {slotLabel}
        </span>

        {image && !disabled && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClear();
              }}
              className="absolute left-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-black opacity-100 shadow-sm transition hover:bg-black hover:text-white md:opacity-0 md:group-hover:opacity-100 md:focus:opacity-100"
              aria-label={`Xóa ${fieldKey}`}
              title="Xóa ảnh"
            >
              <X size={16} />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openPicker();
              }}
              className="absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-black shadow-sm transition hover:bg-black hover:text-white"
              aria-label={`Thay ${fieldKey}`}
              title="Thay ảnh mới"
            >
              <RefreshCw size={18} strokeWidth={1.75} />
            </button>
          </>
        )}
        {!image && !disabled && (
          <span className="absolute bottom-3 right-3 hidden h-10 w-10 sm:flex items-center justify-center rounded-full bg-white/90 text-black shadow-sm transition group-hover:bg-black group-hover:text-white">
            <ImagePlus size={18} strokeWidth={1.75} />
          </span>
        )}

        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT_ATTR}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onFile(file);
            e.target.value = '';
          }}
        />
      </div>

      {/* Card footer — product-card style */}
      <div className="mt-3 flex flex-col gap-1.5">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex h-7 items-center rounded-full px-1 ${image ? 'ring-[1.5px] ring-black' : 'ring-1 ring-pill'}`}
          >
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                image ? 'bg-black text-white' : 'bg-surface-soft text-gray-400'
              }`}
            >
              {image ? mimeToLabel(image.mime) : '— —'}
            </span>
          </span>
          {image?.optimized && (
            <span className="rounded-[3px] bg-accent px-1.5 py-0.5 text-[11px] font-bold text-white">ĐÃ TỐI ƯU</span>
          )}
        </div>
        <p className="truncate text-[14px] font-normal text-gray-900">
          {fieldName} (<code className="text-[13px]">{fieldKey}</code>)
          {image && <span className="text-muted"> · {truncateFilename(image.originalName)}</span>}
        </p>
        <p className="flex items-center gap-2 text-[14px] font-bold text-black">
          {image ? (
            <>
              {formatBytes(image.size)}
              <span className="rounded-[3px] bg-promo px-1.5 py-0.5 text-[11px] font-bold text-white">SẴN SÀNG</span>
              <span className="text-[12px] font-normal text-gray-400">
                {image.width}×{image.height}
              </span>
            </>
          ) : (
            <span className="font-normal text-gray-400">Chưa có ảnh</span>
          )}
        </p>
      </div>
    </div>
  );
}
