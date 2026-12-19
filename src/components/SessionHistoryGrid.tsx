import { Download, Trash2, TrendingUp } from 'lucide-react';
import type { GenerationHistoryItem } from '../types/studio';
import { formatDuration, formatTime, mimeToLabel } from '../utils/imageHelpers';

interface SessionHistoryGridProps {
  items: GenerationHistoryItem[];
  onOpen: (item: GenerationHistoryItem) => void;
  onDownload: (item: GenerationHistoryItem) => void;
  onClear: () => void;
}

export default function SessionHistoryGrid({ items, onOpen, onDownload, onClear }: SessionHistoryGridProps) {
  return (
    <section id="history" className="scroll-mt-28 border-t border-hairline pt-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[24px] font-bold tracking-tight text-black md:text-[28px]">Bộ sưu tập vừa tạo</h2>
          <p className="mt-1 text-[14px] text-muted">Kết quả trong phiên làm việc này (không lưu khi tải lại trang)</p>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-[15px] text-gray-700">{items.length} sản phẩm</span>
          {items.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              className="flex items-center gap-2 rounded-full border border-pill px-4 py-1.5 text-[13px] font-medium transition hover:border-black"
            >
              Xóa lịch sử <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="rounded-[14px] border border-dashed border-pill bg-surface-soft/50 px-6 py-12 text-center text-[14px] text-muted">
          Chưa có ảnh nào được tạo. Kết quả sẽ xuất hiện ở đây theo dạng lưới sản phẩm.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 md:gap-x-5 lg:grid-cols-4">
          {items.map((item, idx) => (
            <article key={item.id} className="flex min-w-0 flex-col">
              <div className="group relative aspect-[3/4] overflow-hidden rounded-[14px] bg-surface/60">
                <button
                  type="button"
                  onClick={() => onOpen(item)}
                  className="h-full w-full cursor-zoom-in"
                  aria-label="Xem phóng to"
                >
                  <img
                    src={item.objectUrl}
                    alt={`Kết quả ${formatTime(item.createdAt)}`}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                    loading="lazy"
                  />
                </button>
                {idx === 0 ? (
                  <span className="absolute right-2.5 top-2.5 rounded-[4px] bg-accent px-2 py-0.5 text-[11px] font-bold text-white">
                    NEW
                  </span>
                ) : (
                  <span className="absolute right-2.5 top-2.5 flex items-center gap-1 rounded-[4px] bg-black px-2 py-0.5 text-[11px] font-bold text-white">
                    <TrendingUp size={11} /> #{items.length - idx}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => onDownload(item)}
                  className="absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-black shadow-sm transition hover:bg-black hover:text-white"
                  aria-label="Tải lại ảnh"
                  title="Tải ảnh về máy"
                >
                  <Download size={18} strokeWidth={1.75} />
                </button>
              </div>

              <div className="mt-3 flex items-center gap-2">
                {[item.input1Url, item.input2Url].map((url, i) => (
                  <span
                    key={i}
                    className={`inline-flex rounded-full p-[2px] ${i === 0 ? 'ring-[1.5px] ring-black' : ''}`}
                    title={i === 0 ? 'image1' : 'image2'}
                  >
                    <img src={url} alt={i === 0 ? 'image1' : 'image2'} className="h-6 w-10 rounded-full object-cover" />
                  </span>
                ))}
              </div>
              <p className="mt-2 truncate text-[14px] text-gray-900">Ảnh ghép AI · {formatTime(item.createdAt)}</p>
              <p className="mt-1 flex items-center gap-2 text-[14px] font-bold text-black">
                {formatDuration(item.durationMs)}
                <span className="rounded-[3px] bg-promo px-1.5 py-0.5 text-[11px] font-bold text-white">
                  {mimeToLabel(item.mimeType)}
                </span>
              </p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
