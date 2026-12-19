import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, Download, X } from 'lucide-react';
import type { LightboxState } from '../types/studio';
import { downloadBlob } from '../utils/imageHelpers';

interface LightboxModalProps {
  state: LightboxState;
  onClose: () => void;
  onIndex: (index: number) => void;
}

export default function LightboxModal({ state, onClose, onIndex }: LightboxModalProps) {
  const { items, index } = state;
  const current = items[index];
  const count = items.length;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && count > 1) onIndex((index + 1) % count);
      if (e.key === 'ArrowLeft' && count > 1) onIndex((index - 1 + count) % count);
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [index, count, onClose, onIndex]);

  if (!current) return null;

  const navBtn =
    'absolute top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-black shadow transition hover:bg-white sm:flex';

  return (
    <div
      className="fixed inset-0 z-50 flex animate-fade-in flex-col bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Xem ảnh phóng to"
      onClick={onClose}
    >
      <div className="flex items-center justify-between px-4 py-3 text-white md:px-6" onClick={(e) => e.stopPropagation()}>
        <p className="text-[14px] font-semibold">
          {current.label}
          {count > 1 && <span className="ml-2 font-normal text-white/60">{index + 1} / {count}</span>}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => downloadBlob(current.blob, current.filename)}
            className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[13px] font-bold text-black transition hover:bg-accent hover:text-white"
          >
            <Download size={16} /> Tải xuống
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 transition hover:bg-white/30"
            aria-label="Đóng"
          >
            <X size={20} />
          </button>
        </div>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 md:px-20">
        <img
          key={current.key}
          src={current.url}
          alt={current.label}
          className="max-h-full max-w-full animate-fade-in rounded-[14px] object-contain shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        />
        {count > 1 && (
          <>
            <button
              type="button"
              className={`${navBtn} left-6`}
              onClick={(e) => {
                e.stopPropagation();
                onIndex((index - 1 + count) % count);
              }}
              aria-label="Ảnh trước"
            >
              <ChevronLeft size={22} />
            </button>
            <button
              type="button"
              className={`${navBtn} right-6`}
              onClick={(e) => {
                e.stopPropagation();
                onIndex((index + 1) % count);
              }}
              aria-label="Ảnh sau"
            >
              <ChevronRight size={22} />
            </button>
          </>
        )}
      </div>

      {count > 1 && (
        <div className="flex justify-center gap-3 px-4 py-4" onClick={(e) => e.stopPropagation()}>
          {items.map((item, i) => (
            <button
              key={item.key}
              type="button"
              onClick={() => onIndex(i)}
              className={`flex flex-col items-center gap-1.5 rounded-[10px] p-1 transition ${
                i === index ? 'bg-white/15 ring-2 ring-white' : 'opacity-60 hover:opacity-100'
              }`}
            >
              <img src={item.url} alt={item.label} className="aspect-[3/4] w-14 rounded-[8px] object-cover md:w-16" />
              <span className="max-w-[5rem] truncate text-[11px] font-semibold text-white">{item.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
