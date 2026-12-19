import type { ZoneCrowdItem } from './adminMockData';

interface FloorplanFlowMapProps {
  zones: ZoneCrowdItem[];
  selectedZoneId: string;
  liveZoneId: string | null;
  onSelectZone: (zone: ZoneCrowdItem) => void;
}

interface FloorRoomLayout {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  shortTitle: string;
  subLabel: string;
}

const FLOOR_LAYOUTS: FloorRoomLayout[] = [
  {
    id: 'trong-dong-t1',
    x: 215,
    y: 42,
    w: 220,
    h: 148,
    shortTitle: 'Tòa Trống Đồng · Tầng 1',
    subLabel: '54 Dân tộc · Việt – Mường',
  },
  {
    id: 'trong-dong-t2',
    x: 475,
    y: 42,
    w: 220,
    h: 148,
    shortTitle: 'Tòa Trống Đồng · Tầng 2',
    subLabel: 'Khơ-me · Chăm · Hoa · Tây Nguyên',
  },
  {
    id: 'canh-dieu',
    x: 215,
    y: 236,
    w: 220,
    h: 148,
    shortTitle: 'Tòa Cánh Diều (Khu B)',
    subLabel: 'Đông Nam Á & Thế giới',
  },
  {
    id: 'vuon-kien-truc',
    x: 475,
    y: 236,
    w: 210,
    h: 148,
    shortTitle: 'Vườn Kiến trúc Ngoài trời',
    subLabel: '10 Ngôi nhà Dân gian',
  },
  {
    id: 'san-roi-nuoc',
    x: 715,
    y: 130,
    w: 165,
    h: 170,
    shortTitle: 'Thủy đình Rối nước',
    subLabel: 'Trước Nhà Việt',
  },
];

const FLOW_CONNECTIONS = [
  { fromX: 170, fromY: 116, toX: 212, toY: 116, rate: 164, label: '164/h' },
  { fromX: 438, fromY: 116, toX: 472, toY: 116, rate: 132, label: '132/h' },
  { fromX: 325, fromY: 193, toX: 325, toY: 233, rate: 78, label: '78/h' },
  { fromX: 580, fromY: 193, toX: 580, toY: 233, rate: 118, label: '118/h' },
  { fromX: 688, fromY: 286, toX: 713, toY: 255, rate: 96, label: '96/h' },
];

function getHeatColors(pct: number): { fill: string; stroke: string; glow: string; text: string } {
  if (pct >= 80) {
    return {
      fill: 'rgba(239, 68, 68, 0.24)',
      stroke: '#EF4444',
      glow: 'rgba(239, 68, 68, 0.55)',
      text: '#FCA5A5',
    };
  }
  if (pct >= 60) {
    return {
      fill: 'rgba(245, 158, 11, 0.20)',
      stroke: '#F59E0B',
      glow: 'rgba(245, 158, 11, 0.45)',
      text: '#FCD34D',
    };
  }
  return {
    fill: 'rgba(34, 197, 94, 0.16)',
    stroke: '#22C55E',
    glow: 'rgba(34, 197, 94, 0.38)',
    text: '#86EFAC',
  };
}

