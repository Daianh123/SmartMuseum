import React, { useEffect, useState } from 'react';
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
  Activity,
  AlertCircle,
  Clock,
  Flame,
  RefreshCw,
  TrendingUp,
  Users,
} from 'lucide-react';
import { api } from '../api';
import type { AnalyticsRealtime, GalleryRealtime } from '../types';

export const AnalyticsTab: React.FC = () => {
  const [data, setData] = useState<AnalyticsRealtime | null>(null);
  const [selectedGallery, setSelectedGallery] = useState<GalleryRealtime | null>(null);
  const [loading, setLoading] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await api.getAnalyticsRealtime();
      setData(res);
      if (!selectedGallery && res.galleries.length > 0) {
        setSelectedGallery(res.galleries[1] || res.galleries[0]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const galleryFill = (status: GalleryRealtime['status']) => {
    if (status === 'CONGESTED') return 'rgba(244, 63, 94, 0.22)';
    if (status === 'BUSY') return 'rgba(245, 158, 11, 0.18)';
    return 'rgba(16, 185, 129, 0.16)';
  };

  const galleryStroke = (status: GalleryRealtime['status'], active: boolean) => {
    if (active) return '#FBBF24';
    if (status === 'CONGESTED') return '#FB7185';
    if (status === 'BUSY') return '#F59E0B';
    return '#34D399';
  };

  const galLookup: Record<string, GalleryRealtime> = {};
  (data?.galleries || []).forEach((g) => {
    galLookup[g.id] = g;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-[#11161F] p-4">
        <div>
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <Activity className="w-5 h-5 text-sky-400" />
            Phân tích Hành vi & Lưu lượng Khách tham quan (Realtime Analytics)
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Theo dõi bản đồ nhiệt 2D từng phòng trưng bày, luồng di chuyển, thời gian dừng chân và dự báo quá tải.
          </p>
        </div>
        <button
          onClick={loadData}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs text-slate-200 hover:border-amber-400 transition cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Làm mới dữ liệu
        </button>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-800 bg-[#11161F] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Tổng khách hiện tại</span>
            <Users className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-white mt-1.5">
            {data ? `${data.summary.total_visitors} khách` : '—'}
          </div>
          <div className="text-[11px] text-emerald-400 mt-1">
            Công suất sử dụng: {data?.summary.occupancy_pct ?? 0}%
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#11161F] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Thời gian dừng chân TB</span>
            <Clock className="w-4 h-4 text-sky-400" />
          </div>
          <div className="text-2xl font-bold text-white mt-1.5">
            {data ? `${data.summary.avg_dwell_minutes} phút` : '—'}
          </div>
          <div className="text-[11px] text-sky-400 mt-1">
            +34% khi tương tác Voice AI
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#11161F] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Khung giờ cao điểm</span>
            <TrendingUp className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl font-bold text-white mt-1.5">
            {data?.summary.peak_hour ?? '10:30 – 11:30'}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Dự báo AI độ tin cậy 94.6%</div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#11161F] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Cảnh báo ùn tắc cục bộ</span>
            <Flame className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-bold text-rose-400 mt-1.5">
            {data?.summary.active_alerts ?? 0} khu vực
          </div>
          <div className="text-[11px] text-amber-300 mt-1">Ngưỡng cảnh báo &ge; 80% sức chứa</div>
        </div>
      </div>

      {/* Floorplan Heatmap + Alerts */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-8 rounded-2xl border border-slate-800 bg-[#11161F] p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-white">
              Bản đồ nhiệt Mặt bằng Bảo tàng & Luồng Di chuyển (Nhấn phòng để xem chi tiết)
            </h3>
            <div className="flex items-center gap-3 text-[11px] text-slate-400">
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" /> Thông thoáng
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Đông khách
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500" /> Quá tải (&ge;80%)
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#090D14] p-2 overflow-x-auto">
            <svg viewBox="0 0 860 440" className="w-full min-w-[620px] h-auto">
              <defs>
                <radialGradient id="heatHigh" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="rgba(244,63,94,0.75)" />
                  <stop offset="50%" stopColor="rgba(245,158,11,0.35)" />
                  <stop offset="100%" stopColor="rgba(245,158,11,0)" />
                </radialGradient>
                <radialGradient id="heatMed" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="rgba(245,158,11,0.55)" />
                  <stop offset="100%" stopColor="rgba(245,158,11,0)" />
                </radialGradient>
                <marker
                  id="flowArrow"
                  markerWidth="8"
                  markerHeight="8"
                  refX="6"
                  refY="3"
                  orient="auto"
                >
                  <path d="M0,0 L0,6 L7,3 z" fill="#38BDF8" />
                </marker>
              </defs>

              {/* Galleries */}
              {(data?.galleries || []).map((g) => {
                const isSelected = selectedGallery?.id === g.id;
                return (
                  <g
                    key={g.id}
                    onClick={() => setSelectedGallery(g)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={g.x}
                      y={g.y}
                      width={g.w}
                      height={g.h}
                      rx={12}
                      fill={galleryFill(g.status)}
                      stroke={galleryStroke(g.status, isSelected)}
                      strokeWidth={isSelected ? 3 : 1.5}
                    />
                    <text x={g.x + 12} y={g.y + 24} fill="#F8FAFC" fontSize="12" fontWeight="700">
                      [{g.code}] {g.name}
                    </text>
                    <text x={g.x + 12} y={g.y + 42} fill="#CBD5E1" fontSize="11">
                      {g.current_occupancy}/{g.capacity} khách ({g.occupancy_pct}%) • TB {g.avg_dwell_minutes}p
                    </text>
                  </g>
                );
              })}

              {/* Heatmap blobs */}
              {(data?.heat_points || []).map((hp, i) => (
                <circle
                  key={i}
                  cx={hp.x}
                  cy={hp.y}
                  r={48 * hp.intensity + 22}
                  fill={hp.intensity > 0.75 ? 'url(#heatHigh)' : 'url(#heatMed)'}
                  pointerEvents="none"
                />
              ))}

              {/* Visitor flow arrows */}
              {(data?.flows || []).map((f, idx) => {
                const src = galLookup[f.from];
                const tgt = galLookup[f.to];
                if (!src || !tgt) return null;
                const mx = (src.cx + tgt.cx) / 2;
                const my = (src.cy + tgt.cy) / 2;
                return (
                  <g key={idx} pointerEvents="none">
                    <line
                      x1={src.cx}
                      y1={src.cy}
                      x2={tgt.cx}
                      y2={tgt.cy}
                      stroke="#38BDF8"
                      strokeWidth="2"
                      strokeDasharray="6 4"
                      markerEnd="url(#flowArrow)"
                      opacity="0.78"
                    />
                    <rect
                      x={mx - 34}
                      y={my - 10}
                      width="68"
                      height="18"
                      rx="6"
                      fill="#0F172A"
                      stroke="#38BDF8"
                      strokeOpacity="0.5"
                    />
                    <text
                      x={mx}
                      y={my + 3}
                      textAnchor="middle"
                      fill="#7DD3FC"
                      fontSize="10"
                      fontWeight="600"
                    >
                      {f.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Right: Selected Gallery Detail + Congestion Alerts */}
        <div className="xl:col-span-4 space-y-4">
          {selectedGallery && (
            <div className="rounded-2xl border border-amber-500/35 bg-[#11161F] p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase text-amber-300">
                  Tầng {selectedGallery.floor} • Khu {selectedGallery.code}
                </span>
                <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] text-white">
                  {selectedGallery.status_label}
                </span>
              </div>
              <h4 className="text-base font-bold text-white">{selectedGallery.name}</h4>
              <p className="text-xs text-slate-400">{selectedGallery.description}</p>
              <div className="grid grid-cols-3 gap-2 pt-2 text-center">
                <div className="rounded-xl bg-[#0B0F16] p-2 border border-slate-800">
                  <div className="text-[10px] text-slate-400">Hiện tại</div>
                  <div className="text-sm font-bold text-white">
                    {selectedGallery.current_occupancy}/{selectedGallery.capacity}
                  </div>
                </div>
                <div className="rounded-xl bg-[#0B0F16] p-2 border border-slate-800">
                  <div className="text-[10px] text-slate-400">Dừng chân</div>
                  <div className="text-sm font-bold text-sky-300">
                    {selectedGallery.avg_dwell_minutes}p
                  </div>
                </div>
                <div className="rounded-xl bg-[#0B0F16] p-2 border border-slate-800">
                  <div className="text-[10px] text-slate-400">Hấp dẫn</div>
                  <div className="text-sm font-bold text-emerald-400">
                    {selectedGallery.engagement_score}/100
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-slate-800 bg-[#11161F] p-4 space-y-3">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400" />
              Cảnh báo & Điều phối Thông minh
            </h3>
            {(data?.alerts || []).map((al) => (
              <div
                key={al.id}
                className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-3 space-y-1.5 text-xs"
              >
                <div className="font-semibold text-rose-200">{al.message}</div>
                <div className="text-slate-300">{al.recommendation}</div>
              </div>
            ))}

            {(data?.behavior_insights || []).map((ins) => (
              <div
                key={ins.title}
                className="rounded-xl border border-slate-800 bg-[#0B0F16] p-3 text-xs space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-amber-300">{ins.title}</span>
                  <span className="font-mono text-emerald-400">{ins.metric}</span>
                </div>
                <p className="text-slate-400">{ins.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-slate-800 bg-[#11161F] p-5">
          <h3 className="text-sm font-semibold text-white mb-4">
            Lưu lượng Khách Thực tế vs. Dự báo AI Theo Giờ
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.hourly_series || []}>
                <defs>
                  <linearGradient id="actualGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#D4AF37" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#D4AF37" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="predGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38BDF8" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#38BDF8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="hour" stroke="#94A3B8" fontSize={11} />
                <YAxis stroke="#94A3B8" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#334155',
                    fontSize: '12px',
                    color: '#F8FAFC',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="predicted"
                  name="Dự báo AI (khách)"
                  stroke="#38BDF8"
                  fill="url(#predGrad)"
                  strokeDasharray="4 4"
                />
                <Area
                  type="monotone"
                  dataKey="actual"
                  name="Thực tế (khách)"
                  stroke="#D4AF37"
                  fill="url(#actualGrad)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#11161F] p-5">
          <h3 className="text-sm font-semibold text-white mb-4">
            Thời gian Dừng chân Trung bình Theo Bảo vật (Phút)
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data?.artifact_engagement || []}
                layout="vertical"
                margin={{ left: 20, right: 16 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis type="number" stroke="#94A3B8" fontSize={11} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={150}
                  stroke="#CBD5E1"
                  fontSize={10}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#334155',
                    fontSize: '12px',
                    color: '#F8FAFC',
                  }}
                />
                <Bar
                  dataKey="avg_dwell_minutes"
                  name="Thời gian dừng (phút)"
                  fill="#D4AF37"
                  radius={[0, 6, 6, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
