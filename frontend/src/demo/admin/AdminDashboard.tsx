import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Bell,
  Bot,
  Camera,
  CheckCheck,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Eye,
  Flame,
  Landmark,
  Layers,
  LogOut,
  Mail,
  Map as MapIcon,
  Menu,
  Pause,
  Phone,
  Play,
  QrCode,
  RefreshCw,
  Search,
  ShieldAlert,
  Ticket,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ADMIN_DEMO_CREDENTIALS,
  HOURLY_TRAFFIC_DATA,
  INITIAL_CONSERVATION_ALERTS,
  INITIAL_TICKET_RECORDS,
  SECURITY_CAMERAS,
  TICKET_TIER_BREAKDOWN,
  WEEKLY_TICKET_SALES,
  ZONE_CROWD_DATA,
  type ConservationAlertLog,
  type HeatmapHotspot,
  type TicketCheckinStatus,
  type TicketOrderRecord,
  type ZoneCrowdItem,
} from './adminMockData';
import {
  fetchLiveTicketBookings,
  LIVE_TICKETS_STORAGE_KEY,
  markTicketBookingsRead,
  updateTicketBookingStatus,
} from '../ticketApi';
import {
  DEFAULT_SAFE_ZONE_ROI,
  drawStaticYoloDetections,
  evaluateSkeletonRoiTouch,
  renderHotspotKdeToCanvas,
  type SafeZoneRoi,
} from './crowdAnalyticsEngine';
import { FloorplanFlowMap } from './FloorplanFlowMap';
import {
  InteractiveRoiEditor,
  loadSavedRois,
  saveRoisToStorage,
} from './InteractiveRoiEditor';
import {
  formatCooldownRemaining,
  LLM_ZONE_ACK_COOLDOWN_MS,
  LlmCameraSupervisor,
  loadLlmZoneCooldowns,
  saveLlmZoneCooldowns,
  type CameraMonitorReportItem,
} from './LlmCameraSupervisor';
import { WebcamCrowdAnalyzer, type LiveWebcamZoneSync } from './WebcamCrowdAnalyzer';
import { ZoneYoloCameraFeed, type ZoneYoloTelemetry } from './ZoneYoloCameraFeed';

function ZoneKdeCanvas({ hotspots }: { hotspots: HeatmapHotspot[] }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    renderHotspotKdeToCanvas(canvasRef.current, hotspots, 0.78);
  }, [hotspots]);

  return (
    <canvas
      ref={canvasRef}
      width={320}
      height={200}
      aria-hidden="true"
      className="absolute inset-0 h-full w-full pointer-events-none"
    />
  );
}

function EnlargedYoloCanvas({
  telemetry,
  showHeatmap,
  showBoxes,
  showSafeZone,
  safeZone,
  occupancyPct,
}: {
  telemetry: ZoneYoloTelemetry;
  showHeatmap: boolean;
  showBoxes: boolean;
  showSafeZone: boolean;
  safeZone: SafeZoneRoi;
  occupancyPct: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!canvasRef.current || telemetry.sourceWidth <= 0) return;
    drawStaticYoloDetections(canvasRef.current, {
      sourceWidth: telemetry.sourceWidth,
      sourceHeight: telemetry.sourceHeight,
      boxes: telemetry.boxes,
      showHeatmap,
      showBoxes,
      showSafeZone,
      drawSafeZoneRect: false,
      safeZone,
      occupancyPct,
    });
  }, [occupancyPct, safeZone, showBoxes, showHeatmap, showSafeZone, telemetry]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 h-full w-full object-contain"
    />
  );
}

// Realistic hourly intensity multipliers across the 9 museum time slots (08:30 -> 17:30)
const TIME_SLOT_ZONE_FACTORS: Record<string, number[]> = {
  'trong-dong-t1': [0.42, 0.88, 1.18, 0.92, 0.84, 1.0, 0.82, 0.52, 0.16],
  'trong-dong-t2': [0.32, 0.72, 1.04, 0.95, 0.88, 1.0, 0.86, 0.50, 0.15],
  'canh-dieu': [0.25, 0.55, 0.82, 0.76, 0.96, 1.0, 1.24, 0.78, 0.22],
  'vuon-kien-truc': [0.30, 0.68, 0.95, 0.80, 0.85, 1.0, 1.08, 0.64, 0.18],
  'san-roi-nuoc': [0.18, 0.45, 0.96, 0.84, 0.72, 1.0, 0.92, 0.42, 0.10],
};

type AdminTab = 'traffic' | 'ticketing' | 'security';

interface AdminDashboardProps {
  onLogout: () => void;
  onBackToVisitor: () => void;
}

const ADMIN_NAV_ITEMS: { id: AdminTab; label: string; subtitle: string; icon: React.ReactNode }[] = [
  {
    id: 'traffic',
    label: 'Lưu lượng & Bản đồ nhiệt',
    subtitle: 'Theo dõi mật độ 5 khu vực',
    icon: <Activity className="w-4 h-4" aria-hidden="true" />,
  },
  {
    id: 'ticketing',
    label: 'Kiểm soát & Thống kê Vé',
    subtitle: 'Doanh thu · Hạng vé · Soát QR',
    icon: <Ticket className="w-4 h-4" aria-hidden="true" />,
  },
  {
    id: 'security',
    label: 'An ninh Hiện vật',
    subtitle: 'Vùng bảo vệ 80 cm · Cảnh báo',
    icon: <ShieldAlert className="w-4 h-4" aria-hidden="true" />,
  },
];

