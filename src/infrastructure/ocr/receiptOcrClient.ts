export const SHARED_INBOX_CACHE = 'ez-life-shared-inbox';
export const SHARED_INBOX_KEY = '/shared-receipt';
export const MAX_RECEIPT_BYTES = 5 * 1024 * 1024;
export const ALLOWED_RECEIPT_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);

export function validateReceiptFile(file: Blob): void {
  if (file.size <= 0) {
    throw new Error('La imagen está vacía. Selecciona otra captura.');
  }
  if (file.size > MAX_RECEIPT_BYTES) {
    throw new Error('La imagen supera el máximo permitido de 5 MB.');
  }
  if (file.type && !ALLOWED_RECEIPT_MIME.has(file.type)) {
    throw new Error('Solo se admiten imágenes JPG, PNG o WebP.');
  }
}

/**
 * Reads and immediately deletes the ephemeral image deposited by the Service Worker
 * on `POST /share-target` (spec 018 FR-002 / FR-005). Never persists images in IndexedDB.
 */
export async function consumeSharedReceiptFromInbox(): Promise<File | null> {
  if (typeof window === 'undefined' || !('caches' in window)) return null;
  try {
    const cache = await window.caches.open(SHARED_INBOX_CACHE);
    const response = await cache.match(SHARED_INBOX_KEY);
    if (!response) return null;
    await cache.delete(SHARED_INBOX_KEY);
    const blob = await response.blob();
    if (blob.size <= 0) return null;
    const rawName = response.headers.get('X-Receipt-Name');
    const name = rawName ? decodeURIComponent(rawName) : 'comprobante.png';
    return new File([blob], name, { type: blob.type || 'image/png' });
  } catch {
    return null;
  }
}

/**
 * Runs 100% client-side Spanish OCR via a dynamically imported `tesseract.js` worker.
 * Never sends receipt images to any backend or third-party AI API.
 */
export async function extractTextFromReceiptImage(
  file: Blob,
  onProgress?: (percent: number) => void,
): Promise<string> {
  validateReceiptFile(file);
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('spa', undefined, {
    logger: (message: { status?: string; progress?: number }) => {
      if (typeof message.progress === 'number' && onProgress) {
        onProgress(Math.min(100, Math.max(0, Math.round(message.progress * 100))));
      }
    },
  });

  try {
    const { data } = await worker.recognize(file);
    return (data.text ?? '').trim();
  } finally {
    await worker.terminate();
  }
}
