import { ChevronDown } from 'lucide-react';
import type { StudioStatus } from '../types/studio';

interface TopBarProps {
  status: StudioStatus;
  onGuide: () => void;
}

const STATUS_TEXT: Record<StudioStatus, { label: string; dot: string }> = {
  idle: { label: 'Webhook sẵn sàng', dot: 'bg-emerald-400' },
  loading: { label: 'Đang kết nối n8n…', dot: 'bg-amber-300 animate-pulse' },
  success: { label: 'Webhook phản hồi OK', dot: 'bg-emerald-400' },
  error: { label: 'Webhook gặp lỗi', dot: 'bg-red-400' },
};

export default function TopBar({ status, onGuide }: TopBarProps) {
  const s = STATUS_TEXT[status];
  return (
    <div className="h-8 bg-topbar text-white text-[12px]">
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between px-4 md:px-6">
        <ul className="flex items-center gap-0 font-semibold uppercase tracking-tight">
          <li className="pr-2.5">Về AI Studio</li>
          <li className="hidden border-l border-white/40 px-2.5 sm:block">Virtual Try-On</li>
          <li className="hidden border-l border-white/40 px-2.5 md:block">Powered by n8n</li>
        </ul>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${s.dot}`} />
            <span className="hidden sm:inline">{s.label}</span>
          </span>
          <button type="button" onClick={onGuide} className="hidden hover:underline sm:inline">
            Hướng dẫn
          </button>
          <span className="flex items-center gap-1 font-semibold">
            <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full bg-red-600 text-[8px] text-yellow-300">
              ★
            </span>
            VN
            <ChevronDown size={12} />
          </span>
        </div>
      </div>
    </div>
  );
}