export function AdminDashboard({ onLogout, onBackToVisitor }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('traffic');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Traffic & Camera Heatmap state (All 5 zones powered by real YOLOv8n ONNX)
  const [selectedZoneId, setSelectedZoneId] = useState<string>(ZONE_CROWD_DATA[0].id);
  const [areaFilter, setAreaFilter] = useState<'ALL' | 'Khu A' | 'Khu B' | 'Khu C'>('ALL');
  const [zoneViewMode, setZoneViewMode] = useState<'cameras' | 'floorplan'>('cameras');
  const [showHeatmapLayer, setShowHeatmapLayer] = useState(true);
  const [showHotspotLabels, setShowHotspotLabels] = useState(true);
  const [showZoneRoi, setShowZoneRoi] = useState(true);
  const [roiByZoneId, setRoiByZoneId] = useState<Record<string, SafeZoneRoi>>(loadSavedRois);
  const [yoloScanVersion, setYoloScanVersion] = useState(0);
  const [zoneYoloMap, setZoneYoloMap] = useState<Record<string, ZoneYoloTelemetry>>({});
  const [liveWebcamSync, setLiveWebcamSync] = useState<LiveWebcamZoneSync | null>(null);
  const [timeSlotIdx, setTimeSlotIdx] = useState<number>(5); // Default 14:30 peak reference
  const [useTimelineSimulation, setUseTimelineSimulation] = useState(false);
  const [isPlayingTimeline, setIsPlayingTimeline] = useState(false);
  const [extraGuidesByZone, setExtraGuidesByZone] = useState<Record<string, number>>({});
  const [dispatchLog, setDispatchLog] = useState<Array<{ id: string; time: string; text: string }>>(
    []
  );

  // Ticketing control & live notification state
  const [liveTickets, setLiveTickets] = useState<TicketOrderRecord[]>([]);
  const [baseTicketRecords, setBaseTicketRecords] =
    useState<TicketOrderRecord[]>(INITIAL_TICKET_RECORDS);
  const [ticketSearch, setTicketSearch] = useState('');
  const [ticketStatusFilter, setTicketStatusFilter] = useState<'Tất cả' | TicketCheckinStatus>('Tất cả');
  const [notificationMenuOpen, setNotificationMenuOpen] = useState(false);

  // Dedicated LLM Traffic & ROI Notification Center (beside Booking Bell) + 5-min per-zone cooldown
  const [llmMenuOpen, setLlmMenuOpen] = useState(false);
  const [llmUrgentAlerts, setLlmUrgentAlerts] = useState<CameraMonitorReportItem[]>([]);
  const [llmLastCheckedAt, setLlmLastCheckedAt] = useState<string>('');
  const [llmAckUntilByZone, setLlmAckUntilByZone] = useState<Record<string, number>>(
    loadLlmZoneCooldowns
  );
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const headerNotificationsRef = useRef<HTMLDivElement | null>(null);

  // Security alert acknowledgement state
  const [alerts, setAlerts] = useState<ConservationAlertLog[]>(INITIAL_CONSERVATION_ALERTS);

  const syncLiveBookings = useCallback(async () => {
    const { tickets } = await fetchLiveTicketBookings();
    setLiveTickets(tickets);
  }, []);

  useEffect(() => {
    void syncLiveBookings();
    const intervalId = window.setInterval(() => {
      void syncLiveBookings();
    }, 5000);
    const handleStorage = (event: StorageEvent) => {
      if (event.key === LIVE_TICKETS_STORAGE_KEY) {
        void syncLiveBookings();
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('storage', handleStorage);
    };
  }, [syncLiveBookings]);

  const ticketRecords = useMemo(() => {
    const seen = new Set<string>();
    const merged: TicketOrderRecord[] = [];
    for (const row of [...liveTickets, ...baseTicketRecords]) {
      if (!seen.has(row.code)) {
        seen.add(row.code);
        merged.push(row);
      }
    }
    return merged;
  }, [liveTickets, baseTicketRecords]);

  const unreadBookings = useMemo(
    () => liveTickets.filter((t) => !t.isRead),
    [liveTickets]
  );

  // Close header notification popovers on outside click or Escape key
  useEffect(() => {
    if (!notificationMenuOpen && !llmMenuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        headerNotificationsRef.current &&
        !headerNotificationsRef.current.contains(event.target as Node)
      ) {
        setNotificationMenuOpen(false);
        setLlmMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setNotificationMenuOpen(false);
        setLlmMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [llmMenuOpen, notificationMenuOpen]);

  // Tick timer while any 5-min zone cooldown is active or LLM popover is open
  const hasActiveCooldown = useMemo(
    () => Object.values(llmAckUntilByZone).some((until) => until > nowMs),
    [llmAckUntilByZone, nowMs]
  );

  useEffect(() => {
    if (!llmMenuOpen && !hasActiveCooldown) return;
    const intervalMs = llmMenuOpen ? 1000 : 5000;
    const id = window.setInterval(() => {
      const ts = Date.now();
      setNowMs(ts);
      setLlmAckUntilByZone((prev) => {
        let changed = false;
        const next: Record<string, number> = {};
        for (const [zoneId, until] of Object.entries(prev)) {
          if (until > ts) {
            next[zoneId] = until;
          } else {
            changed = true;
          }
        }
        if (changed) {
          saveLlmZoneCooldowns(next);
          return next;
        }
        return prev;
      });
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [hasActiveCooldown, llmMenuOpen]);

  const handleLlmAlertsUpdated = useCallback(
    (nextAlerts: CameraMonitorReportItem[], checkedAt: string) => {
      setLlmUrgentAlerts(nextAlerts);
      setLlmLastCheckedAt(checkedAt);
      setNowMs(Date.now());
    },
    []
  );

  const handleAcknowledgeLlmZone = useCallback((zoneId: string) => {
    const ts = Date.now();
    const until = ts + LLM_ZONE_ACK_COOLDOWN_MS;
    setNowMs(ts);
    setLlmAckUntilByZone((prev) => {
      const next = { ...prev, [zoneId]: until };
      saveLlmZoneCooldowns(next);
      return next;
    });
  }, []);

  const activeLlmAlerts = useMemo(
    () => llmUrgentAlerts.filter((a) => nowMs >= (llmAckUntilByZone[a.zone_id] ?? 0)),
    [llmAckUntilByZone, llmUrgentAlerts, nowMs]
  );

  const cooldownLlmZones = useMemo(() => {
    const alertByZone = new Map(llmUrgentAlerts.map((a) => [a.zone_id, a]));
    return Object.entries(llmAckUntilByZone)
      .filter(([, until]) => until > nowMs)
      .map(([zoneId, until]) => {
        const alert = alertByZone.get(zoneId);
        const zone = ZONE_CROWD_DATA.find((z) => z.id === zoneId);
        return {
          zoneId,
          cameraId: alert?.camera_id ?? zone?.cameraId ?? zoneId,
          zoneName: alert?.zone_name ?? zone?.name ?? zoneId,
          remainingMs: until - nowMs,
          stillCritical: Boolean(alert),
          occupancyPct: alert?.occupancy_pct,
        };
      })
      .sort((a, b) => a.remainingMs - b.remainingMs);
  }, [llmAckUntilByZone, llmUrgentAlerts, nowMs]);

  const handleAcknowledgeAllLlmZones = useCallback(() => {
    const ts = Date.now();
    const until = ts + LLM_ZONE_ACK_COOLDOWN_MS;
    setNowMs(ts);
    setLlmAckUntilByZone((prev) => {
      const next = { ...prev };
      for (const a of activeLlmAlerts) {
        next[a.zone_id] = until;
      }
      saveLlmZoneCooldowns(next);
      return next;
    });
  }, [activeLlmAlerts]);

  // Auto-advance timeline scrubber when Play mode is active
  useEffect(() => {
    if (!isPlayingTimeline) return;
    const id = window.setInterval(() => {
      setTimeSlotIdx((prev) => (prev + 1) % HOURLY_TRAFFIC_DATA.length);
    }, 1800);
    return () => window.clearInterval(id);
  }, [isPlayingTimeline]);

  const liveCheckedInVisitors = useMemo(
    () =>
      liveTickets
        .filter((t) => t.status === 'Đã vào cổng')
        .reduce((sum, t) => sum + (t.quantity || 0), 0),
    [liveTickets]
  );

  const handleZoneYoloTelemetry = useCallback((telemetry: ZoneYoloTelemetry) => {
    setZoneYoloMap((prev) => ({
      ...prev,
      [telemetry.zoneId]: telemetry,
    }));
  }, []);

  const handleChangeZoneRoi = useCallback((zoneId: string, nextRoi: SafeZoneRoi) => {
    setRoiByZoneId((prev) => {
      const updated = { ...prev, [zoneId]: nextRoi };
      saveRoisToStorage(updated);
      return updated;
    });
  }, []);

  // Recompute real-time SKELETON-to-ROI intrusions across all 5 cameras whenever ROI or YOLOv8-pose boxes change
  const zoneRoiIntrusions = useMemo(() => {
    const out: Record<string, number> = {};
    for (const zone of ZONE_CROWD_DATA) {
      if (liveWebcamSync?.active && liveWebcamSync.zoneId === zone.id) {
        out[zone.id] = liveWebcamSync.safeZoneIntrusions;
        continue;
      }
      if (!showZoneRoi) {
        out[zone.id] = 0;
        continue;
      }
      const yoloCam = zoneYoloMap[zone.id];
      const roi = roiByZoneId[zone.id] ?? DEFAULT_SAFE_ZONE_ROI;
      out[zone.id] = yoloCam
        ? yoloCam.boxes.filter((b) => evaluateSkeletonRoiTouch(b.keypoints, roi).touched).length
        : 0;
    }
    return out;
  }, [liveWebcamSync, roiByZoneId, showZoneRoi, zoneYoloMap]);

  const effectiveZones = useMemo<ZoneCrowdItem[]>(() => {
    return ZONE_CROWD_DATA.map((zone, idx) => {
      const addedGuides = extraGuidesByZone[zone.id] ?? 0;

      // Priority 1: Live main Webcam / CCTV analyzer bound directly to this zone
      if (liveWebcamSync?.active && liveWebcamSync.zoneId === zone.id) {
        const occ = liveWebcamSync.occupancyPct;
        const status: ZoneCrowdItem['status'] =
          occ >= 80 ? 'Cảnh báo quá tải' : occ >= 55 ? 'Ổn định' : 'Thông thoáng';
        const subNames = ['Vùng Trái khung hình', 'Trung tâm khung hình', 'Vùng Phải khung hình'];
        const updatedHotspots: HeatmapHotspot[] = liveWebcamSync.subzoneCounts.map((cnt, i) => ({
          id: `${zone.id}-live-${i}`,
          xPct: i === 0 ? 22 : i === 1 ? 50 : 78,
          yPct: 58,
          size: cnt >= 3 ? 112 : cnt >= 1 ? 82 : 52,
          level: cnt >= 3 ? 'high' : cnt >= 1 ? 'medium' : 'low',
          count: cnt,
          label: subNames[i],
        }));

        const recText =
          liveWebcamSync.safeZoneIntrusions > 0
            ? `CẢNH BÁO AI: Phát hiện ${liveWebcamSync.safeZoneIntrusions} khách tiến sát vùng bảo vệ 80 cm. Cần nhắc nhở trực tiếp ngay!`
            : occ >= 80
              ? `YOLOv8n trực tiếp đo mật độ ${occ}% (${liveWebcamSync.currentVisitors}/${liveWebcamSync.capacity} khách · ${liveWebcamSync.inferenceMs} ms). Khuyến nghị điều phối thêm 1 HDV và phân luồng sang khu thông thoáng.`
              : `YOLOv8n trực tiếp đang hoạt động ổn định (${liveWebcamSync.inferenceMs} ms/khung). Mật độ trong ngưỡng an toàn.`;

        return {
          ...zone,
          currentVisitors: liveWebcamSync.currentVisitors,
          capacity: liveWebcamSync.capacity,
          occupancyPct: occ,
          status,
          fps: liveWebcamSync.fps || zone.fps,
          activeGuides: zone.activeGuides + addedGuides,
          avgStayMinutes: Math.max(1, Math.round((liveWebcamSync.avgDwellSeconds / 60) * 10) / 10),
          recommendation: recText,
          hotspots: updatedHotspots,
        };
      }

      // Priority 2: Real per-camera YOLOv8n ONNX detection on each of the 5 camera feeds
      const yoloCam = zoneYoloMap[zone.id];
      const baseCount = yoloCam ? yoloCam.detectedCount : zone.currentVisitors;
      const factor = useTimelineSimulation
        ? TIME_SLOT_ZONE_FACTORS[zone.id]?.[timeSlotIdx] ?? 1.0
        : 1.0;
      const qrBonus = useTimelineSimulation && idx === 0 ? liveCheckedInVisitors : 0;
      const guideRelief = Math.max(0.84, 1 - addedGuides * 0.06);

      const finalVisitors = Math.min(
        zone.capacity,
        Math.max(0, Math.round(baseCount * factor * guideRelief) + qrBonus)
      );
      const occ = Math.min(100, Math.round((finalVisitors / Math.max(1, zone.capacity)) * 100));
      const status: ZoneCrowdItem['status'] =
        occ >= 80 ? 'Cảnh báo quá tải' : occ >= 60 ? 'Ổn định' : 'Thông thoáng';

      const subNames = ['Vùng Trái khung cam', 'Trung tâm khung cam', 'Vùng Phải khung cam'];
      const hotspots: HeatmapHotspot[] = yoloCam
        ? yoloCam.subzoneCounts.map((cnt, i) => ({
            id: `${zone.id}-yolo-${i}`,
            xPct: i === 0 ? 22 : i === 1 ? 50 : 78,
            yPct: 58,
            size: cnt >= 3 ? 112 : cnt >= 1 ? 80 : 52,
            level: cnt >= 3 ? 'high' : cnt >= 1 ? 'medium' : 'low',
            count: cnt,
            label: subNames[i],
          }))
        : zone.hotspots;

      const recText = yoloCam
        ? occ >= 80
          ? `YOLOv8n (${yoloCam.inferenceMs} ms) phát hiện ${finalVisitors}/${zone.capacity} khách (${occ}% — Đông đúc). Khuyến nghị điều động +1 HDV và giãn luồng sang khu thông thoáng.`
          : occ >= 60
            ? `YOLOv8n (${yoloCam.inferenceMs} ms) ghi nhận ${finalVisitors}/${zone.capacity} khách (${occ}%). Lưu lượng tăng vừa, tiếp tục giám sát.`
            : `YOLOv8n (${yoloCam.inferenceMs} ms) ghi nhận ${finalVisitors}/${zone.capacity} khách (${occ}%). Khu vực thông thoáng, sẵn sàng đón khách điều tiết.`
        : zone.recommendation;

      return {
        ...zone,
        cameraImage:
          yoloCam && yoloCam.mode === 'image' ? yoloCam.sourceUrl : zone.cameraImage,
        currentVisitors: finalVisitors,
        occupancyPct: occ,
        status,
        fps: yoloCam?.fps || zone.fps,
        activeGuides: zone.activeGuides + addedGuides,
        avgStayMinutes:
          yoloCam && yoloCam.mode === 'video'
            ? Math.max(1, Math.round((yoloCam.avgDwellSeconds / 60) * 10) / 10)
            : zone.avgStayMinutes,
        recommendation: recText,
        hotspots,
      };
    });
  }, [
    extraGuidesByZone,
    liveCheckedInVisitors,
    liveWebcamSync,
    timeSlotIdx,
    useTimelineSimulation,
    zoneYoloMap,
  ]);

  const selectedZone = useMemo(
    () => effectiveZones.find((z) => z.id === selectedZoneId) ?? effectiveZones[0],
    [effectiveZones, selectedZoneId]
  );

  const totalCurrentVisitors = useMemo(
    () => effectiveZones.reduce((sum, z) => sum + z.currentVisitors, 0),
    [effectiveZones]
  );
  const totalCapacity = useMemo(
    () => effectiveZones.reduce((sum, z) => sum + z.capacity, 0),
    [effectiveZones]
  );
  const avgOccupancyPct = Math.round((totalCurrentVisitors / Math.max(1, totalCapacity)) * 100);
  const overloadedZones = useMemo(
    () => effectiveZones.filter((z) => z.occupancyPct >= 80),
    [effectiveZones]
  );
  const busiestZone = useMemo(
    () =>
      effectiveZones.reduce(
        (best, cur) => (cur.occupancyPct > best.occupancyPct ? cur : best),
        effectiveZones[0]
      ),
    [effectiveZones]
  );

  const effectiveHourlyData = useMemo(() => {
    const extraBooked = liveTickets.reduce((sum, t) => sum + (t.quantity || 0), 0);
    return HOURLY_TRAFFIC_DATA.map((pt, idx) => {
      const bonus = idx === timeSlotIdx ? extraBooked : 0;
      const visitors = pt.visitors + bonus;
      const checkIns = pt.checkIns + (idx === timeSlotIdx ? liveCheckedInVisitors : 0);
      // Simple AI forecast combining historical pattern + booked QR surge
      const forecast = Math.round(
        pt.visitors * (idx >= 4 && idx <= 6 ? 1.06 : 0.98) + extraBooked * 0.65
      );
      return {
        ...pt,
        visitors,
        checkIns,
        forecast,
      };
    });
  }, [liveCheckedInVisitors, liveTickets, timeSlotIdx]);

  const peakHourPoint = useMemo(
    () =>
      effectiveHourlyData.reduce(
        (best, cur) => (cur.visitors > best.visitors ? cur : best),
        effectiveHourlyData[0]
      ),
    [effectiveHourlyData]
  );

  const handleDispatchGuide = (zone: ZoneCrowdItem) => {
    setExtraGuidesByZone((prev) => ({
      ...prev,
      [zone.id]: (prev[zone.id] ?? 0) + 1,
    }));
    const ts = new Date().toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    setDispatchLog((prev) => [
      {
        id: `${Date.now()}`,
        time: ts,
        text: `Đã điều động +1 HDV sang ${zone.name} (Tổng: ${zone.activeGuides + 1} HDV).`,
      },
      ...prev.slice(0, 5),
    ]);
  };

  const handleExportTrafficCsv = () => {
    const header = 'Ma_Khu,Ten_Khu_Vuc,Camera,Khach_Hien_Dien,Suc_Chua,Ty_Le_Lap_Day_Pct,Trang_Thai,HDV,Thoi_Gian_Luu_Phut\n';
    const rows = effectiveZones
      .map(
        (z) =>
          `"${z.id}","${z.name}","${z.cameraId}",${z.currentVisitors},${z.capacity},${z.occupancyPct},"${z.status}",${z.activeGuides},${z.avgStayMinutes}`
      )
      .join('\n');
    const blob = new Blob(['\uFEFF' + header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vme-luu-luong-ca-truc-${HOURLY_TRAFFIC_DATA[timeSlotIdx]?.hour.replace(':', 'h') ?? 'live'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const liveQuantitySum = useMemo(
    () => liveTickets.reduce((sum, t) => sum + (t.quantity || 0), 0),
    [liveTickets]
  );
  const liveRevenueSum = useMemo(
    () => liveTickets.reduce((sum, t) => sum + (t.totalAmountVnd || 0), 0),
    [liveTickets]
  );

  const totalSoldToday = useMemo(
    () => TICKET_TIER_BREAKDOWN.reduce((sum, t) => sum + t.ticketsSold, 0) + liveQuantitySum,
    [liveQuantitySum]
  );
  const totalRevenueToday = useMemo(
    () => TICKET_TIER_BREAKDOWN.reduce((sum, t) => sum + t.revenueVnd, 0) + liveRevenueSum,
    [liveRevenueSum]
  );
  const checkedInCount = useMemo(
    () => ticketRecords.filter((r) => r.status === 'Đã vào cổng').length,
    [ticketRecords]
  );

  const filteredTickets = useMemo(() => {
    const q = ticketSearch.trim().toLowerCase();
    return ticketRecords.filter((row) => {
      const matchStatus = ticketStatusFilter === 'Tất cả' || row.status === ticketStatusFilter;
      if (!matchStatus) return false;
      if (!q) return true;
      return (
        row.code.toLowerCase().includes(q) ||
        row.visitorName.toLowerCase().includes(q) ||
        (row.phone ?? '').toLowerCase().includes(q) ||
        (row.email ?? '').toLowerCase().includes(q) ||
        row.tierLabel.toLowerCase().includes(q)
      );
    });
  }, [ticketRecords, ticketSearch, ticketStatusFilter]);

  const handleCheckInTicket = async (code: string) => {
    const isLiveRow = liveTickets.some((r) => r.code === code);
    if (isLiveRow) {
      setLiveTickets((prev) =>
        prev.map((row) => (row.code === code ? { ...row, status: 'Đã vào cổng', isRead: true } : row))
      );
      await updateTicketBookingStatus(code, 'Đã vào cổng');
    } else {
      setBaseTicketRecords((prev) =>
        prev.map((row) => (row.code === code ? { ...row, status: 'Đã vào cổng' } : row))
      );
    }
  };

  const handleMarkSingleRead = async (code: string) => {
    setLiveTickets((prev) => prev.map((row) => (row.code === code ? { ...row, isRead: true } : row)));
    await markTicketBookingsRead(code);
  };

  const handleMarkAllRead = async () => {
    setLiveTickets((prev) => prev.map((row) => ({ ...row, isRead: true })));
    await markTicketBookingsRead();
  };

  const handleOpenBookingNotification = async (item: TicketOrderRecord) => {
    await handleMarkSingleRead(item.code);
    setActiveTab('ticketing');
    setTicketStatusFilter('Tất cả');
    setTicketSearch(item.code);
    setNotificationMenuOpen(false);
  };

  const formatBookingTimestamp = (iso?: string) => {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
    } catch {
      return '';
    }
  };

  const handleAcknowledgeAlert = (id: string) => {
    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, acknowledged: true } : a)));
  };

  const filteredZones = useMemo(
    () =>
      areaFilter === 'ALL'
        ? effectiveZones
        : effectiveZones.filter((z) => z.cameraAreaTag === areaFilter),
    [areaFilter, effectiveZones]
  );

  const renderCameraOverlay = (zone: ZoneCrowdItem, isLarge = false) => {
    const isWebcamBound = liveWebcamSync?.active && liveWebcamSync.zoneId === zone.id;
    const yoloCam = zoneYoloMap[zone.id];
    const hasYoloBoxes = Boolean(yoloCam && yoloCam.sourceWidth > 0);
    return (
      <>
        <img
          src={zone.cameraImage}
          alt={`Camera ${zone.cameraId} — ${zone.name}`}
          className={`h-full w-full ${
            hasYoloBoxes ? 'object-contain bg-[#0B1120]' : 'object-cover brightness-75 contrast-110'
          }`}
        />

        {hasYoloBoxes && yoloCam ? (
          <EnlargedYoloCanvas
            telemetry={yoloCam}
            showHeatmap={showHeatmapLayer}
            showBoxes={showHotspotLabels}
            showSafeZone={showZoneRoi}
            safeZone={roiByZoneId[zone.id] ?? DEFAULT_SAFE_ZONE_ROI}
            occupancyPct={zone.occupancyPct}
          />
        ) : (
          <>
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/90 via-[#0F172A]/20 to-[#0F172A]/55"
            />
            {showHeatmapLayer && <ZoneKdeCanvas hotspots={zone.hotspots} />}
            {showHotspotLabels && (
              <div className="absolute inset-0 pointer-events-none">
                {zone.hotspots.map((spot) => (
                  <div
                    key={`${spot.id}-pin`}
                    style={{
                      left: `${spot.xPct}%`,
                      top: `${spot.yPct}%`,
                      transform: 'translate(-50%, -50%)',
                    }}
                    className="absolute flex items-center gap-1 rounded-full border border-white/25 bg-[#0F172A]/85 px-2 py-0.5 font-mono text-[10px] text-[#F8FAFC] shadow"
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        spot.level === 'high'
                          ? 'bg-[#EF4444]'
                          : spot.level === 'medium'
                            ? 'bg-amber-400'
                            : 'bg-[#22C55E]'
                      }`}
                    />
                    <span>{spot.count}</span>
                    {isLarge && (
                      <span className="hidden sm:inline text-[#CBD5E1] font-sans">· {spot.label}</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* Camera HUD top */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
          <span
            className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold ${
              isWebcamBound || hasYoloBoxes
                ? 'bg-[#22C55E] text-[#0F172A]'
                : 'bg-[#0F172A]/85 border border-white/15 text-[#F8FAFC]'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isWebcamBound || hasYoloBoxes ? 'bg-[#0F172A] animate-pulse' : 'bg-[#22C55E]'
              }`}
            />
            {isWebcamBound
              ? `WEBCAM YOLOv8 · ${zone.fps} FPS`
              : hasYoloBoxes && yoloCam
                ? `${zone.cameraId} · YOLOv8 (${yoloCam.inferenceMs} ms)`
                : `${zone.cameraId} · ${zone.fps} FPS`}
          </span>
          <span
            className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold ${
              zone.occupancyPct >= 80
                ? 'bg-[#EF4444] text-white'
                : zone.occupancyPct >= 60
                  ? 'bg-amber-500 text-[#0F172A]'
                  : 'bg-[#22C55E] text-[#0F172A]'
            }`}
          >
            {zone.occupancyPct}% · {zone.currentVisitors}/{zone.capacity}
          </span>
        </div>
      </>
    );
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#11192C] text-[#F8FAFC] border-r border-[#334155]">
      <div className="p-5 space-y-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#22C55E] text-[#0F172A]">
              <Landmark className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate">VME Admin</div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#94A3B8] truncate">
                Operations Portal
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(false)}
            aria-label="Đóng thanh điều hướng"
            className="lg:hidden inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#94A3B8] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Điều hướng quản trị" className="space-y-1.5">
          {ADMIN_NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-3 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                  active
                    ? 'bg-[#1E293B] text-[#F8FAFC] border border-[#475569]'
                    : 'text-[#94A3B8] hover:bg-[#1E293B]/60 hover:text-[#F8FAFC] border border-transparent'
                }`}
              >
                <span className={active ? 'text-[#22C55E]' : 'text-[#94A3B8]'}>{item.icon}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2 text-xs font-semibold">
                    <span className="truncate">{item.label}</span>
                    {item.id === 'ticketing' && unreadBookings.length > 0 && (
                      <span className="inline-flex min-w-5 h-5 items-center justify-center rounded-full bg-[#22C55E] px-1.5 font-mono text-[10px] font-bold text-[#0F172A]">
                        {unreadBookings.length}
                      </span>
                    )}
                  </span>
                  <span className="block text-[11px] text-[#94A3B8] truncate">{item.subtitle}</span>
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-5 border-t border-[#334155] space-y-3">
        <div className="rounded-xl bg-[#1B2336] border border-[#334155] p-3 text-xs">
          <div className="font-semibold text-[#F8FAFC] truncate">
            {ADMIN_DEMO_CREDENTIALS.operatorName}
          </div>
          <div className="text-[11px] text-[#94A3B8] truncate">
            {ADMIN_DEMO_CREDENTIALS.email}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onBackToVisitor}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#475569] bg-[#1E293B] px-2.5 py-2 text-xs font-medium text-[#F8FAFC] hover:bg-[#334155] cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            Du khách
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/15 px-2.5 py-2 text-xs font-medium text-red-200 hover:bg-[#EF4444]/25 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            Đăng xuất
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0F172A] text-[#F8FAFC] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-68 shrink-0">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileSidebarOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-72 max-w-full h-full">{sidebarContent}</div>
        </div>
      )}

      {/* Main Operations Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 border-b border-[#334155] bg-[#0F172A]/95 backdrop-blur-md px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Mở menu quản trị"
              className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#334155] bg-[#1B2336] text-[#F8FAFC] cursor-pointer"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-semibold text-[#F8FAFC] truncate">
                {ADMIN_NAV_ITEMS.find((i) => i.id === activeTab)?.label}
              </h1>
            </div>
          </div>

          <div ref={headerNotificationsRef} className="flex items-center gap-2.5 shrink-0">
            {/* Dedicated LLM Traffic & Skeleton ROI Notification Center (beside Ticket Booking Bell) */}
            <div className="relative">
              <button
                type="button"
                data-testid="llm-alert-bell"
                onClick={() => {
                  setLlmMenuOpen((v) => !v);
                  setNotificationMenuOpen(false);
                }}
                aria-expanded={llmMenuOpen}
                aria-label={`Thông báo lưu lượng LLM (${activeLlmAlerts.length} cảnh báo chưa tiếp nhận)`}
                title="Thông báo lưu lượng & khung xương ROI (LLM)"
                className={`relative inline-flex h-9 items-center gap-1.5 rounded-xl border px-2.5 transition-colors cursor-pointer ${
                  activeLlmAlerts.length > 0
                    ? 'border-[#EF4444]/60 bg-[#EF4444]/15 text-red-100 hover:bg-[#EF4444]/25'
                    : 'border-[#334155] bg-[#1B2336] text-[#F8FAFC] hover:bg-[#1E293B]'
                }`}
              >
                <Bot
                  className={`w-4 h-4 ${
                    activeLlmAlerts.length > 0 ? 'text-[#EF4444]' : 'text-[#38BDF8]'
                  }`}
                  aria-hidden="true"
                />
                <span className="hidden md:inline text-xs font-medium whitespace-nowrap">
                  Lưu lượng LLM
                </span>
                {activeLlmAlerts.length > 0 && (
                  <span
                    data-testid="llm-alert-badge"
                    className="absolute -top-1.5 -right-1.5 inline-flex min-w-5 h-5 items-center justify-center rounded-full bg-[#EF4444] px-1 font-mono text-[10px] font-bold text-white shadow"
                  >
                    {activeLlmAlerts.length}
                  </span>
                )}
              </button>

              {llmMenuOpen && (
                <div
                  data-testid="llm-alert-popover"
                  className="absolute right-0 mt-2 w-[min(92vw,420px)] rounded-2xl border border-[#334155] bg-[#11192C] shadow-2xl z-50 overflow-hidden"
                >
                  <div className="flex items-start justify-between gap-2 border-b border-[#334155] px-4 py-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F8FAFC]">
                        <Bot className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" aria-hidden="true" />
                        <span>Thông báo Lưu lượng &amp; ROI (LLM)</span>
                      </div>
                      <div className="text-[11px] text-[#94A3B8] mt-0.5">
                        {activeLlmAlerts.length > 0
                          ? `${activeLlmAlerts.length} khu vực cần xử lý · mỗi khu chỉ báo lại sau 5 phút`
                          : 'Không có cảnh báo mới · mỗi khu báo tối đa 1 lần / 5 phút'}
                      </div>
                      {llmLastCheckedAt && (
                        <div className="font-mono text-[10px] text-[#64748B] mt-0.5">
                          Cập nhật: {new Date(llmLastCheckedAt).toLocaleTimeString('vi-VN')}
                        </div>
                      )}
                    </div>
                    {activeLlmAlerts.length > 1 && (
                      <button
                        type="button"
                        data-testid="llm-ack-all-btn"
                        onClick={handleAcknowledgeAllLlmZones}
                        className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-[#334155] bg-[#1E293B] px-2.5 py-1 text-[11px] font-medium text-[#38BDF8] hover:bg-[#334155] cursor-pointer"
                      >
                        <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        Tiếp nhận tất cả
                      </button>
                    )}
                  </div>

                  <div className="max-h-[420px] overflow-y-auto divide-y divide-[#334155]/70">
                    {activeLlmAlerts.length === 0 ? (
                      <div className="p-5 text-center space-y-1.5">
                        <CheckCircle2
                          className="w-6 h-6 text-[#22C55E] mx-auto"
                          aria-hidden="true"
                        />
                        <div className="text-xs font-medium text-[#E2E8F0]">
                          Không có cảnh báo lưu lượng mới
                        </div>
                        <p className="text-[11px] text-[#94A3B8]">
                          Tất cả khu vực đang trong ngưỡng an toàn hoặc đã được tiếp nhận trong 5 phút qua.
                        </p>
                      </div>
                    ) : (
                      activeLlmAlerts.map((alert) => (
                        <div
                          key={alert.zone_id}
                          data-testid={`llm-alert-item-${alert.zone_id}`}
                          className="p-3.5 bg-[#EF4444]/8 space-y-2"
                        >
                          <div className="flex items-start gap-2.5">
                            <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EF4444]/20 text-[#EF4444]">
                              {alert.safe_zone_intrusions > 0 ? (
                                <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                              ) : (
                                <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                              )}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-mono text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#EF4444] text-white">
                                  {alert.camera_id} · {alert.occupancy_pct}%
                                </span>
                                {alert.safe_zone_intrusions > 0 && (
                                  <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/40">
                                    Chạm ROI: {alert.safe_zone_intrusions}
                                  </span>
                                )}
                                <span className="font-mono text-[10px] text-[#94A3B8]">
                                  {alert.current_visitors}/{alert.capacity} khách
                                </span>
                              </div>
                              <div className="text-xs font-semibold text-[#F8FAFC] mt-1 leading-snug">
                                {alert.headline}
                              </div>
                            </div>
                          </div>

                          <p className="text-[11px] text-[#CBD5E1] leading-relaxed">
                            {alert.analysis}
                          </p>

                          <div className="rounded-lg border border-amber-400/30 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-200 leading-relaxed">
                            <strong className="text-amber-300">Đề xuất LLM:</strong> {alert.action}
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            <button
                              type="button"
                              data-testid={`llm-ack-btn-${alert.zone_id}`}
                              onClick={() => handleAcknowledgeLlmZone(alert.zone_id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#38BDF8] px-2.5 py-1.5 text-[11px] font-semibold text-[#0F172A] hover:bg-sky-300 transition-colors cursor-pointer"
                            >
                              <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
                              Đã tiếp nhận (ẩn 5p)
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const zone = effectiveZones.find((z) => z.id === alert.zone_id);
                                if (zone) {
                                  handleDispatchGuide(zone);
                                  setSelectedZoneId(zone.id);
                                  setActiveTab('traffic');
                                }
                                handleAcknowledgeLlmZone(alert.zone_id);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#22C55E] px-2.5 py-1.5 text-[11px] font-semibold text-[#0F172A] hover:bg-emerald-400 transition-colors cursor-pointer"
                            >
                              <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                              +1 HDV
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveTab('traffic');
                                setSelectedZoneId(alert.zone_id);
                                setLlmMenuOpen(false);
                              }}
                              className="ml-auto inline-flex items-center gap-1 rounded-lg border border-[#334155] bg-[#1B2336] px-2.5 py-1.5 text-[11px] font-medium text-[#E2E8F0] hover:border-[#38BDF8] transition-colors cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
                              Xem Cam
                            </button>
                          </div>
                        </div>
                      ))
                    )}

                    {/* Cooldown section: zones already acknowledged (silenced for 5 minutes) */}
                    {cooldownLlmZones.length > 0 && (
                      <div
                        data-testid="llm-cooldown-section"
                        className="p-3.5 bg-[#0B1222]/80 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-wider text-[#94A3B8]">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3 text-[#38BDF8]" aria-hidden="true" />
                            Đã tiếp nhận · tạm ẩn 5 phút ({cooldownLlmZones.length})
                          </span>
                        </div>
                        <div className="space-y-1.5">
                          {cooldownLlmZones.map((item) => (
                            <div
                              key={item.zoneId}
                              data-testid={`llm-cooldown-item-${item.zoneId}`}
                              className="flex items-center justify-between gap-2 rounded-lg border border-[#334155]/80 bg-[#11192C] px-2.5 py-1.5 text-[11px]"
                            >
                              <div className="min-w-0">
                                <span className="font-mono font-semibold text-[#CBD5E1]">
                                  {item.cameraId}
                                </span>
                                <span className="text-[#94A3B8]"> · {item.zoneName}</span>
                              </div>
                              <span className="shrink-0 rounded-full border border-[#38BDF8]/35 bg-[#38BDF8]/10 px-2 py-0.5 font-mono text-[10px] text-[#38BDF8]">
                                Báo lại sau {formatCooldownRemaining(item.remainingMs)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Ticket Booking Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotificationMenuOpen((v) => !v);
                  setLlmMenuOpen(false);
                }}
                aria-label={`Thông báo đặt vé (${unreadBookings.length} chưa đọc)`}
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#334155] bg-[#1B2336] text-[#F8FAFC] hover:bg-[#1E293B] transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" aria-hidden="true" />
                {unreadBookings.length > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 inline-flex min-w-5 h-5 items-center justify-center rounded-full bg-[#EF4444] px-1 font-mono text-[10px] font-bold text-white shadow">
                    {unreadBookings.length}
                  </span>
                )}
              </button>

              {notificationMenuOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-[#334155] bg-[#11192C] shadow-2xl z-50 overflow-hidden">
                  <div className="flex items-center justify-between gap-2 border-b border-[#334155] px-4 py-3">
                    <div>
                      <div className="text-xs font-semibold text-[#F8FAFC]">
                        Thông báo Đặt vé Mới
                      </div>
                      <div className="text-[11px] text-[#94A3B8]">
                        {unreadBookings.length > 0
                          ? `${unreadBookings.length} đơn chưa đọc`
                          : 'Đã xem tất cả thông báo'}
                      </div>
                    </div>
                    {unreadBookings.length > 0 && (
                      <button
                        type="button"
                        onClick={() => void handleMarkAllRead()}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#334155] bg-[#1E293B] px-2.5 py-1 text-[11px] font-medium text-[#22C55E] hover:bg-[#334155] cursor-pointer"
                      >
                        <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        Đánh dấu tất cả đã đọc
                      </button>
                    )}
                  </div>

                  <div className="max-h-96 overflow-y-auto divide-y divide-[#334155]/70">
                    {liveTickets.length === 0 ? (
                      <div className="p-5 text-center text-xs text-[#94A3B8]">
                        Chưa có đơn đặt vé trực tuyến mới nào.
                      </div>
                    ) : (
                      liveTickets.slice(0, 12).map((item) => (
                        <button
                          key={item.code}
                          type="button"
                          onClick={() => void handleOpenBookingNotification(item)}
                          className={`w-full text-left p-3.5 transition-colors cursor-pointer hover:bg-[#1E293B]/80 ${
                            !item.isRead ? 'bg-[#22C55E]/10' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#F8FAFC] truncate">
                              {item.visitorName}
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {!item.isRead && (
                                <span className="rounded-full bg-[#22C55E] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#0F172A]">
                                  Mới
                                </span>
                              )}
                              {item.createdAt && (
                                <span className="font-mono text-[10px] text-[#94A3B8]">
                                  Đặt lúc: {formatBookingTimestamp(item.createdAt)}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[#CBD5E1]">
                            <span className="font-mono text-[#22C55E]">{item.code}</span>
                            <span>{item.quantity} khách</span>
                            <span className="font-mono">
                              {item.totalAmountVnd.toLocaleString('vi-VN')} ₫
                            </span>
                          </div>

                          <div className="mt-1 text-[11px] text-[#94A3B8]">
                            {item.tierLabel} · {item.visitDate ? `${item.visitDate} · ` : ''}
                            {item.timeSlot}
                          </div>

                          {(item.phone || item.email) && (
                            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-[#94A3B8]">
                              {item.phone && <span>SĐT: {item.phone}</span>}
                              {item.email && <span className="truncate">Email: {item.email}</span>}
                            </div>
                          )}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#22C55E]/40 bg-[#22C55E]/15 px-2.5 sm:px-3 py-1 font-mono text-[11px] text-[#22C55E]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" aria-hidden="true" />
              <span className="sm:hidden">Live</span>
              <span className="hidden sm:inline">Đồng bộ Vé Trực tuyến</span>
            </span>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 space-y-6 max-w-7xl w-full mx-auto">
          {unreadBookings.length > 0 && (
            <section
              aria-label="Thông báo đặt vé mới"
              className="rounded-2xl border border-[#22C55E]/50 bg-[#22C55E]/10 p-4 sm:p-5 space-y-3"
            >
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#22C55E] px-2.5 py-0.5 text-[11px] font-bold text-[#0F172A]">
                      <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                      Thông báo đặt vé mới ({unreadBookings.length})
                    </span>
                    <span className="font-mono text-xs text-[#22C55E] font-semibold">
                      {unreadBookings[0].code}
                    </span>
                    {unreadBookings[0].createdAt && (
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#94A3B8]">
                        <Clock className="w-3 h-3" aria-hidden="true" />
                        Đặt lúc: {formatBookingTimestamp(unreadBookings[0].createdAt)}
                      </span>
                    )}
                  </div>

                  <div className="text-sm font-semibold text-[#F8FAFC]">
                    Khách đặt: {unreadBookings[0].visitorName} · {unreadBookings[0].quantity} khách ·{' '}
                    <span className="font-mono text-[#22C55E]">
                      {unreadBookings[0].totalAmountVnd.toLocaleString('vi-VN')} ₫
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#CBD5E1]">
                    <span>Hạng vé: {unreadBookings[0].tierLabel}</span>
                    <span>
                      Thời gian:{' '}
                      <strong className="font-mono text-[#F8FAFC]">
                        {unreadBookings[0].visitDate ? `${unreadBookings[0].visitDate} · ` : ''}
                        {unreadBookings[0].timeSlot}
                      </strong>
                    </span>
                    {unreadBookings[0].hasGuide && <span>Có thuyết minh viên</span>}
                    {unreadBookings[0].phone && (
                      <span className="inline-flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5 text-[#22C55E]" aria-hidden="true" />
                        {unreadBookings[0].phone}
                      </span>
                    )}
                    {unreadBookings[0].email && (
                      <span className="inline-flex items-center gap-1">
                        <Mail className="w-3.5 h-3.5 text-[#22C55E]" aria-hidden="true" />
                        {unreadBookings[0].email}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleOpenBookingNotification(unreadBookings[0])}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#22C55E] px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#16A34A] transition-colors cursor-pointer"
                  >
                    Xem &amp; Soát vé
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleMarkAllRead()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#475569] bg-[#1E293B] px-3.5 py-2 text-xs font-medium text-[#F8FAFC] hover:bg-[#334155] transition-colors cursor-pointer"
                  >
                    Đánh dấu đã đọc
                  </button>
                </div>
              </div>
            </section>
          )}
          {/* TAB 1: VISITOR TRAFFIC & CROWD HEATMAP */}
          {activeTab === 'traffic' && (
            <>
              {/* KPI Strip (100% Dynamic: synced with Webcam AI + QR Check-in + Time Slot) */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-2xl border border-[#334155] bg-[#1B2336] p-4 space-y-1">
                  <div className="text-xs text-[#94A3B8]">Khách đang tham quan</div>
                  <div className="font-mono text-2xl font-semibold text-[#F8FAFC]">
                    {totalCurrentVisitors}
                  </div>
                  <div className="text-[11px] text-[#22C55E] inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" aria-hidden="true" />
                    Sức chứa chuẩn {totalCapacity} lượt
                  </div>
                </div>

                <div className="rounded-2xl border border-[#334155] bg-[#1B2336] p-4 space-y-1">
                  <div className="text-xs text-[#94A3B8]">Tỉ lệ lấp đầy toàn khu</div>
                  <div className="font-mono text-2xl font-semibold text-[#F8FAFC]">
                    {avgOccupancyPct}%
                  </div>
                  <div className="text-[11px] text-[#94A3B8]">
                    Khung {HOURLY_TRAFFIC_DATA[timeSlotIdx]?.hour} · 5 phân khu VME
                  </div>
                </div>

                <div className="rounded-2xl border border-[#334155] bg-[#1B2336] p-4 space-y-1">
                  <div className="text-xs text-[#94A3B8]">Khu vực tải cao nhất</div>
                  <div
                    className={`font-mono text-2xl font-semibold ${
                      busiestZone.occupancyPct >= 80
                        ? 'text-[#EF4444]'
                        : busiestZone.occupancyPct >= 60
                          ? 'text-amber-400'
                          : 'text-[#22C55E]'
                    }`}
                  >
                    {busiestZone.occupancyPct}%
                  </div>
                  <div className="text-[11px] text-[#CBD5E1] truncate">{busiestZone.name}</div>
                </div>

                <div className="rounded-2xl border border-[#334155] bg-[#1B2336] p-4 space-y-1">
                  <div className="text-xs text-[#94A3B8]">Điểm cảnh báo (≥ 80%)</div>
                  <div className="font-mono text-2xl font-semibold text-[#EF4444]">
                    {overloadedZones.length} khu
                  </div>
                  <div className="text-[11px] text-[#CBD5E1]">
                    {liveWebcamSync?.active
                      ? `Webcam AI đồng bộ: ${liveWebcamSync.updatedAt}`
                      : 'Cần điều phối luồng khách'}
                  </div>
                </div>
              </div>

              {/* REAL-TIME WEBCAM / CCTV YOLOv8n ANALYZER + GAUSSIAN KDE + INTERACTIVE ROI */}
              <WebcamCrowdAnalyzer
                zones={effectiveZones}
                defaultZoneId={selectedZone.id}
                roiByZoneId={roiByZoneId}
                onChangeZoneRoi={handleChangeZoneRoi}
                onSyncZoneMetrics={(sync) => {
                  setLiveWebcamSync(sync);
                  if (sync?.active && sync.zoneId !== selectedZoneId) {
                    setSelectedZoneId(sync.zoneId);
                  }
                }}
              />

              {/* LLM CAMERA SUPERVISOR (Llama-3.3-70B readings -> header LLM Notification Center) */}
              <LlmCameraSupervisor
                zones={effectiveZones}
                liveWebcamSync={liveWebcamSync}
                yoloActiveZoneIds={Object.keys(zoneYoloMap)}
                zoneRoiIntrusions={zoneRoiIntrusions}
                timeSlotLabel={
                  useTimelineSimulation
                    ? HOURLY_TRAFFIC_DATA[timeSlotIdx]?.hour ?? 'LIVE'
                    : 'YOLOv8-pose 5-CAM LIVE'
                }
                acknowledgedUntilByZone={llmAckUntilByZone}
                nowMs={nowMs}
                onAlertsUpdated={handleLlmAlertsUpdated}
                onAcknowledgeZone={handleAcknowledgeLlmZone}
                onOpenNotificationCenter={() => {
                  setLlmMenuOpen(true);
                  setNotificationMenuOpen(false);
                }}
                onSelectZone={(zoneId) => setSelectedZoneId(zoneId)}
                onDispatchGuide={handleDispatchGuide}
              />

              {/* 5-Zone Multi-Camera YOLOv8n KDE Grid OR 2D Floorplan Flow Map */}
              <div className="rounded-2xl border border-[#334155] bg-[#1B2336] p-5 space-y-5">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                  <div>
                    <h2 className="text-sm sm:text-base font-semibold text-[#F8FAFC] inline-flex items-center gap-2">
                      {zoneViewMode === 'cameras' ? (
                        <Camera className="w-4 h-4 text-[#22C55E]" aria-hidden="true" />
                      ) : (
                        <MapIcon className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
                      )}
                      {zoneViewMode === 'cameras'
                        ? '5 Luồng Camera Phân Khu — YOLOv8n-pose (17 Khớp xương) & Bản đồ nhiệt KDE'
                        : 'Bản đồ Mặt bằng 2D Khuôn viên VME & Luồng Di chuyển'}
                    </h2>
                    <p className="text-xs text-[#94A3B8]">
                      Cả 5 camera đều chạy trực tiếp YOLOv8n-pose (17 khớp xương); chỉ cảnh báo khi khớp hoặc đoạn xương của khách chạm vào vùng ROI kéo thả.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {/* View Switcher: Camera Grid vs 2D Floorplan */}
                    <div
                      role="group"
                      aria-label="Chế độ xem phân khu"
                      className="inline-flex rounded-lg border border-[#334155] bg-[#0F172A] p-0.5"
                    >
                      <button
                        type="button"
                        onClick={() => setZoneViewMode('cameras')}
                        className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                          zoneViewMode === 'cameras'
                            ? 'bg-[#22C55E] text-[#0F172A] font-semibold'
                            : 'text-[#CBD5E1] hover:text-white'
                        }`}
                      >
                        <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                        5 Cam YOLOv8
                      </button>
                      <button
                        type="button"
                        onClick={() => setZoneViewMode('floorplan')}
                        className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                          zoneViewMode === 'floorplan'
                            ? 'bg-[#38BDF8] text-[#0F172A] font-semibold'
                            : 'text-[#CBD5E1] hover:text-white'
                        }`}
                      >
                        <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
                        Mặt bằng 2D
                      </button>
                    </div>

                    {zoneViewMode === 'cameras' && (
                      <>
                        <div
                          role="group"
                          aria-label="Lọc camera theo phân khu"
                          className="flex flex-wrap gap-1.5"
                        >
                          {(
                            [
                              { id: 'ALL', label: 'Tất cả (5)' },
                              { id: 'Khu A', label: 'Khu A' },
                              { id: 'Khu B', label: 'Khu B' },
                              { id: 'Khu C', label: 'Khu C' },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setAreaFilter(opt.id)}
                              className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                                areaFilter === opt.id
                                  ? 'bg-[#22C55E] text-[#0F172A] font-semibold'
                                  : 'border border-[#334155] bg-[#0F172A] text-[#CBD5E1] hover:border-[#475569]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={() => setShowHeatmapLayer((v) => !v)}
                          aria-pressed={showHeatmapLayer}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                            showHeatmapLayer
                              ? 'border-amber-400/60 bg-amber-500/15 text-amber-300'
                              : 'border-[#334155] bg-[#0F172A] text-[#94A3B8]'
                          }`}
                        >
                          <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                          Lớp nhiệt KDE
                        </button>

                        <button
                          type="button"
                          onClick={() => setShowHotspotLabels((v) => !v)}
                          aria-pressed={showHotspotLabels}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                            showHotspotLabels
                              ? 'border-[#38BDF8]/60 bg-[#38BDF8]/15 text-sky-300'
                              : 'border-[#334155] bg-[#0F172A] text-[#94A3B8]'
                          }`}
                        >
                          <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                          Khung YOLOv8
                        </button>

                        <button
                          type="button"
                          onClick={() => setShowZoneRoi((v) => !v)}
                          aria-pressed={showZoneRoi}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                            showZoneRoi
                              ? 'border-[#EF4444]/60 bg-[#EF4444]/15 text-red-300'
                              : 'border-[#334155] bg-[#0F172A] text-[#94A3B8]'
                          }`}
                        >
                          <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                          Vùng ROI
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setUseTimelineSimulation(false);
                            setIsPlayingTimeline(false);
                            setYoloScanVersion((v) => v + 1);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#22C55E]/50 bg-[#22C55E]/15 px-2.5 py-1.5 text-xs font-semibold text-[#22C55E] hover:bg-[#22C55E]/25 transition-colors cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                          Quét YOLOv8 (5 Cam)
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={handleExportTrafficCsv}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#334155] bg-[#0F172A] px-2.5 py-1.5 text-xs font-medium text-[#CBD5E1] hover:border-[#22C55E] transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-[#22C55E]" aria-hidden="true" />
                      Xuất CSV
                    </button>
                  </div>
                </div>

                {/* Live YOLOv8 vs Time-Lapse Control Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border border-[#334155] bg-[#0F172A] px-3.5 py-2.5">
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setUseTimelineSimulation(true);
                        setIsPlayingTimeline((v) => !v);
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        isPlayingTimeline
                          ? 'bg-amber-500 text-[#0F172A]'
                          : 'bg-[#1B2336] border border-[#334155] text-[#F8FAFC] hover:border-[#22C55E]'
                      }`}
                    >
                      {isPlayingTimeline ? (
                        <>
                          <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                          Tạm dừng
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5 text-[#22C55E]" aria-hidden="true" />
                          Tua mật độ theo giờ
                        </>
                      )}
                    </button>
                    <span className="font-mono text-xs font-semibold text-[#22C55E] min-w-[74px]">
                      {useTimelineSimulation
                        ? HOURLY_TRAFFIC_DATA[timeSlotIdx]?.hour
                        : 'YOLOv8 LIVE'}
                    </span>
                    {useTimelineSimulation && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsPlayingTimeline(false);
                          setUseTimelineSimulation(false);
                        }}
                        className="rounded-md border border-[#22C55E]/40 bg-[#22C55E]/15 px-2 py-1 text-[10px] font-semibold text-[#22C55E] cursor-pointer"
                      >
                        Về YOLOv8 thật
                      </button>
                    )}
                  </div>
                  <div className="flex-1 flex items-center gap-3">
                    <span className="font-mono text-[10px] text-[#94A3B8]">08:30</span>
                    <input
                      type="range"
                      min={0}
                      max={HOURLY_TRAFFIC_DATA.length - 1}
                      value={timeSlotIdx}
                      onChange={(e) => {
                        setIsPlayingTimeline(false);
                        setUseTimelineSimulation(true);
                        setTimeSlotIdx(Number(e.target.value));
                      }}
                      aria-label="Chọn khung giờ mô phỏng mật độ khách"
                      className="w-full accent-[#22C55E] cursor-pointer"
                    />
                    <span className="font-mono text-[10px] text-[#94A3B8]">17:30</span>
                  </div>
                </div>

                {zoneViewMode === 'floorplan' ? (
                  <FloorplanFlowMap
                    zones={effectiveZones}
                    selectedZoneId={selectedZone.id}
                    liveZoneId={liveWebcamSync?.active ? liveWebcamSync.zoneId : null}
                    onSelectZone={(z) => setSelectedZoneId(z.id)}
                  />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {filteredZones.map((zone) => (
                      <ZoneYoloCameraFeed
                        key={zone.id}
                        zone={zone}
                        isSelected={selectedZone.id === zone.id}
                        isWebcamBound={Boolean(
                          liveWebcamSync?.active && liveWebcamSync.zoneId === zone.id
                        )}
                        showHeatmap={showHeatmapLayer}
                        showBoxes={showHotspotLabels}
                        showSafeZone={showZoneRoi}
                        safeZone={roiByZoneId[zone.id] ?? DEFAULT_SAFE_ZONE_ROI}
                        confidenceThreshold={0.25}
                        scanVersion={yoloScanVersion}
                        onSelect={() => setSelectedZoneId(zone.id)}
                        onTelemetryUpdate={handleZoneYoloTelemetry}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Enlarged Selected Camera Heatmap & Actionable Dispatch Inspector */}
              <div className="grid lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-7 rounded-2xl border border-[#334155] bg-[#1B2336] p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-[11px] uppercase tracking-wider text-[#22C55E]">
                        Phân tích chi tiết · {selectedZone.cameraId}
                      </span>
                      <h3 className="text-base sm:text-lg font-semibold text-[#F8FAFC]">
                        {selectedZone.name}
                      </h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#CBD5E1]">
                      <button
                        type="button"
                        onClick={() => setShowZoneRoi((v) => !v)}
                        aria-pressed={showZoneRoi}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-medium cursor-pointer ${
                          showZoneRoi
                            ? 'border-[#38BDF8]/60 bg-[#38BDF8]/15 text-sky-300'
                            : 'border-[#334155] bg-[#0F172A] text-[#94A3B8]'
                        }`}
                      >
                        <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                        {showZoneRoi ? 'Đang sửa ROI (Kéo thả)' : 'Bật sửa ROI'}
                      </button>
                      {showZoneRoi && (
                        <button
                          type="button"
                          onClick={() => handleChangeZoneRoi(selectedZone.id, DEFAULT_SAFE_ZONE_ROI)}
                          className="rounded-lg border border-[#334155] bg-[#0F172A] px-2 py-1 text-[11px] text-[#CBD5E1] hover:border-[#38BDF8] cursor-pointer"
                        >
                          Đặt lại ROI
                        </button>
                      )}
                      {(zoneRoiIntrusions[selectedZone.id] ?? 0) > 0 && (
                        <span className="rounded-md bg-[#EF4444] px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                          Khung xương chạm ROI: {zoneRoiIntrusions[selectedZone.id]} khách
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-[#334155] bg-[#0B1120]">
                    {renderCameraOverlay(selectedZone, true)}
                    {showZoneRoi && (
                      <InteractiveRoiEditor
                        roi={roiByZoneId[selectedZone.id] ?? DEFAULT_SAFE_ZONE_ROI}
                        onChange={(nextRoi) => handleChangeZoneRoi(selectedZone.id, nextRoi)}
                        sourceWidth={zoneYoloMap[selectedZone.id]?.sourceWidth ?? 1280}
                        sourceHeight={zoneYoloMap[selectedZone.id]?.sourceHeight ?? 720}
                        intrusionCount={zoneRoiIntrusions[selectedZone.id] ?? 0}
                        label={`ROI ${selectedZone.cameraId}`}
                      />
                    )}
                  </div>

                  <div className="grid sm:grid-cols-3 gap-2.5 text-xs">
                    {selectedZone.hotspots.map((spot) => (
                      <div
                        key={spot.id}
                        className="rounded-xl border border-[#334155] bg-[#0F172A] px-3 py-2.5 flex items-center justify-between gap-2"
                      >
                        <span className="text-[#CBD5E1] truncate">{spot.label}</span>
                        <span className="font-mono font-semibold text-[#F8FAFC] shrink-0">
                          {spot.count} khách
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Detail Dispatch Panel */}
                <aside className="lg:col-span-5 rounded-2xl border border-[#334155] bg-[#1B2336] p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2 border-b border-[#334155] pb-3">
                    <div>
                      <span className="font-mono text-[11px] uppercase tracking-wider text-[#22C55E]">
                        Chi tiết Điều phối Khu vực
                      </span>
                      <h3 className="text-lg font-semibold text-[#F8FAFC] mt-0.5">
                        {selectedZone.name}
                      </h3>
                    </div>
                    <ArrowUpRight className="w-5 h-5 text-[#94A3B8]" aria-hidden="true" />
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="rounded-xl bg-[#0F172A] border border-[#334155] p-3">
                      <div className="text-[#94A3B8]">Đang hiện diện</div>
                      <div className="font-mono text-lg font-semibold text-[#F8FAFC] mt-0.5">
                        {selectedZone.currentVisitors} / {selectedZone.capacity}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#0F172A] border border-[#334155] p-3">
                      <div className="text-[#94A3B8]">Thuyết minh viên</div>
                      <div className="font-mono text-lg font-semibold text-[#F8FAFC] mt-0.5">
                        {selectedZone.activeGuides} HDV
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#0F172A] border border-[#334155] p-3">
                      <div className="text-[#94A3B8]">Thời gian lưu TB</div>
                      <div className="font-mono text-sm font-semibold text-[#F8FAFC] mt-0.5">
                        {selectedZone.avgStayMinutes} phút
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#0F172A] border border-[#334155] p-3">
                      <div className="text-[#94A3B8]">Camera giám sát</div>
                      <div className="font-mono text-sm font-semibold text-[#22C55E] mt-0.5">
                        {selectedZone.cameraId}
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#475569] bg-[#1E293B] p-4 text-xs space-y-2.5">
                    <div className="font-semibold text-[#F8FAFC]">Khuyến nghị vận hành:</div>
                    <p className="text-[#CBD5E1] leading-relaxed">{selectedZone.recommendation}</p>
                    <button
                      type="button"
                      onClick={() => handleDispatchGuide(selectedZone)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#22C55E] px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-emerald-400 transition-colors cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                      Điều động +1 HDV sang khu này
                    </button>
                  </div>

                  {dispatchLog.length > 0 && (
                    <div className="rounded-xl border border-[#334155] bg-[#0F172A] p-3 space-y-1.5">
                      <div className="font-mono text-[10px] uppercase tracking-wider text-[#94A3B8]">
                        Nhật ký điều phối ca trực
                      </div>
                      {dispatchLog.map((entry) => (
                        <div key={entry.id} className="text-[11px] text-[#CBD5E1] flex gap-2">
                          <span className="font-mono text-[#22C55E] shrink-0">{entry.time}</span>
                          <span>{entry.text}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </aside>
              </div>

              {/* Hourly Traffic & AI Forecast AreaChart + Dwell Time Ranking */}
              <div className="grid lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 rounded-2xl border border-[#334155] bg-[#1B2336] p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm sm:text-base font-semibold text-[#F8FAFC]">
                        Lưu lượng Thực tế, Check-in QR &amp; Dự báo AI (08:30 – 17:30)
                      </h2>
                      <p className="text-xs text-[#94A3B8]">
                        Đồng bộ tự động số vé đặt trực tuyến ({liveTickets.length} đơn live) vào mô hình dự báo tải
                      </p>
                    </div>
                    <span className="font-mono text-xs text-[#22C55E]">
                      Cao điểm {peakHourPoint.hour} · {peakHourPoint.visitors} khách
                    </span>
                  </div>

                  <div className="h-72 w-full min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={effectiveHourlyData}>
                        <defs>
                          <linearGradient id="visitorFlowGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#22C55E" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="#22C55E" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                        <XAxis dataKey="hour" stroke="#94A3B8" fontSize={12} />
                        <YAxis stroke="#94A3B8" fontSize={12} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0F172A',
                            borderColor: '#475569',
                            borderRadius: '10px',
                            color: '#F8FAFC',
                            fontSize: '12px',
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="visitors"
                          name="Khách hiện diện"
                          stroke="#22C55E"
                          strokeWidth={2}
                          fill="url(#visitorFlowGrad)"
                        />
                        <Area
                          type="monotone"
                          dataKey="forecast"
                          name="Dự báo AI"
                          stroke="#F59E0B"
                          strokeWidth={2}
                          strokeDasharray="5 4"
                          fillOpacity={0}
                        />
                        <Area
                          type="monotone"
                          dataKey="checkIns"
                          name="Lượt Check-in QR"
                          stroke="#38BDF8"
                          strokeWidth={2}
                          fillOpacity={0}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Dwell Time Comparison by Zone */}
                <div className="lg:col-span-4 rounded-2xl border border-[#334155] bg-[#1B2336] p-5 space-y-4">
                  <div>
                    <h2 className="text-sm sm:text-base font-semibold text-[#F8FAFC]">
                      Thời gian Lưu chân TB (Dwell Time)
                    </h2>
                    <p className="text-xs text-[#94A3B8]">
                      Đơn vị: phút/lượt tham quan theo 5 phân khu
                    </p>
                  </div>

                  <div className="h-72 w-full min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={effectiveZones.map((z) => ({
                          name: z.cameraId,
                          dwell: z.avgStayMinutes,
                        }))}
                        layout="vertical"
                        margin={{ left: 8, right: 16 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                        <XAxis type="number" stroke="#94A3B8" fontSize={11} />
                        <YAxis dataKey="name" type="category" stroke="#CBD5E1" fontSize={11} width={76} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0F172A',
                            borderColor: '#475569',
                            borderRadius: '8px',
                            color: '#F8FAFC',
                            fontSize: '12px',
                          }}
                        />
                        <Bar
                          dataKey="dwell"
                          name="Thời gian lưu (phút)"
                          fill="#38BDF8"
                          radius={[0, 6, 6, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* TAB 2: TICKETING CONTROL & SALES ANALYTICS */}
          {activeTab === 'ticketing' && (
            <>
              {/* KPI Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-2xl border border-[#334155] bg-[#1B2336] p-4 space-y-1">
                  <div className="text-xs text-[#94A3B8]">Tổng vé phát hành hôm nay</div>
                  <div className="font-mono text-2xl font-semibold text-[#F8FAFC]">
                    {totalSoldToday.toLocaleString('vi-VN')}
                  </div>
                  <div className="text-[11px] text-[#22C55E]">Theo 5 hạng vé VME</div>
                </div>

                <div className="rounded-2xl border border-[#334155] bg-[#1B2336] p-4 space-y-1">
                  <div className="text-xs text-[#94A3B8]">Doanh thu bán vé (ước tính)</div>
                  <div className="font-mono text-2xl font-semibold text-[#22C55E]">
                    {(totalRevenueToday / 1000000).toFixed(1)} tr ₫
                  </div>
                  <div className="text-[11px] text-[#94A3B8]">Chưa tính phụ thu thuyết minh</div>
                </div>

                <div className="rounded-2xl border border-[#334155] bg-[#1B2336] p-4 space-y-1">
                  <div className="text-xs text-[#94A3B8]">Đơn đã soát cổng QR</div>
                  <div className="font-mono text-2xl font-semibold text-[#F8FAFC]">
                    {checkedInCount}/{ticketRecords.length} đơn
                  </div>
                  <div className="text-[11px] text-[#CBD5E1]">Cập nhật tương tác tại bảng</div>
                </div>

                <div className="rounded-2xl border border-[#334155] bg-[#1B2336] p-4 space-y-1">
                  <div className="text-xs text-[#94A3B8]">Đoàn đặt HDV (≤30/đoàn)</div>
                  <div className="font-mono text-2xl font-semibold text-[#F8FAFC]">
                    {ticketRecords.filter((r) => r.hasGuide).length} đoàn
                  </div>
                  <div className="text-[11px] text-[#94A3B8]">200k VI · 300k Ngoại ngữ</div>
                </div>
              </div>

              {/* Weekly Revenue Chart + Ticket Tier Breakdown */}
              <div className="grid lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 rounded-2xl border border-[#334155] bg-[#1B2336] p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm sm:text-base font-semibold text-[#F8FAFC] inline-flex items-center gap-2">
                        <BarChart3 className="w-4 h-4 text-[#22C55E]" aria-hidden="true" />
                        Thống kê Vé bán theo Ngày trong Tuần
                      </h2>
                      <p className="text-xs text-[#94A3B8]">
                        Thứ Hai đóng cửa bảo trì định kỳ (0 vé) · Cuối tuần tăng cao nhờ Rối nước
                      </p>
                    </div>
                  </div>

                  <div className="h-72 w-full min-w-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={WEEKLY_TICKET_SALES}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                        <XAxis dataKey="day" stroke="#94A3B8" fontSize={12} />
                        <YAxis stroke="#94A3B8" fontSize={12} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0F172A',
                            borderColor: '#475569',
                            borderRadius: '10px',
                            color: '#F8FAFC',
                            fontSize: '12px',
                          }}
                        />
                        <Bar
                          dataKey="tickets"
                          name="Số vé bán (lượt)"
                          fill="#22C55E"
                          radius={[6, 6, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="lg:col-span-5 rounded-2xl border border-[#334155] bg-[#1B2336] p-5 space-y-4">
                  <h2 className="text-sm sm:text-base font-semibold text-[#F8FAFC]">
                    Cơ cấu Theo Biểu giá Chính thức VME
                  </h2>
                  <div className="space-y-3.5">
                    {TICKET_TIER_BREAKDOWN.map((item) => (
                      <div key={item.tier} className="space-y-1.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-[#F8FAFC] truncate">{item.tier}</span>
                          <span className="font-mono text-[#CBD5E1] shrink-0">
                            {item.ticketsSold} vé ({item.sharePct}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-[#272F42] overflow-hidden">
                          <div
                            className="h-full bg-[#22C55E]"
                            style={{ width: `${item.sharePct}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-[11px] text-[#94A3B8]">
                          <span>Đơn giá: {item.unitPriceLabel}</span>
                          <span className="font-mono">
                            {item.revenueVnd.toLocaleString('vi-VN')} ₫
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Interactive Ticket Control & QR Check-in Table */}
              <div className="rounded-2xl border border-[#334155] bg-[#1B2336] p-5 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                  <div>
                    <h2 className="text-sm sm:text-base font-semibold text-[#F8FAFC] inline-flex items-center gap-2">
                      <QrCode className="w-4 h-4 text-[#22C55E]" aria-hidden="true" />
                      Kiểm soát Bán vé &amp; Soát QR Cổng vào
                    </h2>
                    <p className="text-xs text-[#94A3B8]">
                      Nhân viên cổng soát vé theo mã QR hoặc tìm tên trưởng đoàn
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search
                        className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <label htmlFor="admin-ticket-search" className="sr-only">
                        Tìm mã vé hoặc tên khách
                      </label>
                      <input
                        id="admin-ticket-search"
                        type="search"
                        value={ticketSearch}
                        onChange={(e) => setTicketSearch(e.target.value)}
                        placeholder="Tìm mã vé, tên khách..."
                        className="h-9 rounded-lg border border-[#475569] bg-[#0F172A] pl-9 pr-3 text-xs text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#22C55E] focus:outline-none"
                      />
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {(['Tất cả', 'Chờ check-in', 'Đã vào cổng', 'Đã hủy'] as const).map(
                        (st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setTicketStatusFilter(st)}
                            className={`rounded-lg px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                              ticketStatusFilter === st
                                ? 'bg-[#22C55E] text-[#0F172A] font-semibold'
                                : 'border border-[#334155] bg-[#0F172A] text-[#CBD5E1] hover:border-[#475569]'
                            }`}
                          >
                            {st}
                          </button>
                        )
                      )}
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#334155] text-[#94A3B8] font-mono uppercase text-[11px]">
                        <th className="py-3 pr-4">Mã vé</th>
                        <th className="py-3 pr-4">Khách / Đoàn</th>
                        <th className="py-3 pr-4">Hạng vé</th>
                        <th className="py-3 pr-4">Khung giờ</th>
                        <th className="py-3 pr-4">Thời gian đặt</th>
                        <th className="py-3 pr-4">SL</th>
                        <th className="py-3 pr-4">Thành tiền</th>
                        <th className="py-3 pr-4">Trạng thái</th>
                        <th className="py-3 text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#334155]/70">
                      {filteredTickets.map((row) => (
                        <tr key={row.code} className="hover:bg-[#1E293B]/60">
                          <td className="py-3 pr-4 font-mono text-[#F8FAFC] whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              <span>{row.code}</span>
                              {row.isLive && !row.isRead && (
                                <span className="rounded-full bg-[#22C55E] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#0F172A]">
                                  Mới
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 pr-4 text-[#F8FAFC]">
                            <div className="font-medium">{row.visitorName}</div>
                            {(row.phone || row.email || row.visitDate) && (
                              <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-[#94A3B8]">
                                {row.phone && <span>SĐT: {row.phone}</span>}
                                {row.email && <span>Email: {row.email}</span>}
                                {row.visitDate && <span>Ngày: {row.visitDate}</span>}
                              </div>
                            )}
                          </td>
                          <td className="py-3 pr-4 text-[#CBD5E1] whitespace-nowrap">
                            {row.tierLabel}
                          </td>
                          <td className="py-3 pr-4 font-mono text-[#CBD5E1] whitespace-nowrap">
                            {row.timeSlot}
                          </td>
                          <td className="py-3 pr-4 font-mono text-[#CBD5E1] whitespace-nowrap">
                            {row.createdAt ? formatBookingTimestamp(row.createdAt) : '—'}
                          </td>
                          <td className="py-3 pr-4 font-mono text-[#F8FAFC]">{row.quantity}</td>
                          <td className="py-3 pr-4 font-mono text-[#F8FAFC] whitespace-nowrap">
                            {row.totalAmountVnd.toLocaleString('vi-VN')} ₫
                          </td>
                          <td className="py-3 pr-4 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                row.status === 'Đã vào cổng'
                                  ? 'bg-[#22C55E]/15 text-[#22C55E]'
                                  : row.status === 'Chờ check-in'
                                    ? 'bg-amber-500/15 text-amber-300'
                                    : 'bg-[#EF4444]/15 text-red-300'
                              }`}
                            >
                              {row.status}
                            </span>
                          </td>
                          <td className="py-3 text-right whitespace-nowrap">
                            {row.status === 'Chờ check-in' ? (
                              <button
                                type="button"
                                onClick={() => void handleCheckInTicket(row.code)}
                                className="rounded-lg bg-[#22C55E] px-3 py-1.5 text-[11px] font-semibold text-[#0F172A] hover:bg-[#16A34A] transition-colors cursor-pointer"
                              >
                                Soát vé vào cổng
                              </button>
                            ) : (
                              <span className="text-[11px] text-[#64748B]">—</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* TAB 3: ARTIFACT SECURITY & CONSERVATION MONITORING */}
          {activeTab === 'security' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {SECURITY_CAMERAS.map((cam) => {
                  const isWarn = cam.status === 'WARNING';
                  return (
                    <div
                      key={cam.id}
                      className={`rounded-2xl border p-4 space-y-3 ${
                        isWarn
                          ? 'border-[#EF4444]/60 bg-[#EF4444]/10'
                          : 'border-[#334155] bg-[#1B2336]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#F8FAFC]">
                          <Camera className="w-4 h-4 text-[#22C55E]" aria-hidden="true" />
                          {cam.id}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold ${
                            isWarn
                              ? 'bg-[#EF4444] text-white'
                              : 'bg-[#22C55E]/20 text-[#22C55E]'
                          }`}
                        >
                          {cam.status}
                        </span>
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-[#F8FAFC]">{cam.zoneName}</div>
                        <div className="text-xs text-[#94A3B8] mt-0.5">{cam.artifactFocus}</div>
                      </div>
                      <div className="pt-2 border-t border-[#334155] flex items-center justify-between font-mono text-[11px] text-[#CBD5E1]">
                        <span>Vành đai: {cam.perimeterCm} cm</span>
                        <span>{cam.fps} FPS</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-2xl border border-[#334155] bg-[#1B2336] p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm sm:text-base font-semibold text-[#F8FAFC]">
                      Nhật ký Nhắc nhở Nội quy Bảo tồn Hiện vật
                    </h2>
                    <p className="text-xs text-[#94A3B8]">
                      Giám sát quy định Không chạm hiện vật &amp; Không bật đèn flash tại tủ kính
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  {alerts.map((alert) => (
                    <div
                      key={alert.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#334155] bg-[#0F172A]/70 p-4 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[#94A3B8]">{alert.time}</span>
                          <span className="font-mono text-[#22C55E]">{alert.cameraId}</span>
                          <span
                            className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-semibold ${
                              alert.severity === 'Cảnh báo'
                                ? 'bg-[#EF4444]/20 text-red-300'
                                : 'bg-amber-500/20 text-amber-300'
                            }`}
                          >
                            <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                            {alert.severity}
                          </span>
                        </div>
                        <div className="font-semibold text-[#F8FAFC]">{alert.zoneName}</div>
                        <p className="text-[#CBD5E1]">{alert.detail}</p>
                      </div>

                      <div className="shrink-0">
                        {alert.acknowledged ? (
                          <span className="inline-flex items-center gap-1.5 text-[#22C55E] font-medium">
                            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                            Đã tiếp nhận
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleAcknowledgeAlert(alert.id)}
                            className="rounded-lg border border-[#475569] bg-[#1E293B] px-3 py-2 font-medium text-[#F8FAFC] hover:bg-[#334155] cursor-pointer"
                          >
                            Xác nhận đã xử lý
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
