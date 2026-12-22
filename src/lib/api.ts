// Lightweight API client storing auth bearer token in JS memory (never localStorage)
let memoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  memoryToken = token;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

const GUEST_DESIGN_TOKEN_KEY = 'fellow_guest_design_token';

/**
 * Opaque random identifier letting anonymous customers save, rename, duplicate,
 * and delete their custom designs before signing in. Never grants account auth.
 */
export function getGuestDesignToken(): string {
  try {
    const existing = window.localStorage.getItem(GUEST_DESIGN_TOKEN_KEY);
    if (existing && existing.length >= 16) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `guest-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
    window.localStorage.setItem(GUEST_DESIGN_TOKEN_KEY, generated);
    return generated;
  } catch {
    return `guest-session-${Math.random().toString(36).slice(2, 14)}`;
  }
}

export async function apiRequest<T = unknown>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (memoryToken) {
    headers.set('Authorization', `Bearer ${memoryToken}`);
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    if (!res.ok) throw new Error(`Request failed (${res.status})`);
    return undefined as T;
  }

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function uploadMediaFile(
  file: File,
  visibility: 'public' | 'private' = 'private',
): Promise<{ id: string; url: string; filename: string }> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
  return apiRequest<{ id: string; url: string; filename: string }>('/api/media/upload', {
    method: 'POST',
    body: JSON.stringify({
      dataUrl,
      originalName: file.name,
      visibility,
    }),
  });
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}
