import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  Bot,
  Check,
  CheckCircle2,
  Clock,
  RefreshCw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { ZoneCrowdItem } from './adminMockData';
import type { LiveWebcamZoneSync } from './WebcamCrowdAnalyzer';

export const LLM_ZONE_ACK_STORAGE_KEY = 'vme_admin_llm_zone_ack_until_v1';
export const LLM_ZONE_ACK_COOLDOWN_MS = 5 * 60 * 1000; // 5 phút mỗi khu vực sau khi nhấn "Đã tiếp nhận"

export function loadLlmZoneCooldowns(): Record<string, number> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LLM_ZONE_ACK_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const now = Date.now();
    const clean: Record<string, number> = {};
    for (const [zoneId, until] of Object.entries(parsed)) {
      if (typeof until === 'number' && Number.isFinite(until) && until > now) {
        clean[zoneId] = until;
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveLlmZoneCooldowns(map: Record<string, number>): void {
  if (typeof window === 'undefined') return;
  try {
    const now = Date.now();
    const clean: Record<string, number> = {};
    for (const [zoneId, until] of Object.entries(map)) {
      if (typeof until === 'number' && Number.isFinite(until) && until > now) {
        clean[zoneId] = until;
      }
    }
    window.localStorage.setItem(LLM_ZONE_ACK_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Ignore storage quota errors
  }
}

export function formatCooldownRemaining(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins <= 0) return `${secs}s`;
  return `${mins}p ${String(secs).padStart(2, '0')}s`;
}

export interface CameraMonitorReportItem {
  camera_id: string;
  zone_id: string;
  zone_name: string;
  occupancy_pct: number;
  current_visitors: number;
  capacity: number;
  is_live_yolo: boolean;
  safe_zone_intrusions: number;
  severity: 'SAFE' | 'WARNING' | 'CRITICAL';
  should_alert: boolean;
  headline: string;
  analysis: string;
  action: string;
}

interface CameraMonitorApiResponse {
  model: string;
  latency_ms: number;
  checked_at: string;
  time_slot: string;
  alert_threshold_pct: number;
  overall_status: 'NORMAL' | 'BUSY' | 'CRITICAL';
  overall_summary: string;
  camera_reports: CameraMonitorReportItem[];
  urgent_alerts: CameraMonitorReportItem[];
}

interface LlmCameraSupervisorProps {
  zones: ZoneCrowdItem[];
  liveWebcamSync: LiveWebcamZoneSync | null;
  yoloActiveZoneIds?: string[];
  zoneRoiIntrusions?: Record<string, number>;
  timeSlotLabel: string;
  acknowledgedUntilByZone: Record<string, number>;
  nowMs: number;
  onAlertsUpdated: (alerts: CameraMonitorReportItem[], checkedAt: string) => void;
  onAcknowledgeZone: (zoneId: string) => void;
  onOpenNotificationCenter: () => void;
  onSelectZone: (zoneId: string) => void;
  onDispatchGuide: (zone: ZoneCrowdItem) => void;
}

interface MonitorHistoryEntry {
  id: string;
  time: string;
  status: 'NORMAL' | 'BUSY' | 'CRITICAL';
  summary: string;
  alertCount: number;
  latencyMs: number;
}

function playGentleAlertChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [660, 880];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.2);
    });
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 600);
  } catch {
    // Browser blocked autoplay audio before user gesture — ignore silently
  }
}

