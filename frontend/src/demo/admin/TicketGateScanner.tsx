import { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, CameraOff } from 'lucide-react';
import { CHECKIN_MESSAGES, checkInTicket, type CheckinResult } from '../ticketApi';
import type { TicketOrderRecord } from './adminMockData';

const SCAN_INTERVAL_MS = 150;
const SAME_CODE_PAUSE_MS = 4000;

export function TicketGateScanner({ onAdmitted }: { onAdmitted: () => void }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const lastScanRef = useRef({ code: '', at: 0 });
  const busyRef = useRef(false);
  const [scanning, setScanning] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState('');
  const [outcome, setOutcome] = useState<{ code: string; result: CheckinResult; ticket?: TicketOrderRecord } | null>(null);

  const submitCode = useCallback(
    async (raw: string) => {
      const code = raw.trim();
      if (!code || busyRef.current) return;
      busyRef.current = true;
      const res = await checkInTicket(code);
      busyRef.current = false;
      lastScanRef.current = { code, at: Date.now() };
      setOutcome({ code, ...res });
      if (res.result === 'admitted') onAdmitted();
    },
    [onAdmitted]
  );

  useEffect(() => {
    if (!scanning) return;
    let stream: MediaStream | null = null;
    let timer = 0;
    let stopped = false;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    const scan = () => {
      const video = videoRef.current;
      if (!video || !ctx || video.videoWidth === 0 || busyRef.current) return;
      const scale = Math.min(1, 640 / video.videoWidth);
      canvas.width = Math.round(video.videoWidth * scale);
      canvas.height = Math.round(video.videoHeight * scale);
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(data, width, height)?.data.trim();
      if (!code) return;
      const last = lastScanRef.current;
      if (code === last.code && Date.now() - last.at < SAME_CODE_PAUSE_MS) {
        // Keep pausing while the same ticket stays in front of the camera.
        last.at = Date.now();
        return;
      }
      void submitCode(code);
    };

    const start = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (stopped || !videoRef.current) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        timer = window.setInterval(scan, SCAN_INTERVAL_MS);
      } catch {
        if (stopped) return;
        setCameraError('Không mở được camera. Hãy cấp quyền camera hoặc nhập mã vé.');
        setScanning(false);
      }
    };
    void start();

    return () => {
      stopped = true;
      window.clearInterval(timer);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [scanning, submitCode]);

  const admitted = outcome?.result === 'admitted';

  return (
    <div className="grid gap-4 rounded-xl border border-[#334155] bg-[#0F172A] p-4 md:grid-cols-2">
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => {
            setCameraError(null);
            setScanning((on) => !on);
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-[#22C55E] px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#16A34A] cursor-pointer"
        >
          {scanning ? <CameraOff className="w-4 h-4" aria-hidden="true" /> : <Camera className="w-4 h-4" aria-hidden="true" />}
          {scanning ? 'Tắt camera' : 'Quét mã QR'}
        </button>
        {scanning && <video ref={videoRef} muted playsInline className="w-full rounded-lg bg-black" />}
        {cameraError && <p role="alert" className="text-xs text-red-300">{cameraError}</p>}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitCode(manualCode);
            setManualCode('');
          }}
          className="flex gap-2"
        >
          <label htmlFor="gate-ticket-code" className="sr-only">
            Nhập mã vé
          </label>
          <input
            id="gate-ticket-code"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            placeholder="Nhập mã vé hoặc dùng máy quét"
            autoComplete="off"
            className="h-9 min-w-0 flex-1 rounded-lg border border-[#475569] bg-[#0F172A] px-3 text-xs text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#22C55E] focus:outline-none"
          />
          <button type="submit" className="rounded-lg border border-[#475569] px-3 text-xs text-[#F8FAFC] hover:border-[#22C55E] cursor-pointer">
            Soát vé
          </button>
        </form>
      </div>

      <div aria-live="assertive">
        {outcome ? (
          <div className={`space-y-1 rounded-lg border p-4 ${admitted ? 'border-[#22C55E] bg-[#22C55E]/10' : 'border-[#EF4444] bg-[#EF4444]/10'}`}>
            <div className={`text-base font-semibold ${admitted ? 'text-[#22C55E]' : 'text-red-300'}`}>{CHECKIN_MESSAGES[outcome.result]}</div>
            <div className="font-mono text-xs text-[#CBD5E1] break-all">{outcome.code}</div>
            {outcome.ticket && (
              <div className="text-xs text-[#CBD5E1]">
                {outcome.ticket.visitorName} · {outcome.ticket.quantity} vé · {outcome.ticket.tierLabel} · {outcome.ticket.visitDate} · {outcome.ticket.timeSlot}
              </div>
            )}
          </div>
        ) : (
          <p className="text-xs text-[#94A3B8]">Kết quả soát vé sẽ hiện ở đây. Mỗi vé chỉ vào cổng được một lần, đúng ngày tham quan.</p>
        )}
      </div>
    </div>
  );
}