export function FloorplanFlowMap({
  zones,
  selectedZoneId,
  liveZoneId,
  onSelectZone,
}: FloorplanFlowMapProps) {
  const zoneById = new Map(zones.map((z) => [z.id, z]));

  return (
    <div className="space-y-3">
      <div className="w-full overflow-x-auto rounded-xl border border-[#334155] bg-[#0B1120] p-3">
        <svg
          viewBox="0 0 905 420"
          className="w-full min-w-[640px] h-auto"
          role="img"
          aria-label="Bản đồ mặt bằng 2D và luồng di chuyển khách tham quan Bảo tàng Dân tộc học Việt Nam"
        >
          <defs>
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
            <pattern id="grid2d" width="24" height="24" patternUnits="userSpaceOnUse">
              <path
                d="M 24 0 L 0 0 0 24"
                fill="none"
                stroke="rgba(148, 163, 184, 0.08)"
                strokeWidth="1"
              />
            </pattern>
            {FLOOR_LAYOUTS.map((room) => {
              const z = zoneById.get(room.id);
              const heat = getHeatColors(z?.occupancyPct ?? 40);
              return (
                <radialGradient key={`grad-${room.id}`} id={`heat-${room.id}`}>
                  <stop offset="0%" stopColor={heat.glow} />
                  <stop offset="60%" stopColor={heat.fill} />
                  <stop offset="100%" stopColor="rgba(15, 23, 42, 0)" />
                </radialGradient>
              );
            })}
          </defs>

          {/* Subtle blueprint background */}
          <rect x="0" y="0" width="905" height="420" fill="url(#grid2d)" rx="12" />

          {/* Entrance & QR Check-in Gate */}
          <g>
            <rect
              x="24"
              y="62"
              width="144"
              height="108"
              rx="12"
              fill="rgba(56, 189, 248, 0.12)"
              stroke="#38BDF8"
              strokeWidth="1.5"
              strokeDasharray="6 4"
            />
            <text x="96" y="103" textAnchor="middle" fill="#38BDF8" fontSize="11" fontWeight="700">
              CỔNG CHÍNH
            </text>
            <text x="96" y="122" textAnchor="middle" fill="#E2E8F0" fontSize="12" fontWeight="600">
              Soát vé QR
            </text>
            <text x="96" y="142" textAnchor="middle" fill="#94A3B8" fontSize="10">
              Nguyễn Văn Huyên
            </text>
          </g>

          {/* Directional Transition Flow Arrows */}
          {FLOW_CONNECTIONS.map((flow, idx) => {
            const mx = (flow.fromX + flow.toX) / 2;
            const my = (flow.fromY + flow.toY) / 2;
            return (
              <g key={idx}>
                <line
                  x1={flow.fromX}
                  y1={flow.fromY}
                  x2={flow.toX}
                  y2={flow.toY}
                  stroke="#38BDF8"
                  strokeWidth={flow.rate > 120 ? 3.2 : 2.2}
                  strokeDasharray="6 4"
                  markerEnd="url(#flowArrow)"
                />
                <rect
                  x={mx - 24}
                  y={my - 10}
                  width="48"
                  height="18"
                  rx="6"
                  fill="#0F172A"
                  stroke="#334155"
                />
                <text
                  x={mx}
                  y={my + 3}
                  textAnchor="middle"
                  fill="#7DD3FC"
                  fontSize="10"
                  fontFamily="ui-monospace, monospace"
                >
                  {flow.label}
                </text>
              </g>
            );
          })}

          {/* 5 Museum Zones with Thermal Glow */}
          {FLOOR_LAYOUTS.map((room) => {
            const z = zoneById.get(room.id);
            if (!z) return null;
            const heat = getHeatColors(z.occupancyPct);
            const isSelected = selectedZoneId === z.id;
            const isLiveCam = liveZoneId === z.id;
            const cx = room.x + room.w / 2;
            const cy = room.y + room.h / 2;

            return (
              <g
                key={room.id}
                onClick={() => onSelectZone(z)}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
              >
                {/* Radial thermal heatmap aura */}
                <ellipse
                  cx={cx}
                  cy={cy + 8}
                  rx={room.w * 0.45}
                  ry={room.h * 0.42}
                  fill={`url(#heat-${room.id})`}
                />

                <rect
                  x={room.x}
                  y={room.y}
                  width={room.w}
                  height={room.h}
                  rx="14"
                  fill={heat.fill}
                  stroke={isSelected ? '#FFFFFF' : heat.stroke}
                  strokeWidth={isSelected ? 2.6 : 1.6}
                />

                {/* Camera tag / Live AI badge */}
                <rect
                  x={room.x + 10}
                  y={room.y + 10}
                  width={isLiveCam ? 98 : 74}
                  height="20"
                  rx="6"
                  fill={isLiveCam ? '#22C55E' : 'rgba(15, 23, 42, 0.85)'}
                />
                <text
                  x={room.x + (isLiveCam ? 59 : 47)}
                  y={room.y + 23}
                  textAnchor="middle"
                  fill={isLiveCam ? '#0F172A' : '#CBD5E1'}
                  fontSize="10"
                  fontWeight="700"
                  fontFamily="ui-monospace, monospace"
                >
                  {isLiveCam ? '● WEBCAM AI' : z.cameraId}
                </text>

                {/* Occupancy Percentage Pill */}
                <text
                  x={room.x + room.w - 12}
                  y={room.y + 25}
                  textAnchor="end"
                  fill={heat.text}
                  fontSize="14"
                  fontWeight="700"
                  fontFamily="ui-monospace, monospace"
                >
                  {z.occupancyPct}%
                </text>

                {/* Room Name */}
                <text
                  x={cx}
                  y={room.y + 66}
                  textAnchor="middle"
                  fill="#F8FAFC"
                  fontSize="12.5"
                  fontWeight="700"
                >
                  {room.shortTitle}
                </text>
                <text x={cx} y={room.y + 84} textAnchor="middle" fill="#CBD5E1" fontSize="10.5">
                  {room.subLabel}
                </text>

                {/* Visitor Count & Dwell Time */}
                <rect
                  x={room.x + 14}
                  y={room.y + room.h - 42}
                  width={room.w - 28}
                  height="28"
                  rx="8"
                  fill="rgba(15, 23, 42, 0.82)"
                  stroke="rgba(148, 163, 184, 0.2)"
                />
                <text
                  x={cx}
                  y={room.y + room.h - 24}
                  textAnchor="middle"
                  fill="#F8FAFC"
                  fontSize="11"
                  fontFamily="ui-monospace, monospace"
                >
                  {z.currentVisitors}/{z.capacity} khách · {z.avgStayMinutes}p
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#94A3B8] px-1">
        <span>Nhấn vào từng phân khu trên mặt bằng 2D để mở chi tiết điều phối và biểu đồ nhiệt.</span>
        <span className="font-mono text-[#7DD3FC]">Mũi tên xanh: Lưu lượng chuyển phòng (lượt/giờ)</span>
      </div>
    </div>
  );
}