function buildLocalFallbackResponse(
  zones: ZoneCrowdItem[],
  liveWebcamSync: LiveWebcamZoneSync | null,
  zoneRoiIntrusions: Record<string, number>,
  alertThreshold: number,
  timeSlotLabel: string
): CameraMonitorApiResponse {
  const warnThreshold = Math.max(30, alertThreshold - 15);
  const leastCrowded = [...zones].sort((a, b) => a.occupancyPct - b.occupancyPct)[0];
  const reliefHint = leastCrowded
    ? `${leastCrowded.name} (${leastCrowded.occupancyPct}%)`
    : 'khu vực thông thoáng';

  const reports: CameraMonitorReportItem[] = zones.map((z) => {
    const isLive = Boolean(liveWebcamSync?.active && liveWebcamSync.zoneId === z.id);
    const intrusions = isLive
      ? liveWebcamSync?.safeZoneIntrusions ?? 0
      : zoneRoiIntrusions[z.id] ?? 0;
    const isCritical = intrusions > 0 || z.occupancyPct >= alertThreshold;
    const isWarning = !isCritical && z.occupancyPct >= warnThreshold;
    const severity: 'SAFE' | 'WARNING' | 'CRITICAL' = isCritical
      ? 'CRITICAL'
      : isWarning
        ? 'WARNING'
        : 'SAFE';

    const headline =
      intrusions > 0
        ? `Cảnh báo khẩn ${z.cameraId}: Khung xương chạm vùng ROI`
        : isCritical
          ? `Cảnh báo đông đúc ${z.cameraId}: ${z.name} (${z.occupancyPct}%)`
          : isWarning
            ? `Theo dõi tăng tải ${z.cameraId}: ${z.occupancyPct}%`
            : `${z.cameraId}: Ổn định (${z.occupancyPct}%)`;

    const analysis =
      intrusions > 0
        ? `YOLOv8-pose phát hiện khung xương của ${intrusions} khách chạm vào vùng bảo vệ ROI; mật độ hiện tại ${z.currentVisitors}/${z.capacity} khách.`
        : `Hiện có ${z.currentVisitors}/${z.capacity} khách (${z.occupancyPct}%), ${z.activeGuides} HDV trực.`;

    const action = isCritical
      ? `Điều động thêm +1 HDV và giãn luồng khách sang ${reliefHint}.`
      : isWarning
        ? `Theo dõi sát mật độ, sẵn sàng phân luồng sang ${reliefHint}.`
        : 'Duy trì quan sát bình thường.';

    return {
      camera_id: z.cameraId,
      zone_id: z.id,
      zone_name: z.name,
      occupancy_pct: z.occupancyPct,
      current_visitors: z.currentVisitors,
      capacity: z.capacity,
      is_live_yolo: isLive,
      safe_zone_intrusions: intrusions,
      severity,
      should_alert: isCritical,
      headline,
      analysis,
      action,
    };
  });

  const urgent = reports
    .filter((r) => r.should_alert)
    .sort((a, b) => b.occupancy_pct - a.occupancy_pct);
  const overallStatus =
    urgent.length > 0
      ? 'CRITICAL'
      : reports.some((r) => r.severity === 'WARNING')
        ? 'BUSY'
        : 'NORMAL';

  return {
    model: 'Local Supervisor Fallback',
    latency_ms: 1,
    checked_at: new Date().toISOString(),
    time_slot: timeSlotLabel,
    alert_threshold_pct: alertThreshold,
    overall_status: overallStatus,
    overall_summary:
      urgent.length > 0
        ? `Phát hiện ${urgent.length} camera ở mức đông đúc (≥${alertThreshold}%). Đề xuất điều phối HDV và phân luồng sang ${reliefHint}.`
        : `Tất cả ${zones.length} camera đều đang trong ngưỡng kiểm soát an toàn.`,
    camera_reports: reports,
    urgent_alerts: urgent,
  };
}

