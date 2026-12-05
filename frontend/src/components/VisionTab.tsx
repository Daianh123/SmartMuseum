import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Cpu,
  MessageSquareText,
  Scan,
  ShieldAlert,
  Thermometer,
  Upload,
  Video,
  VideoOff,
} from 'lucide-react';
import { api } from '../api';
import type { VisionAnalysisResponse, VisionDetection } from '../types';

interface VisionTabProps {
  onAskGraphRag: (artifactId: string, artifactName: string) => void;
}

const PRESET_CAMERAS = [
  { id: 'cam_dongson', label: 'CAM-B1 • Phòng Đông Sơn', tag: 'Cảnh báo vạch 80cm' },
  { id: 'cam_trieunguyen', label: 'CAM-C1 • Triều Nguyễn', tag: 'An toàn' },
  { id: 'cam_gomsu', label: 'CAM-C2 • Gốm Chu Đậu', tag: 'Cảnh báo chạm' },
];

export const VisionTab: React.FC<VisionTabProps> = ({ onAskGraphRag }) => {
  const [mode, setMode] = useState<'preset' | 'webcam' | 'upload'>('preset');
  const [sceneId, setSceneId] = useState<string>('cam_dongson');
  const [analysis, setAnalysis] = useState<VisionAnalysisResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploadedPreview, setUploadedPreview] = useState<string | null>(null);
  const [uploadedName, setUploadedName] = useState<string>('');
  const [webcamActive, setWebcamActive] = useState(false);
  const [webcamError, setWebcamError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const runPreset = async (targetScene: string) => {
    setLoading(true);
    try {
      const res = await api.analyzeVision({ mode: 'preset', scene_id: targetScene });
      setAnalysis(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (mode === 'preset') {
      runPreset(sceneId);
    }
  }, [mode, sceneId]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const stopWebcam = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setWebcamActive(false);
  };

  const startWebcam = async () => {
    setWebcamError(null);
    setMode('webcam');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setWebcamActive(true);
      const res = await api.analyzeVision({ mode: 'webcam', image_name: 'webcam_live_stream' });
      setAnalysis(res);
    } catch {
      setWebcamError('Không thể truy cập Webcam trên thiết bị này. Vui lòng cấp quyền camera hoặc dùng chế độ Camera Demo / Tải ảnh.');
    }
  };

  const captureWebcamFrame = async () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 360;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
      setLoading(true);
      try {
        const res = await api.analyzeVision({
          mode: 'webcam',
          image_name: `webcam_${Date.now()}.jpg`,
          image_base64: dataUrl.slice(0, 500),
        });
        setAnalysis(res);
      } finally {
        setLoading(false);
      }
    }
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    stopWebcam();
    setMode('upload');
    setUploadedName(file.name);

    const reader = new FileReader();
    reader.onload = async () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      setUploadedPreview(result);
      setLoading(true);
      try {
        const res = await api.analyzeVision({
          mode: 'upload',
          image_name: file.name,
          image_base64: result.slice(0, 500),
        });
        setAnalysis(res);
      } finally {
        setLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const boxColor = (det: VisionDetection) => {
    if (det.category === 'artifact') return 'border-amber-400 bg-amber-400/10 text-amber-200';
    if (det.category === 'restricted_zone') return 'border-emerald-400/80 border-dashed bg-emerald-500/5 text-emerald-300';
    return det.distance_cm > 0 && det.distance_cm < 80
      ? 'border-rose-500 bg-rose-500/15 text-rose-200'
      : 'border-sky-400 bg-sky-400/10 text-sky-200';
  };

  const safetyBadge = () => {
    if (!analysis) return null;
    if (analysis.safety_status === 'ALERT') {
      return (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/50 bg-rose-950/60 px-3.5 py-2.5 text-xs text-rose-200">
          <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 animate-pulse" />
          <span>{analysis.safety_message}</span>
        </div>
      );
    }
    if (analysis.safety_status === 'WARNING') {
      return (
        <div className="flex items-center gap-2 rounded-xl border border-amber-500/50 bg-amber-950/50 px-3.5 py-2.5 text-xs text-amber-200">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{analysis.safety_message}</span>
        </div>
      );
    }
    return (
      <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/40 px-3.5 py-2.5 text-xs text-emerald-200">
        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
        <span>{analysis.safety_message}</span>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-[#11161F] p-4">
        <div>
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <Scan className="w-5 h-5 text-amber-400" />
            Thị giác Máy tính AI — Phát hiện Vật thể & Bảo vệ Hiện vật
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Kết hợp YOLOv8x-Museum + CLIP Embedding nhận diện hiện vật, khoảng cách an toàn & truy xuất GraphRAG tức thì.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              stopWebcam();
              setMode('preset');
            }}
            className={`px-3 py-2 rounded-xl text-xs font-medium border transition cursor-pointer flex items-center gap-1.5 ${
              mode === 'preset'
                ? 'bg-amber-500 text-slate-950 border-amber-400'
                : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            Camera Bảo tàng
          </button>
          <button
            onClick={webcamActive ? stopWebcam : startWebcam}
            className={`px-3 py-2 rounded-xl text-xs font-medium border transition cursor-pointer flex items-center gap-1.5 ${
              mode === 'webcam'
                ? 'bg-sky-500 text-slate-950 border-sky-400'
                : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
            }`}
          >
            {webcamActive ? <VideoOff className="w-3.5 h-3.5" /> : <Video className="w-3.5 h-3.5" />}
            {webcamActive ? 'Tắt Webcam' : 'Webcam Trực tiếp'}
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            className={`px-3 py-2 rounded-xl text-xs font-medium border transition cursor-pointer flex items-center gap-1.5 ${
              mode === 'upload'
                ? 'bg-purple-500 text-white border-purple-400'
                : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            Tải ảnh Hiện vật
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleUploadFile}
          />
        </div>
      </div>

      {mode === 'preset' && (
        <div className="flex flex-wrap gap-2">
          {PRESET_CAMERAS.map((cam) => (
            <button
              key={cam.id}
              onClick={() => setSceneId(cam.id)}
              className={`px-3.5 py-2 rounded-xl text-xs border transition cursor-pointer flex items-center gap-2 ${
                sceneId === cam.id
                  ? 'border-amber-400 bg-amber-500/15 text-amber-200 font-semibold'
                  : 'border-slate-800 bg-[#11161F] text-slate-300 hover:border-slate-700'
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>{cam.label}</span>
              <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">
                {cam.tag}
              </span>
            </button>
          ))}
        </div>
      )}

      {safetyBadge()}

      {webcamError && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-950/30 p-3 text-xs text-amber-200">
          {webcamError}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Main AI Vision Viewport */}
        <div className="xl:col-span-8 rounded-2xl border border-slate-800 bg-[#0B0F16] overflow-hidden shadow-2xl">
          {/* Top HUD bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#11161F] px-4 py-2.5 text-xs">
            <div className="flex items-center gap-2 text-slate-200 font-medium">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500 animate-pulse" />
              <span>{analysis?.camera_name || 'Đang khởi tạo luồng AI...'}</span>
            </div>
            <div className="flex items-center gap-4 text-slate-400 text-[11px]">
              <span className="flex items-center gap-1">
                <Cpu className="w-3.5 h-3.5 text-amber-400" />
                {analysis?.inference_ms ?? 18} ms • {analysis?.fps ?? 42} FPS
              </span>
              <span className="flex items-center gap-1">
                <Thermometer className="w-3.5 h-3.5 text-sky-400" />
                {analysis?.temperature_c ?? 21}°C • {analysis?.humidity_pct ?? 50}% RH
              </span>
            </div>
          </div>

          {/* Canvas / Viewport */}
          <div className="relative aspect-[16/9] w-full bg-gradient-to-br from-[#0D131D] via-[#131922] to-[#0A0D13] overflow-hidden select-none">
            {/* Scanline effect */}
            <div className="pointer-events-none absolute inset-x-0 h-16 bg-gradient-to-b from-transparent via-amber-400/10 to-transparent animate-scanline" />

            {/* Background Visual depending on mode */}
            {mode === 'webcam' && (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="absolute inset-0 h-full w-full object-cover opacity-85"
              />
            )}

            {mode === 'upload' && uploadedPreview && (
              <img
                src={uploadedPreview}
                alt={uploadedName}
                className="absolute inset-0 h-full w-full object-contain bg-black/80"
              />
            )}

            {mode === 'preset' && (
              <svg viewBox="0 0 800 450" className="absolute inset-0 h-full w-full">
                <defs>
                  <radialGradient id="spotlight" cx="50%" cy="35%" r="60%">
                    <stop offset="0%" stopColor="rgba(212,175,55,0.22)" />
                    <stop offset="100%" stopColor="rgba(9,12,16,0.95)" />
                  </radialGradient>
                </defs>
                <rect width="800" height="450" fill="url(#spotlight)" />
                {/* Museum floor perspective grid */}
                <g stroke="rgba(148,163,184,0.12)" strokeWidth="1">
                  <line x1="0" y1="360" x2="800" y2="360" />
                  <line x1="0" y1="405" x2="800" y2="405" />
                  <line x1="120" y1="320" x2="40" y2="450" />
                  <line x1="280" y1="320" x2="230" y2="450" />
                  <line x1="400" y1="320" x2="400" y2="450" />
                  <line x1="520" y1="320" x2="570" y2="450" />
                  <line x1="680" y1="320" x2="760" y2="450" />
                </g>

                {sceneId === 'cam_dongson' && (
                  <g>
                    {/* Display pedestal & Bronze Drum illustration */}
                    <rect x="275" y="255" width="215" height="90" rx="6" fill="#1C2331" stroke="#475569" />
                    <ellipse cx="382" cy="185" rx="92" ry="42" fill="#855E22" stroke="#D4AF37" strokeWidth="2.5" />
                    <path d="M298 190 L312 260 L452 260 L466 190 Z" fill="#6E4E1B" stroke="#C59B27" strokeWidth="2" />
                    <circle cx="382" cy="185" r="14" fill="#EAB308" opacity="0.65" />
                    {/* Visitor silhouette near right */}
                    <circle cx="620" cy="175" r="18" fill="#38BDF8" opacity="0.7" />
                    <rect x="595" y="198" width="52" height="130" rx="16" fill="#0284C7" opacity="0.55" />
                  </g>
                )}

                {sceneId === 'cam_trieunguyen' && (
                  <g>
                    {/* Imperial Seal display */}
                    <rect x="180" y="235" width="160" height="105" rx="6" fill="#1C2331" stroke="#64748B" />
                    <rect x="215" y="185" width="90" height="50" rx="4" fill="#D97706" stroke="#FDE047" strokeWidth="2" />
                    <path d="M240 185 Q260 148 280 185" fill="none" stroke="#FDE047" strokeWidth="6" />
                    {/* Nine Urns */}
                    <rect x="445" y="255" width="195" height="85" rx="6" fill="#1C2331" stroke="#475569" />
                    <ellipse cx="542" cy="165" rx="64" ry="72" fill="#785624" stroke="#D4AF37" strokeWidth="2.5" />
                    <rect x="515" y="230" width="54" height="30" fill="#5C4018" />
                    {/* Visitor on left */}
                    <circle cx="105" cy="205" r="15" fill="#38BDF8" opacity="0.7" />
                    <rect x="85" y="224" width="42" height="105" rx="14" fill="#0284C7" opacity="0.5" />
                  </g>
                )}

                {sceneId === 'cam_gomsu' && (
                  <g>
                    {/* Chu Dau Vase */}
                    <rect x="165" y="245" width="150" height="95" rx="6" fill="#1C2331" stroke="#475569" />
                    <ellipse cx="240" cy="195" rx="44" ry="56" fill="#E2E8F0" stroke="#2563EB" strokeWidth="3" />
                    <rect x="224" y="132" width="32" height="22" fill="#E2E8F0" stroke="#2563EB" strokeWidth="2" />
                    {/* Thousand-hand Buddha */}
                    <rect x="465" y="255" width="200" height="85" rx="6" fill="#1C2331" stroke="#475569" />
                    <circle cx="565" cy="160" r="88" fill="rgba(234,179,8,0.16)" stroke="#EAB308" strokeDasharray="6 4" />
                    <ellipse cx="565" cy="168" rx="34" ry="58" fill="#CA8A04" stroke="#FDE047" strokeWidth="2" />
                    {/* Intruding visitor arm */}
                    <circle cx="372" cy="182" r="16" fill="#F43F5E" opacity="0.85" />
                    <rect x="348" y="204" width="48" height="125" rx="14" fill="#E11D48" opacity="0.65" />
                    <line x1="352" y1="228" x2="292" y2="195" stroke="#FB7185" strokeWidth="6" strokeLinecap="round" />
                  </g>
                )}
              </svg>
            )}

            {/* Bounding Boxes Overlay */}
            {(analysis?.detections || []).map((det) => {
              const [x, y, w, h] = det.bbox;
              return (
                <div
                  key={det.id}
                  style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` }}
                  className={`absolute rounded-lg border-2 transition-all duration-300 ${boxColor(det)}`}
                >
                  <div className="absolute -top-6 left-0 flex items-center gap-1.5 whitespace-nowrap rounded-md bg-slate-950/90 px-2 py-0.5 text-[11px] font-semibold shadow border border-current/40">
                    <span>{det.label}</span>
                    <span className="opacity-80">{(det.confidence * 100).toFixed(1)}%</span>
                  </div>
                </div>
              );
            })}

            {loading && (
              <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-[1px] flex items-center justify-center text-xs text-amber-300">
                Đang chạy suy luận YOLOv8x + CLIP...
              </div>
            )}
          </div>

          {mode === 'webcam' && webcamActive && (
            <div className="flex items-center justify-between border-t border-slate-800 bg-[#11161F] px-4 py-2.5">
              <span className="text-xs text-slate-400">
                Nhấn để trích xuất khung hình hiện tại và chạy phân tích CLIP / YOLOv8x
              </span>
              <button
                onClick={captureWebcamFrame}
                className="rounded-lg bg-sky-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 cursor-pointer"
              >
                Phân tích khung hình ngay
              </button>
            </div>
          )}
        </div>

        {/* Right Detection Inspector */}
        <div className="xl:col-span-4 space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-[#11161F] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">Đối tượng Phát hiện ({analysis?.detections.length ?? 0})</h3>
              <span className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-full px-2 py-0.5">
                {analysis?.model || 'YOLOv8x'}
              </span>
            </div>

            <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
              {(analysis?.detections || []).map((det) => (
                <div
                  key={det.id}
                  className="rounded-xl border border-slate-800 bg-[#0B0F16] p-3 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-white">{det.label}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{det.note}</div>
                    </div>
                    <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[11px] font-mono text-amber-300">
                      {(det.confidence * 100).toFixed(1)}%
                    </span>
                  </div>

                  {det.artifact_summary && det.category === 'artifact' && (
                    <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-400">
                        {det.artifact_summary.era} • {det.artifact_summary.year}
                      </span>
                      <button
                        onClick={() =>
                          onAskGraphRag(det.artifact_summary!.id, det.artifact_summary!.name)
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 border border-amber-500/40 px-2.5 py-1 text-[11px] font-medium text-amber-300 hover:bg-amber-500/25 transition cursor-pointer"
                      >
                        <MessageSquareText className="w-3 h-3" />
                        Hỏi GraphRAG
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#11161F] p-4 text-xs text-slate-300 space-y-2">
            <div className="font-semibold text-amber-300">Cơ chế nâng cao so với CCTV thường:</div>
            <ul className="space-y-1.5 text-slate-400 list-disc pl-4">
              <li>Nhận diện ngữ nghĩa từng bảo vật ngay cả khi không có thẻ RFID.</li>
              <li>Tính khoảng cách khách – hiện vật theo thời gian thực để kích hoạt cảnh báo sớm.</li>
              <li>Liên kết trực tiếp kết quả nhận diện sang Trợ lý Lịch sử GraphRAG chỉ với 1 chạm.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
