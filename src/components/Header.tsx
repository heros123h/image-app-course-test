import { Images, LogOut, RotateCcw, ZoomIn } from 'lucide-react';

interface HeaderProps {
  historyCount: number;
  canZoom: boolean;
  onZoomLatest: () => void;
  onReset: () => void;
  onGoHistory: () => void;
  onGuide: () => void;
  userName: string;
  onSignOut: () => void | Promise<void>;
}

export function Logo() {
  return (
    <a href="#" className="flex flex-col items-start leading-none" aria-label="COOLFIT Studio">
      <svg width="34" height="26" viewBox="0 0 34 26" aria-hidden="true" className="ml-3">
        <path d="M6 23 L26 3" stroke="#000" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M4 11 H22" stroke="#000" strokeWidth="4.5" strokeLinecap="round" />
      </svg>
      <span className="mt-1 flex items-center text-[15px] font-extrabold tracking-tight">
        COOL
        <span className="ml-0.5 rounded-[2px] bg-black px-1 text-white">FIT</span>
      </span>
    </a>
  );
}

const iconBtn =
  'relative inline-flex h-10 w-10 items-center justify-center rounded-full text-black transition hover:bg-surface-soft disabled:opacity-30 disabled:hover:bg-transparent';

export default function Header({
  historyCount,
  canZoom,
  onZoomLatest,
  onReset,
  onGoHistory,
  onGuide,
  userName,
  onSignOut,
}: HeaderProps) {
  const navItem =
    'relative flex h-full shrink-0 items-center px-3 lg:px-5 text-[13px] font-bold uppercase tracking-wide whitespace-nowrap';
  return (
    <header className="sticky top-0 z-30 border-b border-hairline bg-white">
      <div className="mx-auto flex h-[68px] max-w-[1440px] items-center justify-between gap-4 px-4 md:px-6">
        <Logo />

        <nav className="no-scrollbar hidden h-full flex-1 items-stretch justify-center overflow-x-auto md:flex">
          <span className={`${navItem} text-accent`}>AI Fusion '26</span>
          <a href="#studio" className={`${navItem} text-black`}>
            Phòng thử đồ
            <span className="absolute inset-x-0 bottom-0 h-[2.5px] bg-black" />
          </a>
          <button type="button" onClick={onGoHistory} className={`${navItem} text-black hover:text-accent`}>
            Bộ sưu tập vừa tạo
          </button>
          <button type="button" onClick={onGuide} className={`${navItem} text-black hover:text-accent`}>
            Hướng dẫn
          </button>
        </nav>

        <div className="flex items-center gap-1">
          <button
            type="button"
            className={iconBtn}
            onClick={onZoomLatest}
            disabled={!canZoom}
            title="Xem phóng to ảnh gần nhất"
            aria-label="Xem phóng to ảnh gần nhất"
          >
            <ZoomIn size={20} strokeWidth={1.75} />
          </button>
          <button type="button" className={iconBtn} onClick={onReset} title="Đặt lại phiên" aria-label="Đặt lại phiên">
            <RotateCcw size={20} strokeWidth={1.75} />
          </button>
          <button
            type="button"
            className={iconBtn}
            onClick={onGoHistory}
            title="Ảnh đã tạo trong phiên"
            aria-label={`${historyCount} ảnh đã tạo`}
          >
            <Images size={20} strokeWidth={1.75} />
            <span className="absolute right-0.5 top-0.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-black px-1 text-[10px] font-bold text-white">
              {historyCount}
            </span>
          </button>
          <span
            className="ml-2 hidden max-w-[160px] truncate text-[13px] font-semibold text-black lg:inline"
            title={userName}
          >
            Xin chào, {userName}
          </span>
          <button
            type="button"
            className={iconBtn}
            onClick={() => void onSignOut()}
            title={`Đăng xuất (${userName})`}
            aria-label="Đăng xuất"
          >
            <LogOut size={20} strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* Mobile nav */}
      <nav className="no-scrollbar flex h-11 items-stretch overflow-x-auto border-t border-hairline px-1 md:hidden">
        <span className={`${navItem} text-accent`}>AI Fusion '26</span>
        <a href="#studio" className={`${navItem} text-black`}>
          Phòng thử đồ
          <span className="absolute inset-x-3 bottom-0 h-[2.5px] bg-black" />
        </a>
        <button type="button" onClick={onGoHistory} className={`${navItem} text-black`}>
          Bộ sưu tập vừa tạo
        </button>
        <button type="button" onClick={onGuide} className={`${navItem} text-black`}>
          Hướng dẫn
        </button>
      </nav>
    </header>
  );
}