export function LlmCameraSupervisor({
  zones,
  liveWebcamSync,
  yoloActiveZoneIds = [],
  zoneRoiIntrusions = {},
  timeSlotLabel,
  acknowledgedUntilByZone,
  nowMs,
  onAlertsUpdated,
  onAcknowledgeZone,
  onOpenNotificationCenter,
  onSelectZone,
  onDispatchGuide,
}: LlmCameraSupervisorProps) {
  const [autoMonitor, setAutoMonitor] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [alertThreshold, setAlertThreshold] = useState<number>(75);
  const [isScanning, setIsScanning] = useState(false);
  const [monitorData, setMonitorData] = useState<CameraMonitorApiResponse | null>(null);
  const [history, setHistory] = useState<MonitorHistoryEntry[]>([]);

  const zonesRef = useRef(zones);
  zonesRef.current = zones;
  const liveSyncRef = useRef(liveWebcamSync);
  liveSyncRef.current = liveWebcamSync;
  const yoloIdsRef = useRef<Set<string>>(new Set(yoloActiveZoneIds));
  yoloIdsRef.current = new Set(yoloActiveZoneIds);
  const roiIntrusionsRef = useRef<Record<string, number>>(zoneRoiIntrusions);
  roiIntrusionsRef.current = zoneRoiIntrusions;
  const ackUntilRef = useRef<Record<string, number>>(acknowledgedUntilByZone);
  ackUntilRef.current = acknowledgedUntilByZone;
  const onAlertsUpdatedRef = useRef(onAlertsUpdated);
  onAlertsUpdatedRef.current = onAlertsUpdated;
  const prevActiveZoneIdsRef = useRef<Set<string>>(new Set());
  const lastTriggerSigRef = useRef<string>('');
  const lastScanAtRef = useRef<number>(0);
  const inFlightRef = useRef<boolean>(false);

  // Coarse state signature so auto-monitor triggers immediately when any camera crosses
  // crowded threshold, changes significantly (>=15%), changes time slot, or detects ROI intrusion
  const monitorSignature = useMemo(() => {
    const camBits = zones
      .map((z) => {
        const isLive = Boolean(liveWebcamSync?.active && liveWebcamSync.zoneId === z.id);
        const intr = isLive
          ? liveWebcamSync?.safeZoneIntrusions ?? 0
          : zoneRoiIntrusions[z.id] ?? 0;
        const bucket = Math.floor(z.occupancyPct / 15);
        const over = z.occupancyPct >= alertThreshold ? 1 : 0;
        return `${z.id}:${over}:${bucket}:${intr > 0 ? 1 : 0}:${isLive ? 1 : 0}`;
      })
      .join('|');
    return `${timeSlotLabel}@${alertThreshold}#${camBits}`;
  }, [alertThreshold, liveWebcamSync, timeSlotLabel, zoneRoiIntrusions, zones]);

  const runLlmAudit = useCallback(
    async (manual = false) => {
      if (inFlightRef.current) return;
      const now = Date.now();
      if (!manual && now - lastScanAtRef.current < 8000) return;

      inFlightRef.current = true;
      lastScanAtRef.current = now;
      setIsScanning(true);

      const curZones = zonesRef.current;
      const curLive = liveSyncRef.current;

      const payload = {
        alert_threshold_pct: alertThreshold,
        time_slot: timeSlotLabel,
        cameras: curZones.map((z) => {
          const isWebcam = Boolean(curLive?.active && curLive.zoneId === z.id);
          const isYolo = isWebcam || yoloIdsRef.current.has(z.id);
          const intrusions = isWebcam
            ? curLive?.safeZoneIntrusions ?? 0
            : roiIntrusionsRef.current[z.id] ?? 0;
          return {
            camera_id: z.cameraId,
            zone_id: z.id,
            zone_name: z.name,
            current_visitors: z.currentVisitors,
            capacity: z.capacity,
            occupancy_pct: z.occupancyPct,
            active_guides: z.activeGuides,
            avg_stay_minutes: z.avgStayMinutes,
            is_live_yolo: isYolo,
            safe_zone_intrusions: intrusions,
            hotspots: z.hotspots.map((h) => ({ label: h.label, count: h.count })),
          };
        }),
      };

      let result: CameraMonitorApiResponse;
      try {
        const resp = await fetch('/api/admin/camera-monitor', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!resp.ok) {
          throw new Error(`HTTP ${resp.status}`);
        }
        result = (await resp.json()) as CameraMonitorApiResponse;
      } catch {
        result = buildLocalFallbackResponse(
          curZones,
          curLive,
          roiIntrusionsRef.current,
          alertThreshold,
          timeSlotLabel
        );
      } finally {
        inFlightRef.current = false;
        setIsScanning(false);
      }

      // Deduplicate urgent alerts strictly by zone_id (at most 1 alert per zone)
      const dedupedByZone = new Map<string, CameraMonitorReportItem>();
      for (const item of result.urgent_alerts) {
        if (!dedupedByZone.has(item.zone_id)) {
          dedupedByZone.set(item.zone_id, item);
        }
      }
      const dedupedUrgent = Array.from(dedupedByZone.values());

      setMonitorData({
        ...result,
        urgent_alerts: dedupedUrgent,
      });

      const timeStr = new Date().toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
      setHistory((prev) => [
        {
          id: `${Date.now()}`,
          time: timeStr,
          status: result.overall_status,
          summary: result.overall_summary,
          alertCount: dedupedUrgent.length,
          latencyMs: result.latency_ms,
        },
        ...prev.slice(0, 5),
      ]);

      // Push alerts to the dedicated top-bar LLM Notification Center (no on-screen floating popups)
      onAlertsUpdatedRef.current(dedupedUrgent, result.checked_at);

      // Chime only when a NEW non-cooldown zone enters active alerts (respects 5-min ack cooldown)
      const nowTs = Date.now();
      const currentActiveIds = new Set(
        dedupedUrgent
          .filter((a) => nowTs >= (ackUntilRef.current[a.zone_id] ?? 0))
          .map((a) => a.zone_id)
      );
      let hasNewActiveAlert = false;
      for (const zId of currentActiveIds) {
        if (!prevActiveZoneIdsRef.current.has(zId)) {
          hasNewActiveAlert = true;
          break;
        }
      }
      prevActiveZoneIdsRef.current = currentActiveIds;
      if (hasNewActiveAlert && soundEnabled) {
        playGentleAlertChime();
      }
    },
    [alertThreshold, soundEnabled, timeSlotLabel]
  );

  // Automatic monitoring trigger when camera metrics / threshold / time-slot change
  useEffect(() => {
    if (!autoMonitor) return;
    if (monitorSignature === lastTriggerSigRef.current) return;

    const delayMs = lastTriggerSigRef.current === '' ? 400 : 1200;
    const timer = window.setTimeout(() => {
      lastTriggerSigRef.current = monitorSignature;
      void runLlmAudit(false);
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [autoMonitor, monitorSignature, runLlmAudit]);

  const activeUrgentCount = useMemo(
    () =>
      (monitorData?.urgent_alerts ?? []).filter(
        (a) => nowMs >= (acknowledgedUntilByZone[a.zone_id] ?? 0)
      ).length,
    [acknowledgedUntilByZone, monitorData?.urgent_alerts, nowMs]
  );

  const cooldownUrgentCount = useMemo(
    () =>
      (monitorData?.urgent_alerts ?? []).filter(
        (a) => nowMs < (acknowledgedUntilByZone[a.zone_id] ?? 0)
      ).length,
    [acknowledgedUntilByZone, monitorData?.urgent_alerts, nowMs]
  );

  const overallBadge =
    monitorData?.overall_status === 'CRITICAL'
      ? { label: 'CẢNH BÁO ĐÔNG ĐÚC', cls: 'bg-[#EF4444]/20 text-red-300 border-[#EF4444]/50' }
      : monitorData?.overall_status === 'BUSY'
        ? { label: 'ĐÔNG VỪA', cls: 'bg-amber-500/20 text-amber-300 border-amber-400/50' }
        : { label: 'THÔNG THOÁNG', cls: 'bg-[#22C55E]/20 text-[#22C55E] border-[#22C55E]/40' };

  return (
    <section className="rounded-2xl border border-[#334155] bg-[#1B2336] p-5 space-y-4">
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 border-b border-[#334155] pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#38BDF8]/40 bg-[#38BDF8]/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#38BDF8]">
              <Bot className="w-3.5 h-3.5" aria-hidden="true" />
              LLM GIÁM SÁT TỪNG CAMERA · Llama-3.3-70B
            </span>
            {monitorData && (
              <span className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold ${overallBadge.cls}`}>
                {overallBadge.label}
              </span>
            )}
            {monitorData && (
              <span className="font-mono text-[11px] text-[#94A3B8]">
                {monitorData.model} · {monitorData.latency_ms} ms
              </span>
            )}
          </div>
          <h2 className="text-base sm:text-lg font-semibold text-[#F8FAFC]">
            Trợ lý LLM Đọc Chỉ số &amp; Cảnh báo Lưu lượng Tự động (5 Camera + YOLOv8-pose)
          </h2>
          <p className="text-xs text-[#94A3B8]">
            Cảnh báo đông đúc và chạm ROI được gom gọn vào mục <strong className="text-[#E2E8F0]">Lưu lượng LLM</strong> trên thanh tiêu đề (bên cạnh chuông đặt vé) thay vì nổi che màn hình. Sau khi nhấn <strong className="text-[#E2E8F0]">Đã tiếp nhận</strong>, mỗi khu vực chỉ thông báo lại tối đa 1 lần sau 5 phút.
          </p>
        </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Threshold Selector */}
            <label className="inline-flex items-center gap-2 rounded-xl border border-[#334155] bg-[#0F172A] px-3 py-2 text-xs text-[#CBD5E1]">
              <span className="text-[#94A3B8]">Ngưỡng báo đông:</span>
              <select
                aria-label="Ngưỡng cảnh báo đông đúc"
                value={alertThreshold}
                onChange={(e) => setAlertThreshold(Number(e.target.value))}
                className="bg-transparent font-mono font-semibold text-amber-300 focus:outline-none cursor-pointer"
              >
                {[50, 60, 70, 75, 80, 85].map((pct) => (
                  <option key={pct} value={pct} className="bg-[#0F172A] text-[#F8FAFC]">
                    ≥ {pct}%
                  </option>
                ))}
              </select>
            </label>

            {/* Auto-Monitor Toggle */}
            <button
              type="button"
              onClick={() => setAutoMonitor((v) => !v)}
              aria-pressed={autoMonitor}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                autoMonitor
                  ? 'border-[#22C55E]/50 bg-[#22C55E]/15 text-[#22C55E]'
                  : 'border-[#334155] bg-[#0F172A] text-[#94A3B8]'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  autoMonitor ? 'bg-[#22C55E] animate-pulse' : 'bg-[#64748B]'
                }`}
              />
              {autoMonitor ? 'Đang giám sát tự động' : 'Giám sát tự động: Tắt'}
            </button>

            {/* Audio Chime Toggle */}
            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              aria-pressed={soundEnabled}
              title="Bật hoặc tắt chuông báo khi phát hiện đông đúc"
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                soundEnabled
                  ? 'border-amber-400/50 bg-amber-500/15 text-amber-300'
                  : 'border-[#334155] bg-[#0F172A] text-[#94A3B8]'
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              Chuông báo
            </button>

            {/* Instant Manual Audit Button */}
            <button
              type="button"
              disabled={isScanning}
              onClick={() => void runLlmAudit(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#38BDF8] px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-sky-300 disabled:opacity-60 transition-colors cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              {isScanning ? 'LLM đang đọc cam...' : 'Quét LLM ngay'}
            </button>
          </div>
        </div>

        {/* LLM Overall Summary Box */}
        <div
          className={`rounded-xl border px-4 py-3 text-xs sm:text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            monitorData?.overall_status === 'CRITICAL'
              ? 'border-[#EF4444]/40 bg-[#EF4444]/10 text-red-100'
              : monitorData?.overall_status === 'BUSY'
                ? 'border-amber-400/40 bg-amber-500/10 text-amber-100'
                : 'border-[#334155] bg-[#0F172A] text-[#E2E8F0]'
          }`}
        >
          <div className="flex items-start gap-2.5">
            <Sparkles
              className={`w-4 h-4 shrink-0 mt-0.5 ${
                monitorData?.overall_status === 'CRITICAL'
                  ? 'text-[#EF4444]'
                  : monitorData?.overall_status === 'BUSY'
                    ? 'text-amber-400'
                    : 'text-[#38BDF8]'
              }`}
              aria-hidden="true"
            />
            <p className="leading-relaxed">
              <strong className="text-white">Nhận định tổng quan LLM: </strong>
              {monitorData
                ? monitorData.overall_summary
                : 'Đang khởi chạy phiên đọc chỉ số đầu tiên cho 5 camera...'}
            </p>
          </div>

          {monitorData && (activeUrgentCount > 0 || cooldownUrgentCount > 0) && (
            <button
              type="button"
              onClick={onOpenNotificationCenter}
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                activeUrgentCount > 0
                  ? 'border-[#EF4444]/50 bg-[#EF4444]/20 text-red-200 hover:bg-[#EF4444]/30'
                  : 'border-[#334155] bg-[#1B2336] text-[#94A3B8] hover:text-white hover:border-[#38BDF8]/50'
              }`}
            >
              <BellRing className="w-3.5 h-3.5" aria-hidden="true" />
              {activeUrgentCount > 0
                ? `Mở mục Lưu lượng LLM (${activeUrgentCount} mới)`
                : `Đã tiếp nhận ${cooldownUrgentCount} khu (tạm ẩn 5p)`}
            </button>
          )}
        </div>

        {/* Per-Camera LLM Telemetry Cards (5 Cameras) */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
          {(monitorData?.camera_reports ?? []).map((rep) => {
            const sevStyle =
              rep.severity === 'CRITICAL'
                ? {
                    border: 'border-[#EF4444]/60 bg-[#EF4444]/8',
                    badge: 'bg-[#EF4444] text-white',
                    label: 'ĐÔNG ĐÚC',
                  }
                : rep.severity === 'WARNING'
                  ? {
                      border: 'border-amber-400/50 bg-amber-500/8',
                      badge: 'bg-amber-400 text-[#0F172A]',
                      label: 'THEO DÕI',
                    }
                  : {
                      border: 'border-[#334155] bg-[#0F172A]',
                      badge: 'bg-[#22C55E]/20 text-[#22C55E]',
                      label: 'AN TOÀN',
                    };

            const ackUntil = acknowledgedUntilByZone[rep.zone_id] ?? 0;
            const remainingMs = ackUntil - nowMs;
            const isCoolingDown = remainingMs > 0;

            return (
              <div
                key={rep.camera_id}
                className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 ${sevStyle.border}`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="font-mono text-[11px] font-bold text-[#F8FAFC] inline-flex items-center gap-1">
                      {rep.camera_id}
                      {rep.is_live_yolo && (
                        <span className="h-2 w-2 rounded-full bg-[#22C55E] animate-pulse" />
                      )}
                    </span>
                    <span className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold ${sevStyle.badge}`}>
                      {sevStyle.label} · {rep.occupancy_pct}%
                    </span>
                  </div>

                  <div className="text-xs font-semibold text-[#F8FAFC] leading-snug">
                    {rep.zone_name}
                  </div>
                  {isCoolingDown && (
                    <div className="inline-flex items-center gap-1 rounded-md border border-[#38BDF8]/35 bg-[#38BDF8]/10 px-1.5 py-0.5 font-mono text-[10px] text-[#38BDF8]">
                      <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
                      Đã tiếp nhận · ẩn {formatCooldownRemaining(remainingMs)}
                    </div>
                  )}
                  <p className="text-[11px] text-[#CBD5E1] leading-relaxed">{rep.analysis}</p>
                </div>

                <div className="space-y-2 pt-2 border-t border-white/10">
                  <div className="text-[11px] text-[#94A3B8] leading-snug">
                    <span className="text-[#38BDF8] font-medium">Khuyến nghị: </span>
                    {rep.action}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onSelectZone(rep.zone_id)}
                      className="flex-1 rounded-lg border border-[#334155] bg-[#1B2336] px-2 py-1 text-[10px] font-medium text-[#E2E8F0] hover:border-[#38BDF8] cursor-pointer"
                    >
                      Mở Cam
                    </button>
                    {rep.severity === 'CRITICAL' && !isCoolingDown && (
                      <button
                        type="button"
                        onClick={() => onAcknowledgeZone(rep.zone_id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#38BDF8]/40 bg-[#38BDF8]/15 px-2 py-1 text-[10px] font-semibold text-[#38BDF8] hover:bg-[#38BDF8]/25 cursor-pointer"
                      >
                        <Check className="w-3 h-3" aria-hidden="true" />
                        Đã tiếp nhận
                      </button>
                    )}
                    {rep.severity === 'CRITICAL' && (
                      <button
                        type="button"
                        onClick={() => {
                          const z = zones.find((item) => item.id === rep.zone_id);
                          if (z) onDispatchGuide(z);
                          onAcknowledgeZone(rep.zone_id);
                        }}
                        className="rounded-lg bg-[#22C55E] px-2 py-1 text-[10px] font-semibold text-[#0F172A] hover:bg-emerald-400 cursor-pointer"
                      >
                        +1 HDV
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Compact LLM Audit History */}
        {history.length > 0 && (
          <div className="rounded-xl border border-[#334155] bg-[#0F172A] px-3.5 py-2.5 space-y-1">
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#94A3B8]">
              Nhật ký quét tự động của LLM Supervisor
            </div>
            {history.slice(0, 3).map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center gap-2 text-[11px] text-[#CBD5E1]"
              >
                <span className="font-mono text-[#38BDF8] shrink-0">{item.time}</span>
                {item.alertCount > 0 ? (
                  <AlertTriangle className="w-3 h-3 text-[#EF4444] shrink-0" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="w-3 h-3 text-[#22C55E] shrink-0" aria-hidden="true" />
                )}
                <span className="truncate flex-1 min-w-[200px]">{item.summary}</span>
                <span className="font-mono text-[10px] text-[#64748B] shrink-0">
                  {item.latencyMs} ms
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
  );
}
