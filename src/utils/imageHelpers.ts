export const ACCEPTED_MIME = ['image/jpeg', 'image/webp', 'image/png'] as const;
export const ACCEPT_ATTR = 'image/jpeg,image/webp,image/png,.jpg,.jpeg,.webp,.png';
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_EDGE_PX = 2048;
/** Guards against decompression bombs (tiny files that decode to huge bitmaps). */
export const MAX_PIXELS = 80_000_000;
const JPEG_QUALITY = 0.92;

export function isAcceptedMime(mime: string): boolean {
  return (ACCEPTED_MIME as readonly string[]).includes(mime);
}

/**
 * Detects a raster image type from its magic bytes. Returns null for anything else
 * (SVG, HTML, unknown), so a declared Content-Type or file extension is never trusted.
 */
export function detectImageMime(bytes: Uint8Array): string | null {
  if (bytes.length < 4) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'image/png';
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) {
    return 'image/webp';
  }
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) return 'image/gif';
  if (bytes[0] === 0x42 && bytes[1] === 0x4d) return 'image/bmp';
  return null;
}

/** Reads the first bytes of a Blob and returns its real image type, or null. */
export async function sniffImageMime(blob: Blob): Promise<string | null> {
  const head = await blob.slice(0, 12).arrayBuffer();
  return detectImageMime(new Uint8Array(head));
}

/**
 * Makes a filename safe to send in multipart form data: strips any path,
 * control and reserved characters, caps length and forces an extension matching the type.
 */
export function sanitizeUploadName(name: string, fallbackBase: string, mime: string): string {
  const baseOnly = (name.split(/[\\/]/).pop() ?? '').normalize('NFC');
  const dot = baseOnly.lastIndexOf('.');
  const stem = (dot > 0 ? baseOnly.slice(0, dot) : baseOnly)
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f"<>:|?*\\/;]+/g, '')
    .replace(/\s+/g, '_')
    .replace(/^\.+/, '')
    .slice(0, 80);
  return `${stem || fallbackBase}.${mimeToExt(mime)}`;
}

/**
 * Quick pre-check from the browser-reported type and size. The real format check
 * happens in normalizeImage, which reads the file's magic bytes.
 * Returns a Vietnamese error message, or null when the file is acceptable.
 */
