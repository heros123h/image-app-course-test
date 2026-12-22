export type StudioStatus = 'idle' | 'loading' | 'success' | 'error';

export type PairMode = 'tryon' | 'product' | 'free';

export type FitMode = 'cover' | 'contain';

export type ImageSlot = 'image1' | 'image2';

export interface UploadedImage {
  /** Binary actually sent to n8n (original File or optimized Blob). */
  blob: Blob;
  /** Filename sent with the multipart field. */
  name: string;
  /** Original filename chosen by the user. */
  originalName: string;
  size: number;
  mime: string;
  width: number;
  height: number;
  optimized: boolean;
  previewUrl: string;
  /** Set when the image came from the built-in accessory catalog. */
  presetId?: string;
}

export interface GenerationResult {
  objectUrl: string;
  blob: Blob;
  mimeType: string;
  durationMs: number;
}

export interface GenerationHistoryItem extends GenerationResult {
  id: string;
  createdAt: number;
  /** Own ObjectURLs (independent from the upload card previews). */
  input1Url: string;
  input2Url: string;
  input1Blob: Blob;
  input2Blob: Blob;
  input1Name: string;
  input2Name: string;
}

export interface LightboxItem {
  key: string;
  label: string;
  url: string;
  blob: Blob;
  filename: string;
}

export interface LightboxState {
  items: LightboxItem[];
  index: number;
}

export const PAIR_MODE_LABELS: Record<
  PairMode,
  { option: string; title1: string; title2: string; field1: string; field2: string }
> = {
  tryon: {
    option: 'Thử trang phục (Người + Đồ)',
    title1: 'Tải ảnh người mẫu',
    title2: 'Tải ảnh trang phục',
    field1: 'Ảnh người mẫu',
    field2: 'Ảnh trang phục',
  },
  product: {
    option: 'Ghép sản phẩm & Phối cảnh',
    title1: 'Tải ảnh sản phẩm',
    title2: 'Tải ảnh phối cảnh',
    field1: 'Ảnh sản phẩm',
    field2: 'Ảnh phối cảnh',
  },
  free: {
    option: 'Ghép 2 ảnh tự do',
    title1: 'Tải ảnh thứ nhất',
    title2: 'Tải ảnh thứ hai',
    field1: 'Ảnh gốc',
    field2: 'Ảnh tham chiếu',
  },
};
