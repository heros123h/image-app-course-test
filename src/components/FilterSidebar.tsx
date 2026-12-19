import { useState, type ReactNode } from 'react';
import { Check, ChevronDown, ChevronUp } from 'lucide-react';
import { PAIR_MODE_LABELS, type FitMode, type PairMode } from '../types/studio';

interface FilterSidebarProps {
  pairMode: PairMode;
  onPairMode: (m: PairMode) => void;
  fitMode: FitMode;
  onFitMode: (m: FitMode) => void;
  autoOptimize: boolean;
  onAutoOptimize: (v: boolean) => void;
}

function Group({ title, children, defaultOpen = true }: { title: string; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-hairline py-4 last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between text-[14px] font-semibold text-gray-500"
        aria-expanded={open}
      >
        {title}
        {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </button>
      {open && <div className="mt-3 space-y-2.5">{children}</div>}
    </div>
  );
}

function Radio({ checked, label, onClick }: { checked: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      onClick={onClick}
      className="group flex w-full items-center gap-2.5 text-left text-[15px] text-gray-900"
    >
      <span
        className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border transition ${
          checked ? 'border-black' : 'border-gray-400 group-hover:border-black'
        }`}
      >
        {checked && <span className="h-2.5 w-2.5 rounded-full bg-black" />}
      </span>
      <span className={checked ? 'font-medium' : ''}>{label}</span>
    </button>
  );
}

export default function FilterSidebar({
  pairMode,
  onPairMode,
  fitMode,
  onFitMode,
  autoOptimize,
  onAutoOptimize,
}: FilterSidebarProps) {
  return (
    <div className="w-full lg:w-[230px]">
      <Group title="Chế độ gợi ý nhãn">
        {(Object.keys(PAIR_MODE_LABELS) as PairMode[]).map((m) => (
          <Radio key={m} checked={pairMode === m} label={PAIR_MODE_LABELS[m].option} onClick={() => onPairMode(m)} />
        ))}
        <p className="pt-1 text-[12px] leading-snug text-muted">
          Chỉ đổi tiêu đề gợi ý — luôn gửi đúng khóa <code>image1</code> &amp; <code>image2</code>.
        </p>
      </Group>

      <Group title="Tỷ lệ xem trước">
        <Radio checked={fitMode === 'cover'} label="Lấp đầy khung" onClick={() => onFitMode('cover')} />
        <Radio checked={fitMode === 'contain'} label="Hiển thị toàn bộ ảnh" onClick={() => onFitMode('contain')} />
      </Group>

      <Group title="Tối ưu hóa gửi tệp">
        <button
          type="button"
          role="checkbox"
          aria-checked={autoOptimize}
          onClick={() => onAutoOptimize(!autoOptimize)}
          className="group flex w-full items-start gap-2.5 text-left text-[15px] text-gray-900"
        >
          <span
            className={`mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[4px] border transition ${
              autoOptimize ? 'border-black bg-black text-white' : 'border-gray-400 group-hover:border-black'
            }`}
          >
            {autoOptimize && <Check size={13} strokeWidth={3} />}
          </span>
          <span>Tự động tối ưu ảnh lớn (&gt; 2048px sang JPEG)</span>
        </button>
      </Group>

      <Group title="Quy chuẩn ảnh">
        <ul className="space-y-1.5 text-[14px] text-gray-700">
          <li>• Rõ nét, đủ sáng, chủ thể ở giữa</li>
          <li>• Định dạng JPEG / WebP / PNG</li>
          <li>• Dung lượng tối đa 10 MB</li>
          <li>• Ảnh người mẫu nên đứng thẳng, toàn thân hoặc nửa thân</li>
          <li>• Ảnh trang phục nên trên nền trơn</li>
        </ul>
      </Group>
    </div>
  );
}
