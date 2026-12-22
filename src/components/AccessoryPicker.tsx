import { Check, Loader2 } from 'lucide-react';
import type { Accessory } from '../data/accessories';

interface AccessoryPickerProps {
  items: Accessory[];
  selectedId: string | null;
  loadingId: string | null;
  disabled: boolean;
  targetLabel: string;
  onPick: (item: Accessory) => void;
}

export default function AccessoryPicker({ items, selectedId, loadingId, disabled, targetLabel, onPick }: AccessoryPickerProps) {
  if (items.length === 0) return null;

  return (
    <div className="mt-8">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[17px] font-bold text-black">Phụ kiện có sẵn</h2>
        <p className="text-[12px] text-muted">Nhấn để dùng làm {targetLabel.toLowerCase()} (image2)</p>
      </div>
      <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-4 sm:px-0 lg:grid-cols-6">
        {items.map((item) => {
          const selected = item.id === selectedId;
          const loading = item.id === loadingId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onPick(item)}
              disabled={disabled}
              aria-pressed={selected}
              title={item.label}
              className={`group flex w-[112px] shrink-0 flex-col text-left disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto`}
            >
              <span
                className={`relative block aspect-square w-full overflow-hidden rounded-[14px] border-2 bg-white transition ${
                  selected ? 'border-accent' : 'border-hairline group-hover:border-black group-disabled:group-hover:border-hairline'
                }`}
              >
                <img
                  src={item.url}
                  alt={item.label}
                  loading="lazy"
                  className="h-full w-full object-contain p-2 transition duration-300 group-hover:scale-[1.04]"
                />
                {selected && (
                  <span className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-accent text-white">
                    <Check size={14} strokeWidth={3} />
                  </span>
                )}
                {loading && (
                  <span className="absolute inset-0 flex items-center justify-center bg-white/70">
                    <Loader2 size={20} className="animate-spin text-accent" />
                  </span>
                )}
              </span>
              <span className={`mt-1.5 truncate text-[13px] ${selected ? 'font-semibold text-accent' : 'text-gray-800'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
