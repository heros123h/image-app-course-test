import { AlertTriangle, Download, Maximize2, Sparkles } from 'lucide-react';
import type { FitMode, GenerationResult, StudioStatus } from '../types/studio';
import { formatBytes, formatClock, formatDuration, mimeToLabel } from '../utils/imageHelpers';

interface ResultCardProps {
  status: StudioStatus;
  result: GenerationResult | null;
  error: string | null;
  elapsedSec: number;
  fitMode: FitMode;
  onCancel: () => void;
  onRetry: () => void;
  onPreview: () => void;
  onDownload: () => void;
}

const roundBtn =
  'flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-black shadow-sm transition hover:bg-black hover:text-white';

export default function ResultCard({
  status,
  result,
  error,
  elapsedSec,
  fitMode,
  onCancel,
  onRetry,
  onPreview,
  onDownload,
}: ResultCardProps) {
  const showImage = status === 'success' && result;

  let frameClass = 'bg-surface-soft';
  if (status === 'error') frameClass = 'bg-[#FEF2F2] ring-1 ring-inset ring-[#FECACA]';
  if (showImage) frameClass = 'bg-surface/60';

  return (
    <div className="flex min-w-0 flex-col">
      <div className={`group relative aspect-[3/4] overflow-hidden rounded-[14px] ${frameClass}`}>
        {status === 'idle' && (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white shadow-sm">
              <Sparkles size={28} strokeWidth={1.5} className="text-accent" />
            </span>
            <p className="mt-4 text-[15px] font-bold text-black">Ảnh ghép AI</p>
            <p className="mt-1.5 text-[12px] leading-snug text-muted">
              Tải đủ 2 ảnh và nhấn <b>Tạo hình ảnh</b> để nhận kết quả
            </p>
          </div>
        )}

        {status === 'loading' && (
          <div className="relative flex h-full flex-col items-center justify-center px-6 text-center">
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <div className="absolute inset-0 animate-shimmer bg-gradient-to-r from-transparent via-white/70 to-transparent" />
            </div>
            <div className="relative flex flex-col items-center">
              <span className="h-12 w-12 animate-spin rounded-full border-2 border-accent/20 border-t-accent" />
              <p className="mt-4 font-mono text-[26px] font-bold tabular-nums text-black">{formatClock(elapsedSec)}</p>
              <p className="mt-2 text-[12px] leading-snug text-muted">
                Đang gửi <code>image1</code> &amp; <code>image2</code> tới n8n và tổng hợp ảnh…
              </p>
              <p className="mt-1 text-[11px] text-gray-400">Thường mất 15 – 90 giây</p>
              <button
                type="button"
                onClick={onCancel}
                className="mt-4 rounded-full border border-pill bg-white px-5 py-1.5 text-[13px] font-medium transition hover:border-black"
              >
                Hủy
              </button>
            </div>
          </div>
        )}

        {status === 'error' && (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white shadow-sm">
              <AlertTriangle size={26} className="text-danger" />
            </span>
            <p className="mt-4 text-[15px] font-bold text-danger">Không tạo được ảnh</p>
            <p className="mt-1.5 max-h-32 overflow-y-auto text-[12px] leading-snug break-words text-gray-700">
              {error}
            </p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-4 rounded-full bg-black px-5 py-2 text-[13px] font-bold text-white transition hover:bg-accent"
            >
              Thử lại ngay
            </button>
          </div>
        )}

        {showImage && (
          <>
            <img
              src={result.objectUrl}
              alt="Ảnh kết quả AI"
              onClick={onPreview}
              className={`h-full w-full animate-fade-in cursor-zoom-in ${
                fitMode === 'cover' ? 'object-cover' : 'object-contain'
              }`}
            />
            <div className="absolute bottom-3 right-3 flex gap-2">
              <button type="button" onClick={onPreview} className={roundBtn} aria-label="Phóng to" title="Phóng to">
                <Maximize2 size={18} strokeWidth={1.75} />
              </button>
              <button type="button" onClick={onDownload} className={roundBtn} aria-label="Tải ảnh về máy" title="Tải ảnh về máy">
                <Download size={18} strokeWidth={1.75} />
              </button>
            </div>
          </>
        )}

        <span className="absolute right-3 top-3 rounded-[4px] bg-accent px-2.5 py-1 text-[11px] font-bold text-white">
          AI RESULT
        </span>
      </div>

      <div className="mt-3 flex flex-col gap-1.5">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex h-7 items-center rounded-full px-1 ${showImage ? 'ring-[1.5px] ring-accent' : 'ring-1 ring-pill'}`}
          >
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                showImage ? 'bg-accent text-white' : 'bg-surface-soft text-gray-400'
              }`}
            >
              {showImage ? mimeToLabel(result.mimeType) : 'KẾT QUẢ AI'}
            </span>
          </span>
        </div>
        <p className="truncate text-[14px] font-normal text-gray-900">Ảnh ghép hoàn chỉnh</p>
        <p className="flex items-center gap-2 text-[14px] font-bold text-black">
          {status === 'success' && result ? (
            <>
              {formatDuration(result.durationMs)}
              <span className="rounded-[3px] bg-accent px-1.5 py-0.5 text-[11px] font-bold text-white">HOÀN TẤT</span>
              <span className="text-[12px] font-normal text-gray-400">{formatBytes(result.blob.size)}</span>
            </>
          ) : status === 'loading' ? (
            <>
              {formatClock(elapsedSec)}
              <span className="rounded-[3px] bg-promo px-1.5 py-0.5 text-[11px] font-bold text-white">ĐANG XỬ LÝ</span>
            </>
          ) : status === 'error' ? (
            <span className="rounded-[3px] bg-danger px-1.5 py-0.5 text-[11px] font-bold text-white">LỖI</span>
          ) : (
            <span className="font-normal text-gray-400">Chờ dữ liệu</span>
          )}
        </p>
      </div>
    </div>
  );
}
