import { useState } from 'react';
import { Cable, Eye, EyeOff, Unplug } from 'lucide-react';

export type RtspStatus = 'idle' | 'connecting' | 'live' | 'reconnecting';

interface CameraRtspPanelProps {
  cameraId: string;
  maskedUrl: string;
  status: RtspStatus;
  error: string | null;
  onConnect: (url: string) => Promise<boolean>;
  onDisconnect: () => void;
}

const STATUS_LABEL: Record<RtspStatus, string> = {
  idle: 'Chưa kết nối',
  connecting: 'Đang kết nối...',
  live: 'Đang phát',
  reconnecting: 'Đang nối lại...',
};

export function CameraRtspPanel({
  cameraId,
  maskedUrl,
  status,
  error,
  onConnect,
  onDisconnect,
}: CameraRtspPanelProps) {
  const [editing, setEditing] = useState(false);
  const [url, setUrl] = useState('');
  const [visible, setVisible] = useState(false);
  const inputId = `rtsp-${cameraId}`;

  return (
    <div className="rounded-lg border border-[#334155] bg-[#0B1120] p-2 space-y-2 text-[10px]">
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold text-[#CBD5E1]">Mã kết nối RTSP</span>
        <span
          role="status"
          className={
            status === 'live'
              ? 'text-[#22C55E]'
              : status === 'idle'
                ? 'text-[#94A3B8]'
                : 'text-amber-300'
          }
        >
          {STATUS_LABEL[status]}
        </span>
      </div>

      <div className="flex items-center justify-between gap-2">
        <code className="min-w-0 truncate text-[#94A3B8]" title={maskedUrl || undefined}>
          {maskedUrl || 'Chưa gán mã'}
        </code>
        {status === 'idle' ? (
          !editing && (
            <button
              type="button"
              onClick={() => {
                setUrl(maskedUrl.replace(':***@', '@'));
                setEditing(true);
              }}
              className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#334155] bg-[#1B2336] px-2 py-1 font-medium text-[#E2E8F0] hover:border-[#22C55E] cursor-pointer"
            >
              <Cable className="w-3 h-3 text-[#22C55E]" aria-hidden="true" />
              {maskedUrl ? 'Kết nối lại' : 'Nhập mã'}
            </button>
          )
        ) : (
          status !== 'connecting' && (
            <button
              type="button"
              onClick={onDisconnect}
              className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#334155] bg-[#1B2336] px-2 py-1 font-medium text-[#E2E8F0] hover:border-red-400 cursor-pointer"
            >
              <Unplug className="w-3 h-3 text-red-300" aria-hidden="true" />
              Ngắt
            </button>
          )
        )}
      </div>

      {editing && (status === 'idle' || status === 'connecting') && (
        <form
          className="space-y-1.5"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await onConnect(url)) {
              setUrl('');
              setVisible(false);
              setEditing(false);
            }
          }}
        >
          <label htmlFor={inputId} className="sr-only">
            Mã RTSP của {cameraId}
          </label>
          <div className="flex items-center gap-1 rounded-md border border-[#334155] bg-[#0F172A] pr-1 focus-within:border-[#22C55E]">
            <input
              id={inputId}
              type={visible ? 'text' : 'password'}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="rtsp://tên:mật_khẩu@IP:554/..."
              autoComplete="off"
              spellCheck={false}
              required
              disabled={status === 'connecting'}
              className="min-w-0 flex-1 bg-transparent px-2 py-1.5 font-mono text-[#F8FAFC] placeholder:text-[#64748B] outline-none"
            />
            <button
              type="button"
              onClick={() => setVisible((v) => !v)}
              aria-label={visible ? 'Ẩn mã RTSP' : 'Hiện mã RTSP'}
              className="p-1 text-[#94A3B8] hover:text-white cursor-pointer"
            >
              {visible ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
            </button>
          </div>
          <div className="flex justify-end gap-1.5">
            <button
              type="button"
              disabled={status === 'connecting'}
              onClick={() => {
                setUrl('');
                setEditing(false);
              }}
              className="rounded-md px-2 py-1 text-[#94A3B8] hover:text-white disabled:opacity-50 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={status === 'connecting'}
              className="rounded-md bg-[#22C55E] px-2.5 py-1 font-semibold text-[#0F172A] disabled:opacity-50 cursor-pointer"
            >
              {status === 'connecting' ? 'Đang thử...' : 'Kết nối'}
            </button>
          </div>
        </form>
      )}

      {error && (
        <p role="alert" className="text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
