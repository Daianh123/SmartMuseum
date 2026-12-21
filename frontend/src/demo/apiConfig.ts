/**
 * Resolves the API base URL automatically:
 * - Explicit override via VITE_API_BASE_URL when configured.
 * - Local FastAPI server (http://localhost:8000) during local Vite development.
 * - Same-origin ('') when hosted on Cloudflare Workers or production domain.
 */
function resolveApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL as string | undefined;
  if (configured !== undefined && configured.trim() !== '') {
    return configured.replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1') {
      return 'http://localhost:8000';
    }
  }
  return '';
}

export const API_BASE_URL = resolveApiBaseUrl();

/**
 * Whether the API understands `local_predictions` (top-k computed by the in-browser ConvNeXt).
 * Only the Cloudflare Worker does; the local FastAPI server (port 8000) runs ConvNeXt itself
 * and needs the actual image.
 */
export const API_ACCEPTS_LOCAL_PREDICTIONS =
  !/^https?:\/\/(localhost|127\.0\.0\.1):8000$/.test(API_BASE_URL);
