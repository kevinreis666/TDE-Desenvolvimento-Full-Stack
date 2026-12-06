import { HttpErrorResponse } from '@angular/common/http';
import { ToastService } from '../services/toast.service';

export async function notifyApiError(toast: ToastService, err: HttpErrorResponse, fallback: string): Promise<void> {
  // 401, 403 e erro de rede (0) já são tratados centralmente pelo errorInterceptor
  if (err.status === 0 || err.status === 401 || err.status === 403) {
    return;
  }

  if (err.error instanceof Blob) {
    try {
      const text = await err.error.text();
      const parsed = JSON.parse(text);
      toast.error(parsed?.message || fallback);
      return;
    } catch {
      toast.error(fallback);
      return;
    }
  }

  toast.error(err.error?.message || fallback);
}

export function formatLocalDateIso(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
