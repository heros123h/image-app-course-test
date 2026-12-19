import type { GenerationResult } from '../types/studio';

import { detectImageMime, sanitizeUploadName } from '../utils/imageHelpers';

export const REQUEST_TIMEOUT_MS = 120_000;
/** Refuse absurdly large responses instead of buffering them into memory. */
export const MAX_RESPONSE_BYTES = 30 * 1024 * 1024;
const MAX_ERROR_DETAIL = 200;

export type GenerateImageResult = GenerationResult;

/**
 * Webhook URL comes from VITE_N8N_WEBHOOK_URL (.env, git-ignored).
 * Must be an absolute https:// URL (http:// is allowed only for localhost while developing).
 */
function resolveWebhookUrl(): { url: string | null; error: string | null } {
  const raw = (import.meta.env.VITE_N8N_WEBHOOK_URL ?? '').trim();
  if (!raw) {
    return {
      url: null,
      error: 'Chưa cấu hình webhook. Hãy tạo file .env từ .env.example và đặt VITE_N8N_WEBHOOK_URL, rồi khởi động lại.',
    };
  }
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return { url: null, error: 'VITE_N8N_WEBHOOK_URL không phải URL hợp lệ.' };
  }
  const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname);
  if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && isLocal)) {
    return { url: null, error: 'VITE_N8N_WEBHOOK_URL phải dùng https://.' };
  }
  if (parsed.username || parsed.password) {
    return { url: null, error: 'VITE_N8N_WEBHOOK_URL không được chứa thông tin đăng nhập.' };
  }
  return { url: parsed.toString(), error: null };
}

const WEBHOOK = resolveWebhookUrl();

/** Returns a Vietnamese configuration error, or null when the webhook URL is usable. */
export function getWebhookConfigError(): string | null {
  return WEBHOOK.error;
}

/** Collapses whitespace, drops control characters and caps length of upstream error text. */
function sanitizeDetail(text: string): string {
  // eslint-disable-next-line no-control-regex
  const clean = text.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim();
  return clean.length > MAX_ERROR_DETAIL ? `${clean.slice(0, MAX_ERROR_DETAIL)}…` : clean;
}

function extractErrorMessage(text: string): string {
  if (!text) return '';
  try {
    const json = JSON.parse(text) as { message?: unknown; error?: unknown };
    if (typeof json?.message === 'string') return sanitizeDetail(json.message);
    if (typeof json?.error === 'string') return sanitizeDetail(json.error);
  } catch {
    /* not JSON */
  }
  // Don't echo HTML error pages into the UI.
  if (/<\s*(html|!doctype|body)/i.test(text)) return '';
  return sanitizeDetail(text);
}

export async function sendImagesToWebhook(
  image1: File | Blob,
  image2: File | Blob,
  externalSignal?: AbortSignal,
  names?: { image1?: string; image2?: string }
): Promise<GenerateImageResult> {
  if (!WEBHOOK.url) {
    throw new Error(WEBHOOK.error ?? 'Chưa cấu hình webhook.');
  }
  const webhookUrl = WEBHOOK.url;
  const startTime = performance.now();
  const timeoutController = new AbortController();
  const timeoutId = window.setTimeout(() => timeoutController.abort(), REQUEST_TIMEOUT_MS);

  const onExternalAbort = () => timeoutController.abort();
  if (externalSignal?.aborted) timeoutController.abort();
  externalSignal?.addEventListener('abort', onExternalAbort);

  try {
    const formData = new FormData();
    const name1 = sanitizeUploadName(
      names?.image1 || (image1 instanceof File ? image1.name : ''),
      'image1',
      image1.type
    );
    const name2 = sanitizeUploadName(
      names?.image2 || (image2 instanceof File ? image2.name : ''),
      'image2',
      image2.type
    );
    formData.append('image1', image1, name1);
    formData.append('image2', image2, name2);

    // NOTE: no manual Content-Type header — the browser adds the multipart boundary.
    const response = await fetch(webhookUrl, {
      method: 'POST',
      body: formData,
      signal: timeoutController.signal,
      credentials: 'omit', // never send cookies to the webhook host
      referrerPolicy: 'no-referrer',
      redirect: 'error', // don't let the upload be redirected to another host
      cache: 'no-store',
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      const detail = extractErrorMessage(errText);
      throw new Error(`Webhook trả về lỗi HTTP ${response.status}${detail ? `: ${detail}` : ''}`);
    }

    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const json = (await response.json().catch(() => null)) as { message?: unknown } | null;
      const message = typeof json?.message === 'string' ? sanitizeDetail(json.message) : '';
      throw new Error(
        message
          ? `n8n trả về JSON thay vì ảnh: ${message}`
          : 'Webhook trả về JSON thay vì tệp hình ảnh nhị phân. Hãy cấu hình node "Respond to Webhook" trả về Binary File.'
      );
    }

    const declaredLength = Number(response.headers.get('content-length') || 0);
    if (declaredLength > MAX_RESPONSE_BYTES) {
      throw new Error('Ảnh trả về từ n8n quá lớn (> 30 MB).');
    }

    const buffer = await response.arrayBuffer();
    if (!buffer || buffer.byteLength === 0) {
      throw new Error('Phản hồi từ n8n rỗng (0 bytes). Hãy kiểm tra node Respond to Webhook.');
    }
    if (buffer.byteLength > MAX_RESPONSE_BYTES) {
      throw new Error('Ảnh trả về từ n8n quá lớn (> 30 MB).');
    }

    // Trust only magic bytes, never the Content-Type header: a response labelled
    // image/svg+xml or text/html must not become a same-origin blob: URL.
    const mimeType = detectImageMime(new Uint8Array(buffer.slice(0, 12)));
    if (!mimeType) {
      throw new Error('Phản hồi từ n8n không phải ảnh JPEG, PNG, WebP hoặc GIF hợp lệ.');
    }
    const blob = new Blob([buffer], { type: mimeType });
    const objectUrl = URL.createObjectURL(blob);

    return {
      objectUrl,
      blob,
      mimeType,
      durationMs: Math.round(performance.now() - startTime),
    };
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      if (externalSignal?.aborted) {
        throw new Error('Đã hủy yêu cầu tạo ảnh.');
      }
      throw new Error('Quá thời gian chờ (120 giây). Vui lòng thử lại.');
    }
    if (err instanceof TypeError) {
      throw new Error(
        'Không thể kết nối tới máy chủ n8n (lỗi mạng hoặc CORS). Hãy kiểm tra workflow đang Active và Webhook cho phép Allowed Origins.'
      );
    }
    throw err instanceof Error ? err : new Error('Không thể kết nối tới máy chủ n8n.');
  } finally {
    clearTimeout(timeoutId);
    externalSignal?.removeEventListener('abort', onExternalAbort);
  }
}