export function validateImageFile(file: File, autoOptimize: boolean): string | null {
  const shortName = truncateFilename(file.name || 'tệp', 40);
  if (file.size === 0) {
    return `Tệp "${shortName}" rỗng.`;
  }
  // An empty type (no/unknown extension) is allowed through to the byte check.
  if (file.type && !file.type.startsWith('image/')) {
    return `Tệp "${shortName}" không phải hình ảnh. Vui lòng chọn JPEG, WebP hoặc PNG.`;
  }
  if (file.type && !isAcceptedMime(file.type) && !autoOptimize) {
    return `Định dạng ${file.type} chưa được hỗ trợ. Hãy bật "Tự động tối ưu ảnh" hoặc chọn JPEG/WebP/PNG.`;
  }
  if (file.size > MAX_FILE_BYTES && !autoOptimize) {
    return `Ảnh "${shortName}" vượt quá 10 MB. Hãy bật "Tự động tối ưu ảnh" hoặc chọn ảnh nhỏ hơn.`;
  }
  if (file.size > 50 * 1024 * 1024) {
    return `Ảnh "${shortName}" quá lớn (> 50 MB).`;
  }
  return null;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatDuration(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`;
}

export function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function mimeToExt(mime: string): string {
  switch (mime) {
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    case 'image/gif':
      return 'gif';
    default:
      return 'jpg';
  }
}

export function mimeToLabel(mime: string): string {
  switch (mime) {
    case 'image/png':
      return 'PNG';
    case 'image/webp':
      return 'WEBP';
    case 'image/gif':
      return 'GIF';
    case 'image/jpeg':
      return 'JPEG';
    default:
      return mime.replace('image/', '').toUpperCase() || 'ẢNH';
  }
}

export function truncateFilename(name: string, max = 22): string {
  if (name.length <= max) return name;
  const dot = name.lastIndexOf('.');
  const ext = dot > 0 ? name.slice(dot) : '';
  return `${name.slice(0, max - ext.length - 1)}…${ext}`;
}

function replaceExt(name: string, ext: string): string {
  const dot = name.lastIndexOf('.');
  const base = dot > 0 ? name.slice(0, dot) : name || 'image';
  return `${base}.${ext}`;
}

function loadImageElement(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Không thể đọc dữ liệu hình ảnh. Tệp có thể bị hỏng.'));
    };
    img.src = url;
  });
}

export interface NormalizedImage {
  blob: Blob;
  name: string;
  mime: string;
  width: number;
  height: number;
  optimized: boolean;
}

/**
 * Keeps valid JPEG/WebP/PNG files (<= 10MB, <= 2048px) as the original binary.
 * Otherwise (when autoOptimize is on) re-encodes through <canvas> to JPEG 0.92,
 * scaling the long edge down to 2048px.
 */
export async function normalizeImage(file: File, autoOptimize: boolean): Promise<NormalizedImage> {
  // The browser's file.type comes from the extension; check the actual bytes instead.
  const realMime = await sniffImageMime(file);
  if (!realMime) {
    throw new Error(`Tệp "${truncateFilename(file.name)}" không phải ảnh JPEG, WebP hoặc PNG hợp lệ.`);
  }
  if (!isAcceptedMime(realMime) && !autoOptimize) {
    throw new Error(
      `Ảnh có định dạng ${mimeToLabel(realMime)} chưa được hỗ trợ. Hãy bật "Tự động tối ưu ảnh" hoặc chọn JPEG/WebP/PNG.`
    );
  }
  if (realMime !== file.type) {
    file = new File([file], file.name, { type: realMime });
  }
  const img = await loadImageElement(file);
  const width = img.naturalWidth;
  const height = img.naturalHeight;
  if (!width || !height) {
    throw new Error('Không đọc được kích thước ảnh. Tệp có thể bị hỏng.');
  }
  if (width * height > MAX_PIXELS) {
    throw new Error(`Ảnh quá lớn (${width}×${height}). Giới hạn khoảng 80 megapixel.`);
  }
  const longEdge = Math.max(width, height);
  const originalName = file.name || 'image.jpg';

  const needsOptimize =
    autoOptimize && (longEdge > MAX_EDGE_PX || !isAcceptedMime(file.type) || file.size > MAX_FILE_BYTES);

  const original = file;
  const keepOriginal = (): NormalizedImage => {
    // Canvas unavailable: only fall back to the original if it is a format n8n accepts.
    if (!isAcceptedMime(original.type)) {
      throw new Error('Trình duyệt không chuyển đổi được ảnh này. Hãy chọn ảnh JPEG, WebP hoặc PNG.');
    }
    return { blob: original, name: originalName, mime: original.type, width, height, optimized: false };
  };

  if (!needsOptimize) return keepOriginal();

  const scale = longEdge > MAX_EDGE_PX ? MAX_EDGE_PX / longEdge : 1;
  const targetW = Math.max(1, Math.round(width * scale));
  const targetH = Math.max(1, Math.round(height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return keepOriginal();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, targetW, targetH);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY)
  );
  if (!blob) return keepOriginal();
  return {
    blob,
    name: replaceExt(originalName, 'jpg'),
    mime: 'image/jpeg',
    width: targetW,
    height: targetH,
    optimized: true,
  };
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function resultFilename(mime: string, timestamp: number): string {
  const d = new Date(timestamp);
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(
    d.getMinutes()
  )}${pad(d.getSeconds())}`;
  return `coolfit-ai-result-${stamp}.${mimeToExt(mime)}`;
}

export function getClipboardImage(event: ClipboardEvent): File | null {
  const items = event.clipboardData?.items;
  if (!items) return null;
  for (const item of Array.from(items)) {
    if (item.kind === 'file' && item.type.startsWith('image/')) {
      const file = item.getAsFile();
      if (file) {
        const name = file.name && file.name !== 'image.png' ? file.name : `pasted-${Date.now()}.${mimeToExt(file.type)}`;
        return new File([file], name, { type: file.type });
      }
    }
  }
  return null;
}
