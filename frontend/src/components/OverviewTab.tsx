import React from 'react';
import {
  Activity,
  ArrowRight,
  Camera,
  CheckCircle2,
  Cpu,
  Layers,
  Mic,
  Network,
  ShieldCheck,
  Sparkles,
  Ticket,
  Users,
} from 'lucide-react';
import type { OverviewData, TabId } from '../types';

interface OverviewTabProps {
  data: OverviewData | null;
  onNavigate: (tab: TabId) => void;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({ data, onNavigate }) => {
  const kpis = data?.kpis;

  const quickModules: {
    id: TabId;
    title: string;
    subtitle: string;
    badge: string;
    icon: React.ReactNode;
    accent: string;
  }[] = [
    {
      id: 'vision',
      title: 'Thị giác AI & Phát hiện Vật thể',
      subtitle: 'Nhận diện bảo vật YOLOv8x + CLIP, hàng rào ảo chống chạm và webcam/tải ảnh trực tiếp.',
      badge: 'YOLOv8x + CLIP',
      icon: <Camera className="w-5 h-5 text-amber-400" />,
      accent: 'border-amber-500/30 hover:border-amber-400/70',
    },
    {
      id: 'ticketing',
      title: 'Đặt vé Thông minh & Check-in QR',
      subtitle: 'Định giá động theo mật độ (±15%), dự báo thời gian chờ, sinh mã QR & lộ trình tối ưu.',
      badge: 'Dynamic Pricing',
      icon: <Ticket className="w-5 h-5 text-emerald-400" />,
      accent: 'border-emerald-500/30 hover:border-emerald-400/70',
    },
    {
      id: 'analytics',
      title: 'Phân tích Hành vi & Lưu lượng',
      subtitle: 'Bản đồ nhiệt 2D từng phòng trưng bày, luồng di chuyển, thời gian dừng chân & dự báo AI.',
      badge: 'Heatmap & Forecast',
      icon: <Activity className="w-5 h-5 text-sky-400" />,
      accent: 'border-sky-500/30 hover:border-sky-400/70',
    },
    {
      id: 'graphrag',
      title: 'Trợ lý LLMGraph & Voice-to-Text',
      subtitle: 'Hỏi đáp lịch sử - hiện vật bằng giọng nói tiếng Việt, suy luận 2-hop trên Đồ thị Tri thức.',
      badge: 'GraphRAG + STT/TTS',
      icon: <Mic className="w-5 h-5 text-purple-400" />,
      accent: 'border-purple-500/30 hover:border-purple-400/70',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-amber-500/25 bg-gradient-to-br from-[#131924] via-[#0E131C] to-[#1A150B] p-6 lg:p-8 shadow-2xl">
        <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />
        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-300">
              <Sparkles className="w-3.5 h-3.5" />
              PHIÊN BẢN NÂNG CẤP CAO CẤP • AI + GRAPHRAG + IOT
            </div>
            <h1 className="text-2xl lg:text-3xl font-bold text-[#F7F3E9] leading-snug">
              {data?.title ||
                'Nghiên cứu giải pháp tích hợp hệ thống thông minh nhằm nâng cao hiệu quả quản lý và vận hành bảo tàng'}
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Hợp nhất 4 trụ cột AI thời gian thực: <span className="text-amber-300 font-medium">Thị giác máy tính bảo vệ hiện vật</span>,{' '}
              <span className="text-emerald-300 font-medium">Đặt vé định giá động & Check-in QR</span>,{' '}
              <span className="text-sky-300 font-medium">Phân tích Heatmap hành vi khách</span> và{' '}
              <span className="text-purple-300 font-medium">Trợ lý hướng dẫn viên GraphRAG + Voice-to-Text</span>.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              onClick={() => onNavigate('graphrag')}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-400 transition cursor-pointer shadow-lg shadow-amber-500/20"
            >
              <Mic className="w-4 h-4" />
              Hỏi Trợ lý Giọng nói
            </button>
            <button
              onClick={() => onNavigate('vision')}
              className="inline-flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-sm font-medium text-amber-200 hover:bg-amber-500/20 transition cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              Mở Camera AI
            </button>
          </div>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-800 bg-[#11161F] p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Khách đang tham quan</span>
            <Users className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-white">
            {kpis ? `${kpis.live_visitors} / ${kpis.total_capacity}` : '—'}
          </div>
          <div className="text-xs text-emerald-400 mt-1">
            Mật độ toàn bảo tàng: {kpis?.occupancy_pct ?? 0}%
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#11161F] p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Hiện vật số hóa & AI Vision</span>
            <ShieldCheck className="w-4 h-4 text-sky-400" />
          </div>
          <div className="text-2xl font-bold text-white">
            {kpis?.artifacts_digitized ?? 8} Bảo vật
          </div>
          <div className="text-xs text-sky-400 mt-1">
            {kpis?.active_cameras ?? 12} Camera giám sát 24/7
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#11161F] p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Đồ thị Tri thức GraphRAG</span>
            <Network className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl font-bold text-white">
            {kpis ? `${kpis.kg_nodes} Thực thể` : '—'}
          </div>
          <div className="text-xs text-purple-400 mt-1">
            {kpis?.kg_edges ?? 38} liên kết lịch sử có xác thực
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#11161F] p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Thời gian dừng chân TB</span>
            <Ticket className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-white">
            {kpis ? `${kpis.avg_dwell_minutes} phút` : '—'}
          </div>
          <div className="text-xs text-amber-300 mt-1">
            {kpis?.tickets_issued ?? 2} lượt đặt vé thông minh hôm nay
          </div>
        </div>
      </div>

      {/* 4 Interactive Module Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {quickModules.map((mod) => (
          <button
            key={mod.id}
            onClick={() => onNavigate(mod.id)}
            className={`group text-left rounded-2xl border bg-[#11161F] p-5 transition-all cursor-pointer ${mod.accent}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                {mod.icon}
              </div>
              <span className="rounded-full bg-slate-800/80 px-2.5 py-1 text-[11px] font-medium text-slate-300">
                {mod.badge}
              </span>
            </div>
            <h3 className="mt-4 text-base font-semibold text-white group-hover:text-amber-300 transition flex items-center gap-2">
              {mod.title}
              <ArrowRight className="w-4 h-4 opacity-60 group-hover:translate-x-1 transition" />
            </h3>
            <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">{mod.subtitle}</p>
          </button>
        ))}
      </div>

      {/* Upgrade Comparison Table & 5-Layer Architecture */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 rounded-2xl border border-slate-800 bg-[#11161F] p-5">
          <div className="flex items-center gap-2 mb-4">
            <Cpu className="w-5 h-5 text-amber-400" />
            <h2 className="text-lg font-semibold text-white">
              Bảng đối chiếu Nâng cấp Đề tài Nghiên cứu
            </h2>
          </div>
          <div className="space-y-3">
            {(data?.upgrade_comparison || []).map((row) => (
              <div
                key={row.dimension}
                className="rounded-xl border border-slate-800/90 bg-[#0B0F16] p-3.5"
              >
                <div className="text-xs font-semibold text-amber-300 uppercase tracking-wider mb-2">
                  {row.dimension}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg bg-slate-900/70 p-2.5 border border-slate-800 text-slate-400">
                    <span className="block text-[10px] uppercase text-slate-500 mb-1">
                      Mô hình Truyền thống
                    </span>
                    {row.basic}
                  </div>
                  <div className="rounded-lg bg-emerald-950/30 p-2.5 border border-emerald-500/25 text-emerald-100">
                    <span className="flex items-center gap-1 text-[10px] uppercase text-emerald-400 mb-1 font-semibold">
                      <CheckCircle2 className="w-3 h-3" />
                      Bản Nâng cấp Cao cấp
                    </span>
                    {row.upgraded}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="xl:col-span-5 rounded-2xl border border-slate-800 bg-[#11161F] p-5">
          <div className="flex items-center gap-2 mb-4">
            <Layers className="w-5 h-5 text-amber-400" />
            <h2 className="text-lg font-semibold text-white">Kiến trúc Tích hợp 5 Lớp</h2>
          </div>
          <div className="space-y-3">
            {(data?.architecture_layers || []).map((layer, idx) => (
              <div
                key={layer.layer}
                className="relative rounded-xl border border-slate-800 bg-[#0B0F16] p-3.5 pl-4"
              >
                <div className="absolute left-0 top-3 bottom-3 w-1 rounded-r bg-gradient-to-b from-amber-400 to-amber-600" />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-amber-300">{layer.layer}</span>
                  <span className="text-[10px] text-slate-500">L{idx + 1}</span>
                </div>
                <div className="text-[11px] text-sky-300 mt-1 font-medium">{layer.tech}</div>
                <p className="text-xs text-slate-400 mt-1">{layer.role}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
