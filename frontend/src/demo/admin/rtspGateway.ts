/**
 * Kết nối camera IP qua mã RTSP.
 * Trình duyệt không phát được rtsp://, nên backend FastAPI chạy trên máy trong mạng bảo tàng
 * (start.ps1) nhận mã này và chuyển thành MP4 trực tiếp. Bản Cloudflare không với tới camera nội bộ.
 */
const GATEWAY_URL = 'http://localhost:8000/api/camera/streams';
const STORAGE_KEY = 'smartmuseum_camera_rtsp_v1';

export interface RtspConnection {
  camera_id: string;
  masked_url: string;
  codec: string;
  width: number;
  height: number;
}

async function callGateway<T>(path: string, init?: RequestInit): Promise<T> {
  let resp: Response;
  try {
    resp = await fetch(`${GATEWAY_URL}${path}`, init);
  } catch {
    throw new Error('Chưa chạy backend trên máy này. Hãy mở start.ps1 rồi kết nối lại.');
  }
  const data = (await resp.json().catch(() => null)) as (T & { detail?: unknown }) | null;
  if (!resp.ok || !data) {
    throw new Error(
      typeof data?.detail === 'string' ? data.detail : `Không kết nối được camera (HTTP ${resp.status}).`
    );
  }
  return data;
}

export function connectRtsp(cameraId: string, url: string): Promise<RtspConnection> {
  return callGateway<RtspConnection>('', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ camera_id: cameraId, url }),
  });
}

export async function disconnectRtsp(cameraId: string): Promise<void> {
  await callGateway(`/${encodeURIComponent(cameraId)}`, { method: 'DELETE' });
}

export async function isRtspRegistered(cameraId: string): Promise<boolean> {
  const { streams } = await callGateway<{ streams: { camera_id: string }[] }>('');
  return streams.some((s) => s.camera_id === cameraId);
}

/** Tham số t buộc trình duyệt mở luồng mới mỗi lần kết nối lại. */
export function rtspLiveUrl(cameraId: string): string {
  return `${GATEWAY_URL}/${encodeURIComponent(cameraId)}/live.mp4?t=${Date.now()}`;
}

/** Chỉ lưu mã đã che mật khẩu; mật khẩu không bao giờ được ghi vào trình duyệt. */
export function loadSavedRtsp(cameraId: string): string {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Record<string, unknown>;
    const value = saved[cameraId];
    return typeof value === 'string' ? value : '';
  } catch {
    return '';
  }
}

export function saveMaskedRtsp(cameraId: string, maskedUrl: string): void {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Record<string, string>;
    saved[cameraId] = maskedUrl;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  } catch {
    // Trình duyệt chặn lưu trữ: camera vẫn chạy, chỉ không nhớ mã sau khi tải lại.
  }
}
