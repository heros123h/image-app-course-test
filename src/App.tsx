import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeftRight, ArrowRight, Download, Info, RotateCcw, SlidersHorizontal, Trash2, X } from 'lucide-react';
import TopBar from './components/TopBar';
import Header from './components/Header';
import FilterSidebar from './components/FilterSidebar';
import ImageUploadCard from './components/ImageUploadCard';
import ResultCard from './components/ResultCard';
import SessionHistoryGrid from './components/SessionHistoryGrid';
import LightboxModal from './components/LightboxModal';
import AccessoryPicker from './components/AccessoryPicker';
import { ACCESSORIES, type Accessory } from './data/accessories';
import { getWebhookConfigError, sendImagesToWebhook } from './services/n8nService';

const WEBHOOK_CONFIG_ERROR = getWebhookConfigError();
import {
  downloadBlob,
  getClipboardImage,
  mimeToExt,
  normalizeImage,
  resultFilename,
  validateImageFile,
} from './utils/imageHelpers';
import {
  PAIR_MODE_LABELS,
  type FitMode,
  type GenerationHistoryItem,
  type ImageSlot,
  type LightboxItem,
  type LightboxState,
  type PairMode,
  type StudioStatus,
  type UploadedImage,
} from './types/studio';

type Images = Record<ImageSlot, UploadedImage | null>;

const EMPTY_IMAGES: Images = { image1: null, image2: null };

function revokeHistoryItem(item: GenerationHistoryItem) {
  URL.revokeObjectURL(item.objectUrl);
  URL.revokeObjectURL(item.input1Url);
  URL.revokeObjectURL(item.input2Url);
}

interface AppProps {
  userName: string;
  onSignOut: () => void | Promise<void>;
}

