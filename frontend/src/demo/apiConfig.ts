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