export default function App({ userName, onSignOut }: AppProps) {
  const [images, setImages] = useState<Images>(EMPTY_IMAGES);
  const [processing, setProcessing] = useState<Record<ImageSlot, boolean>>({ image1: false, image2: false });
  const [status, setStatus] = useState<StudioStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<GenerationHistoryItem[]>([]);
  const [resultId, setResultId] = useState<string | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [loadingAccessory, setLoadingAccessory] = useState<string | null>(null);

  const [pairMode, setPairMode] = useState<PairMode>('tryon');
  const [fitMode, setFitMode] = useState<FitMode>('cover');
  const [autoOptimize, setAutoOptimize] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window === 'undefined' ? true : window.innerWidth >= 1024
  );
  const [lightbox, setLightbox] = useState<LightboxState | null>(null);

  const imagesRef = useRef(images);
  const historyRef = useRef(history);
  const abortRef = useRef<AbortController | null>(null);
  const studioRef = useRef<HTMLElement>(null);

  useEffect(() => {
    imagesRef.current = images;
  }, [images]);
  useEffect(() => {
    historyRef.current = history;
  }, [history]);

  // Revoke every ObjectURL when the app unmounts.
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      Object.values(imagesRef.current).forEach((img) => img && URL.revokeObjectURL(img.previewUrl));
      historyRef.current.forEach(revokeHistoryItem);
    };
  }, []);

  // Live seconds counter while waiting for n8n.
  useEffect(() => {
    if (status !== 'loading') return;
    const start = Date.now();
    setElapsedSec(0);
    const id = window.setInterval(() => setElapsedSec(Math.floor((Date.now() - start) / 1000)), 250);
    return () => window.clearInterval(id);
  }, [status]);

  // Auto-hide notices.
  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => setNotice(null), 4500);
    return () => window.clearTimeout(id);
  }, [notice]);

  const result = history.find((h) => h.id === resultId) ?? null;
  const labels = PAIR_MODE_LABELS[pairMode];
  const isLoading = status === 'loading';
  const canGenerate =
    !WEBHOOK_CONFIG_ERROR &&
    Boolean(images.image1 && images.image2) &&
    !isLoading &&
    !processing.image1 &&
    !processing.image2;

  // ---------- Image inputs ----------
  const setSlot = useCallback((slot: ImageSlot, next: UploadedImage | null) => {
    const prev = imagesRef.current[slot];
    if (prev && prev.previewUrl !== next?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
    const updated = { ...imagesRef.current, [slot]: next };
    imagesRef.current = updated;
    setImages(updated);
  }, []);

  const handleFile = useCallback(
    async (slot: ImageSlot, file: File, presetId?: string) => {
      const validation = validateImageFile(file, autoOptimize);
      if (validation) {
        setNotice(validation);
        return;
      }
      setProcessing((p) => ({ ...p, [slot]: true }));
      try {
        const normalized = await normalizeImage(file, autoOptimize);
        const previewUrl = URL.createObjectURL(normalized.blob);
        setSlot(slot, {
          blob: normalized.blob,
          name: normalized.name,
          originalName: file.name || normalized.name,
          size: normalized.blob.size,
          mime: normalized.mime,
          width: normalized.width,
          height: normalized.height,
          optimized: normalized.optimized,
          previewUrl,
          presetId,
        });
      } catch (err) {
        setNotice(err instanceof Error ? err.message : 'Không thể đọc ảnh.');
      } finally {
        setProcessing((p) => ({ ...p, [slot]: false }));
      }
    },
    [autoOptimize, setSlot]
  );

  // Built-in accessory → image2 (goes through the same validation/normalization as an upload).
  const pickAccessory = async (item: Accessory) => {
    if (status === 'loading' || loadingAccessory) return;
    if (imagesRef.current.image2?.presetId === item.id) return;
    setLoadingAccessory(item.id);
    try {
      const res = await fetch(item.url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      await handleFile('image2', new File([blob], item.filename, { type: blob.type }), item.id);
    } catch {
      setNotice(`Không tải được phụ kiện "${item.label}". Vui lòng thử lại.`);
    } finally {
      setLoadingAccessory(null);
    }
  };

  // Global Ctrl+V → first empty slot (cards handle focused paste themselves).
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if (e.defaultPrevented || status === 'loading') return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      const file = getClipboardImage(e);
      if (!file) return;
      e.preventDefault();
      const current = imagesRef.current;
      const slot: ImageSlot | null = !current.image1 ? 'image1' : !current.image2 ? 'image2' : null;
      if (!slot) {
        setNotice('Cả 2 ô đã có ảnh — hãy nhấn vào một ô rồi dán (Ctrl+V) để thay ảnh đó.');
        return;
      }
      void handleFile(slot, file);
      setNotice(`Đã dán ảnh vào ${slot}.`);
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [handleFile, status]);

  const swapImages = () => {
    const updated = { image1: imagesRef.current.image2, image2: imagesRef.current.image1 };
    imagesRef.current = updated;
    setImages(updated);
  };

  const clearInputs = () => {
    setSlot('image1', null);
    setSlot('image2', null);
  };

  const resetResultCard = () => {
    setResultId(null);
    setError(null);
    setStatus('idle');
  };

  const clearAll = () => {
    abortRef.current?.abort();
    clearInputs();
    resetResultCard();
  };

  const clearHistory = () => {
    historyRef.current.forEach(revokeHistoryItem);
    historyRef.current = [];
    setHistory([]);
    setResultId(null);
    setLightbox(null);
    if (status === 'success') setStatus('idle');
  };

  const resetSession = () => {
    clearAll();
    clearHistory();
    setStatus('idle');
  };

  // ---------- Generation ----------
  const generate = async () => {
    const { image1, image2 } = imagesRef.current;
    if (!image1 || !image2 || status === 'loading') return;

    const controller = new AbortController();
    abortRef.current = controller;
    setError(null);
    setStatus('loading');

    try {
      const res = await sendImagesToWebhook(image1.blob, image2.blob, controller.signal, {
        image1: image1.name,
        image2: image2.name,
      });
      const item: GenerationHistoryItem = {
        ...res,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        createdAt: Date.now(),
        input1Url: URL.createObjectURL(image1.blob),
        input2Url: URL.createObjectURL(image2.blob),
        input1Blob: image1.blob,
        input2Blob: image2.blob,
        input1Name: image1.name,
        input2Name: image2.name,
      };
      const nextHistory = [item, ...historyRef.current];
      historyRef.current = nextHistory;
      setHistory(nextHistory);
      setResultId(item.id);
      setStatus('success');
    } catch (err) {
      if (controller.signal.aborted && abortRef.current !== controller) return; // superseded
      const message = err instanceof Error ? err.message : 'Đã xảy ra lỗi không xác định.';
      if (controller.signal.aborted && message === 'Đã hủy yêu cầu tạo ảnh.') {
        setStatus('idle');
        setNotice(message);
      } else {
        setError(message);
        setStatus('error');
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
    }
  };

  const cancel = () => abortRef.current?.abort();

  // ---------- Lightbox & download ----------
  const downloadHistoryItem = (item: GenerationHistoryItem) =>
    downloadBlob(item.blob, resultFilename(item.mimeType, item.createdAt));

  const historyLightboxItems = (item: GenerationHistoryItem): LightboxItem[] => [
    { key: `${item.id}-1`, label: 'Ảnh đầu vào (image1)', url: item.input1Url, blob: item.input1Blob, filename: item.input1Name },
    { key: `${item.id}-2`, label: 'Ảnh đầu vào (image2)', url: item.input2Url, blob: item.input2Blob, filename: item.input2Name },
    {
      key: `${item.id}-r`,
      label: 'Ảnh kết quả AI',
      url: item.objectUrl,
      blob: item.blob,
      filename: resultFilename(item.mimeType, item.createdAt),
    },
  ];

  const openStudioLightbox = (focus: 'image1' | 'image2' | 'result') => {
    const items: LightboxItem[] = [];
    const { image1, image2 } = images;
    if (image1)
      items.push({
        key: 'cur-1',
        label: `${labels.field1} (image1)`,
        url: image1.previewUrl,
        blob: image1.blob,
        filename: image1.name || `image1.${mimeToExt(image1.mime)}`,
      });
    if (image2)
      items.push({
        key: 'cur-2',
        label: `${labels.field2} (image2)`,
        url: image2.previewUrl,
        blob: image2.blob,
        filename: image2.name || `image2.${mimeToExt(image2.mime)}`,
      });
    if (result && status === 'success')
      items.push({
        key: 'cur-r',
        label: 'Ảnh kết quả AI',
        url: result.objectUrl,
        blob: result.blob,
        filename: resultFilename(result.mimeType, result.createdAt),
      });
    const keyMap = { image1: 'cur-1', image2: 'cur-2', result: 'cur-r' } as const;
    const index = Math.max(0, items.findIndex((i) => i.key === keyMap[focus]));
    if (items.length) setLightbox({ items, index });
  };

  const zoomLatest = () => {
    if (result && status === 'success') openStudioLightbox('result');
    else if (history[0]) setLightbox({ items: historyLightboxItems(history[0]), index: 2 });
  };

  const scrollToHistory = () => document.getElementById('history')?.scrollIntoView({ behavior: 'smooth' });

  const openGuide = () => {
    setSidebarOpen(true);
    studioRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const closeLightbox = useCallback(() => setLightbox(null), []);
  const setLightboxIndex = useCallback(
    (index: number) => setLightbox((lb) => (lb ? { ...lb, index } : lb)),
    []
  );

  const pill =
    'flex items-center gap-2 rounded-full border border-pill bg-white px-4 py-1.5 text-[13px] font-medium transition hover:border-black disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-pill';

  const statusLabel: Record<StudioStatus, string> = {
    idle: 'Sẵn sàng',
    loading: 'Đang xử lý',
    success: 'Hoàn tất',
    error: 'Lỗi',
  };

  return (
    <div className="min-h-screen bg-white">
      <TopBar status={status} onGuide={openGuide} />
      <Header
        historyCount={history.length}
        canZoom={history.length > 0}
        onZoomLatest={zoomLatest}
        onReset={resetSession}
        onGoHistory={scrollToHistory}
        onGuide={openGuide}
        userName={userName}
        onSignOut={onSignOut}
      />

      <main id="studio" ref={studioRef} className="mx-auto max-w-[1440px] scroll-mt-28 px-4 pb-20 md:px-6">
        <h1 className="mb-4 mt-6 text-[30px] font-bold tracking-tight text-black md:text-[36px]">Phòng thử đồ AI</h1>

        {/* Pill control bar */}
        <div className="flex flex-col gap-3 border-b border-hairline pb-4 md:flex-row md:items-center md:justify-between">
          <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
            <span className="mr-2 shrink-0 text-[15px] text-gray-700">Bộ công cụ</span>
            <button type="button" className={`${pill} shrink-0`} onClick={() => setSidebarOpen((o) => !o)}>
              {sidebarOpen ? 'Ẩn hướng dẫn' : 'Hiện hướng dẫn'}
              <SlidersHorizontal size={14} />
            </button>
            <button
              type="button"
              className={`${pill} shrink-0`}
              onClick={swapImages}
              disabled={isLoading || (!images.image1 && !images.image2)}
            >
              Đổi vị trí 2 ảnh <ArrowLeftRight size={14} />
            </button>
            <button
              type="button"
              className={`${pill} shrink-0`}
              onClick={clearAll}
              disabled={!images.image1 && !images.image2 && status !== 'error' && !result}
            >
              Xóa tất cả <Trash2 size={14} />
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[14px] md:text-[15px]">
            <span className="text-gray-700">{history.length} kết quả</span>
            <span className="text-gray-700">
              Trạng thái:{' '}
              <b className={status === 'error' ? 'text-danger' : status === 'loading' ? 'text-promo' : 'text-black'}>
                {statusLabel[status]}
              </b>
            </span>
            <span className="font-semibold text-accent">Chế độ: Ghép ảnh nhị phân ↑↓</span>
          </div>
        </div>

        {WEBHOOK_CONFIG_ERROR && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-[13px] text-danger"
          >
            <Info size={16} className="mt-0.5 shrink-0" />
            <span>{WEBHOOK_CONFIG_ERROR}</span>
          </div>
        )}

        {notice && (
          <div className="mt-4 flex animate-fade-in items-start gap-2 rounded-[10px] border border-accent/30 bg-accent/5 px-4 py-2.5 text-[13px] text-gray-800">
            <Info size={16} className="mt-0.5 shrink-0 text-accent" />
            <span className="flex-1">{notice}</span>
            <button type="button" onClick={() => setNotice(null)} aria-label="Đóng thông báo" className="text-gray-500 hover:text-black">
              <X size={16} />
            </button>
          </div>
        )}

        <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:gap-8">
          {/* Collapsible sidebar */}
          <aside
            className={`shrink-0 overflow-hidden transition-all duration-300 ease-out ${
              sidebarOpen
                ? 'max-h-[1400px] opacity-100 lg:w-[230px]'
                : 'max-h-0 opacity-0 lg:max-h-none lg:w-0'
            }`}
            aria-hidden={!sidebarOpen}
          >
            <FilterSidebar
              pairMode={pairMode}
              onPairMode={setPairMode}
              fitMode={fitMode}
              onFitMode={setFitMode}
              autoOptimize={autoOptimize}
              onAutoOptimize={setAutoOptimize}
            />
          </aside>

          {/* Cards + action bar */}
          <section className="min-w-0 flex-1">
            <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 md:gap-x-5">
              <ImageUploadCard
                slotLabel="IMAGE 1"
                fieldKey="image1"
                title={labels.title1}
                fieldName={labels.field1}
                image={images.image1}
                processing={processing.image1}
                fitMode={fitMode}
                disabled={isLoading}
                onFile={(f) => void handleFile('image1', f)}
                onClear={() => setSlot('image1', null)}
                onPreview={() => openStudioLightbox('image1')}
              />
              <ImageUploadCard
                slotLabel="IMAGE 2"
                fieldKey="image2"
                title={labels.title2}
                fieldName={labels.field2}
                image={images.image2}
                processing={processing.image2}
                fitMode={fitMode}
                disabled={isLoading}
                onFile={(f) => void handleFile('image2', f)}
                onClear={() => setSlot('image2', null)}
                onPreview={() => openStudioLightbox('image2')}
              />
              <div className="col-span-2 mx-auto w-full max-w-[280px] sm:col-span-1 sm:max-w-none">
                <ResultCard
                  status={status}
                  result={result}
                  error={error}
                  elapsedSec={elapsedSec}
                  fitMode={fitMode}
                  onCancel={cancel}
                  onRetry={() => void generate()}
                  onPreview={() => openStudioLightbox('result')}
                  onDownload={() => result && downloadHistoryItem(result)}
                />
              </div>
            </div>

            <AccessoryPicker
              items={ACCESSORIES}
              selectedId={images.image2?.presetId ?? null}
              loadingId={loadingAccessory}
              disabled={isLoading || processing.image2 || loadingAccessory !== null}
              targetLabel={labels.field2}
              onPick={(item) => void pickAccessory(item)}
            />

            {/* Action bar */}
            <div className="mt-10 flex flex-col items-stretch justify-center gap-3 rounded-[14px] bg-surface-soft/70 px-4 py-6 sm:flex-row sm:items-center sm:flex-wrap">
              <button
                type="button"
                onClick={() => void generate()}
                disabled={!canGenerate}
                className="flex items-center justify-center gap-2 rounded-full bg-black px-10 py-4 text-[14px] font-bold tracking-wide text-white shadow-sm transition-all hover:bg-accent disabled:cursor-not-allowed disabled:bg-gray-300"
              >
                {isLoading ? 'ĐANG TẠO HÌNH ẢNH…' : 'TẠO HÌNH ẢNH NGAY'}
                <ArrowRight size={18} />
              </button>
              {isLoading ? (
                <button
                  type="button"
                  onClick={cancel}
                  className="rounded-full border border-pill bg-white px-7 py-3.5 text-[14px] font-bold transition hover:border-black"
                >
                  Hủy xử lý
                </button>
              ) : (
                <button
                  type="button"
                  onClick={resetResultCard}
                  disabled={status === 'idle'}
                  className="flex items-center justify-center gap-2 rounded-full border border-pill bg-white px-7 py-3.5 text-[14px] font-bold transition hover:border-black disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-pill"
                >
                  <RotateCcw size={16} /> Làm mới
                </button>
              )}
              {status === 'success' && result && (
                <button
                  type="button"
                  onClick={() => downloadHistoryItem(result)}
                  className="flex items-center justify-center gap-2 rounded-full border-2 border-black bg-white px-7 py-3.5 font-bold text-black transition-all hover:bg-black hover:text-white"
                >
                  <Download size={18} /> Tải ảnh kết quả
                </button>
              )}
              {!canGenerate && !isLoading && (
                <p className="w-full text-center text-[12px] text-muted">
                  {WEBHOOK_CONFIG_ERROR
                    ? 'Chưa cấu hình webhook (xem cảnh báo phía trên).'
                    : !images.image1 || !images.image2
                    ? 'Cần tải đủ ảnh image1 và image2 để bắt đầu.'
                    : 'Đang chuẩn bị ảnh…'}
                </p>
              )}
            </div>
          </section>
        </div>

        <div className="mt-16">
          <SessionHistoryGrid
            items={history}
            onOpen={(item) => setLightbox({ items: historyLightboxItems(item), index: 2 })}
            onDownload={downloadHistoryItem}
            onClear={clearHistory}
          />
        </div>
      </main>

      <footer className="border-t border-hairline py-6 text-center text-[12px] text-muted">
        COOLFIT AI Studio · Ghép ảnh qua n8n Cloud Webhook · Ảnh chỉ lưu trong phiên trình duyệt
      </footer>

      {lightbox && <LightboxModal state={lightbox} onClose={closeLightbox} onIndex={setLightboxIndex} />}
    </div>
  );
}
