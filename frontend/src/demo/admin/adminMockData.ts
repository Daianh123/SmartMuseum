export interface AdminCredentialConfig {
  email: string;
  password: string;
  operatorName: string;
  roleTitle: string;
}

export interface HeatmapHotspot {
  id: string;
  xPct: number;
  yPct: number;
  size: number;
  level: 'high' | 'medium' | 'low';
  count: number;
  label: string;
}

export interface ZoneCrowdItem {
  id: string;
  name: string;
  building: string;
  cameraId: string;
  cameraAreaTag: 'Khu A' | 'Khu B' | 'Khu C';
  cameraLocation: string;
  cameraImage: string;
  fps: number;
  currentVisitors: number;
  capacity: number;
  occupancyPct: number;
  status: 'Thông thoáng' | 'Ổn định' | 'Cảnh báo quá tải';
  activeGuides: number;
  avgStayMinutes: number;
  recommendation: string;
  hotspots: HeatmapHotspot[];
}

export interface HourlyTrafficPoint {
  hour: string;
  visitors: number;
  capacityThreshold: number;
  checkIns: number;
}

export interface WeeklySalesPoint {
  day: string;
  tickets: number;
  revenueMillion: number;
  note: string;
}

export interface TierBreakdownItem {
  tier: string;
  unitPriceLabel: string;
  ticketsSold: number;
  sharePct: number;
  revenueVnd: number;
}

export type TicketCheckinStatus = 'Đã vào cổng' | 'Chờ check-in' | 'Đã hủy';

export interface TicketOrderRecord {
  code: string;
  visitorName: string;
  phone?: string;
  email?: string;
  visitDate?: string;
  tierLabel: string;
  quantity: number;
  timeSlot: string;
  totalAmountVnd: number;
  guideLang?: 'none' | 'vi' | 'foreign';
  hasGuide: boolean;
  status: TicketCheckinStatus;
  isRead?: boolean;
  createdAt?: string;
  isLive?: boolean;
}

export interface SecurityCameraZone {
  id: string;
  zoneName: string;
  artifactFocus: string;
  perimeterCm: number;
  status: 'SAFE' | 'WARNING';
  lastCheck: string;
  fps: number;
}

export interface ConservationAlertLog {
  id: string;
  time: string;
  cameraId: string;
  zoneName: string;
  detail: string;
  severity: 'Cảnh báo' | 'Nhắc nhở';
  acknowledged: boolean;
}

export const ADMIN_DEMO_CREDENTIALS: AdminCredentialConfig = {
  email: 'admin',
  password: '123',
  operatorName: 'Nguyễn Minh Quân',
  roleTitle: 'Điều phối vận hành & Kiểm soát vé',
};

// Shares `total` visitors across hotspots in proportion to `counts`; the result always sums to `total`.
export function splitVisitors(total: number, counts: number[]): number[] {
  const sum = counts.reduce((a, b) => a + b, 0);
  const shares = counts.map((c) => (total * (sum > 0 ? c : 1)) / (sum > 0 ? sum : counts.length));
  const out = shares.map(Math.floor);
  const byRemainder = shares.map((s, i) => ({ i, rest: s - out[i] })).sort((a, b) => b.rest - a.rest);
  const missing = total - out.reduce((a, b) => a + b, 0);
  for (let k = 0; k < missing; k++) out[byRemainder[k].i] += 1;
  return out;
}

export const ZONE_CROWD_DATA: ZoneCrowdItem[] = [
  {
    id: 'trong-dong-t1',
    name: 'Tòa Trống Đồng — Tầng 1',
    building: 'Khu A (Không gian 01–06)',
    cameraId: 'CAM-TD-01',
    cameraAreaTag: 'Khu A',
    cameraLocation: 'Góc nhìn Không gian Tày – Thái (Lễ Lẩu Then) & Sảnh Tầng 1',
    cameraImage: '/images/toa-trong-dong/11-le-lau-then-tay.jpg',
    fps: 30,
    currentVisitors: 3,
    capacity: 4,
    occupancyPct: 75,
    status: 'Ổn định',
    activeGuides: 4,
    avgStayMinutes: 42,
    recommendation: 'Duy trì luồng tham quan một chiều từ sảnh Giới thiệu chung sang Người Việt & Mường.',
    hotspots: [
      { id: 'td1-1', xPct: 32, yPct: 58, size: 80, level: 'medium', count: 1, label: 'Sảnh Giới thiệu chung' },
      { id: 'td1-2', xPct: 64, yPct: 46, size: 80, level: 'medium', count: 1, label: 'Không gian Người Việt' },
      { id: 'td1-3', xPct: 78, yPct: 68, size: 80, level: 'medium', count: 1, label: 'Nhóm Tày – Thái' },
    ],
  },
  {
    id: 'trong-dong-t2',
    name: 'Tòa Trống Đồng — Tầng 2',
    building: 'Khu A (Không gian 07–12)',
    cameraId: 'CAM-TD-02',
    cameraAreaTag: 'Khu A',
    cameraLocation: 'Góc nhìn Cầu thang xoắn & Hành lang trưng bày Tầng 2',
    cameraImage: '/images/toa-trong-dong/06-cau-thang-xoan.jpg',
    fps: 30,
    currentVisitors: 2,
    capacity: 5,
    occupancyPct: 40,
    status: 'Thông thoáng',
    activeGuides: 5,
    avgStayMinutes: 38,
    recommendation: 'Mật độ vượt ngưỡng 80% tại cụm Sách lá buông & Chăm. Điều hướng đoàn kế tiếp sang Tòa Cánh Diều trước.',
    hotspots: [
      { id: 'td2-1', xPct: 28, yPct: 52, size: 80, level: 'medium', count: 1, label: 'Cụm Sách lá buông Khơ-me' },
      { id: 'td2-2', xPct: 58, yPct: 58, size: 80, level: 'medium', count: 1, label: 'Tủ kính Trống Paranưng Chăm' },
      { id: 'td2-3', xPct: 81, yPct: 36, size: 52, level: 'low', count: 0, label: 'Lối cầu thang giao lưu' },
    ],
  },
  {
    id: 'canh-dieu',
    name: 'Tòa Cánh Diều (Đông Nam Á & Thế giới)',
    building: 'Khu B (Tầng 2)',
    cameraId: 'CAM-CD-01',
    cameraAreaTag: 'Khu B',
    cameraLocation: 'Phòng Trưng bày Văn hóa Đông Nam Á & Nhạc cụ Campuchia',
    cameraImage: '/images/canh-dieu/06-dan-thanh-go-campuchia.jpg',
    fps: 28,
    currentVisitors: 3,
    capacity: 8,
    occupancyPct: 38,
    status: 'Thông thoáng',
    activeGuides: 2,
    avgStayMinutes: 31,
    recommendation: 'Còn dư sức chứa lớn; phù hợp tiếp nhận các đoàn vừa check-in khung 14:00.',
    hotspots: [
      { id: 'cd-1', xPct: 26, yPct: 62, size: 80, level: 'medium', count: 1, label: 'Không gian 11 nước ĐNÁ' },
      { id: 'cd-2', xPct: 54, yPct: 48, size: 80, level: 'medium', count: 1, label: 'Sưu tập GS. Kaneko' },
      { id: 'cd-3', xPct: 76, yPct: 58, size: 80, level: 'medium', count: 1, label: 'Vòng quanh thế giới' },
    ],
  },
  {
    id: 'vuon-kien-truc',
    name: 'Vườn Kiến trúc Dân gian (10 ngôi nhà)',
    building: 'Khu C (Ngoài trời)',
    cameraId: 'CAM-VK-01',
    cameraAreaTag: 'Khu C',
    cameraLocation: 'Camera toàn cảnh Khu Vườn Kiến trúc & Điểm ký họa ngoài trời',
    cameraImage: '/images/vuon-kien-truc/09-sinh-vien-ky-hoa-vuon.jpg',
    fps: 25,
    currentVisitors: 2,
    capacity: 8,
    occupancyPct: 25,
    status: 'Thông thoáng',
    activeGuides: 4,
    avgStayMinutes: 49,
    recommendation: 'Tập trung đông quanh Nhà Rông Ba-na và Nhà Sàn dài Ê-đê; bổ sung 1 nhân sự nhắc nội quy giữ khoảng cách.',
    hotspots: [
      { id: 'vk-1', xPct: 36, yPct: 62, size: 80, level: 'medium', count: 1, label: 'Chân cầu thang Nhà Rông Ba-na' },
      { id: 'vk-2', xPct: 68, yPct: 56, size: 80, level: 'medium', count: 1, label: 'Hiên Nhà Sàn dài Ê-đê' },
      { id: 'vk-3', xPct: 20, yPct: 42, size: 52, level: 'low', count: 0, label: 'Đường dạo Nhà Mồ Gia-rai' },
    ],
  },
  {
    id: 'san-roi-nuoc',
    name: 'Sân Thủy đình Rối nước (Trước Nhà Việt)',
    building: 'Khu C (Điểm diễn cuối tuần)',
    cameraId: 'CAM-RN-01',
    cameraAreaTag: 'Khu C',
    cameraLocation: 'Khu vực Sự kiện Trưng bày Nhất thời & Luồng khách ra Thủy đình',
    cameraImage: '/images/toa-trong-dong/13-trung-bay-nhat-thoi.jpg',
    fps: 30,
    currentVisitors: 6,
    capacity: 7,
    occupancyPct: 86,
    status: 'Cảnh báo quá tải',
    activeGuides: 2,
    avgStayMinutes: 35,
    recommendation: 'Sắp đến suất diễn cuối tuần; tạm phân luồng lối đi phía Nhà Trình tường Hà Nhì để tránh ùn ứ.',
    hotspots: [
      { id: 'rn-1', xPct: 42, yPct: 64, size: 112, level: 'high', count: 3, label: 'Hàng ghế trước hồ Thủy đình' },
      { id: 'rn-2', xPct: 66, yPct: 56, size: 80, level: 'medium', count: 2, label: 'Sân hiên Nhà Việt' },
      { id: 'rn-3', xPct: 24, yPct: 48, size: 80, level: 'medium', count: 1, label: 'Lối ra Nhà Hà Nhì' },
    ],
  },
];

export const HOURLY_TRAFFIC_DATA: HourlyTrafficPoint[] = [
  { hour: '08:30', visitors: 92, capacityThreshold: 660, checkIns: 98 },
  { hour: '09:30', visitors: 248, capacityThreshold: 660, checkIns: 174 },
  { hour: '10:30', visitors: 436, capacityThreshold: 660, checkIns: 215 },
  { hour: '11:30', visitors: 382, capacityThreshold: 660, checkIns: 94 },
  { hour: '13:30', visitors: 412, capacityThreshold: 660, checkIns: 148 },
  { hour: '14:30', visitors: 562, capacityThreshold: 660, checkIns: 196 },
  { hour: '15:30', visitors: 494, capacityThreshold: 660, checkIns: 118 },
  { hour: '16:30', visitors: 285, capacityThreshold: 660, checkIns: 46 },
  { hour: '17:30', visitors: 64, capacityThreshold: 660, checkIns: 0 },
];

export const WEEKLY_TICKET_SALES: WeeklySalesPoint[] = [
  { day: 'Thứ 2', tickets: 0, revenueMillion: 0, note: 'Đóng cửa định kỳ' },
  { day: 'Thứ 3', tickets: 610, revenueMillion: 18.4, note: 'Đoàn học sinh sáng' },
  { day: 'Thứ 4', tickets: 685, revenueMillion: 21.1, note: 'Ngày thường ổn định' },
  { day: 'Thứ 5', tickets: 720, revenueMillion: 22.8, note: 'Khách quốc tế tăng' },
  { day: 'Thứ 6', tickets: 845, revenueMillion: 26.5, note: 'Cao điểm chiều' },
  { day: 'Thứ 7', tickets: 1290, revenueMillion: 41.2, note: 'Biểu diễn rối nước' },
  { day: 'Chủ nhật', tickets: 1380, revenueMillion: 44.6, note: 'Biểu diễn rối nước' },
];

export const TICKET_TIER_BREAKDOWN: TierBreakdownItem[] = [
  {
    tier: 'Người lớn (Niêm yết)',
    unitPriceLabel: '40.000 ₫',
    ticketsSold: 540,
    sharePct: 49.6,
    revenueVnd: 21600000,
  },
  {
    tier: 'Sinh viên (Có thẻ)',
    unitPriceLabel: '20.000 ₫',
    ticketsSold: 215,
    sharePct: 19.7,
    revenueVnd: 4300000,
  },
  {
    tier: 'Học sinh phổ thông',
    unitPriceLabel: '10.000 ₫',
    ticketsSold: 184,
    sharePct: 16.9,
    revenueVnd: 1840000,
  },
  {
    tier: 'Đối tượng giảm 50%',
    unitPriceLabel: '20.000 ₫',
    ticketsSold: 88,
    sharePct: 8.1,
    revenueVnd: 1760000,
  },
  {
    tier: 'Miễn vé (<6 tuổi / ICOM)',
    unitPriceLabel: '0 ₫',
    ticketsSold: 62,
    sharePct: 5.7,
    revenueVnd: 0,
  },
];

export const INITIAL_TICKET_RECORDS: TicketOrderRecord[] = [
  {
    code: 'VME-2026-1084',
    visitorName: 'Trần Hoàng Anh',
    tierLabel: 'Người lớn (40.000 ₫)',
    quantity: 3,
    timeSlot: '08:30 – 11:00',
    totalAmountVnd: 120000,
    hasGuide: false,
    status: 'Đã vào cổng',
    createdAt: '2026-12-09T08:12:15+07:00',
  },
  {
    code: 'VME-2026-1085',
    visitorName: 'Đoàn THPT Chu Văn An (28 HS)',
    tierLabel: 'Học sinh (10.000 ₫)',
    quantity: 28,
    timeSlot: '08:30 – 11:00',
    totalAmountVnd: 480000,
    hasGuide: true,
    status: 'Đã vào cổng',
    createdAt: '2026-12-09T08:24:40+07:00',
  },
  {
    code: 'VME-2026-1086',
    visitorName: 'Claire Moreau (Nhóm khách Pháp)',
    tierLabel: 'Người lớn (40.000 ₫)',
    quantity: 4,
    timeSlot: '11:00 – 14:00',
    totalAmountVnd: 460000,
    hasGuide: true,
    status: 'Chờ check-in',
    createdAt: '2026-12-09T09:05:18+07:00',
  },
  {
    code: 'VME-2026-1087',
    visitorName: 'Nguyễn Thảo Vy',
    tierLabel: 'Sinh viên (20.000 ₫)',
    quantity: 5,
    timeSlot: '14:00 – 17:30',
    totalAmountVnd: 100000,
    hasGuide: false,
    status: 'Chờ check-in',
    createdAt: '2026-12-09T09:38:02+07:00',
  },
  {
    code: 'VME-2026-1088',
    visitorName: 'Lê Văn Hùng (Gia đình)',
    tierLabel: 'Người lớn + Giảm 50%',
    quantity: 4,
    timeSlot: '14:00 – 17:30',
    totalAmountVnd: 120000,
    hasGuide: false,
    status: 'Chờ check-in',
    createdAt: '2026-12-09T10:14:27+07:00',
  },
  {
    code: 'VME-2026-1089',
    visitorName: 'Khoa Nhân học ĐH KHXH&NV',
    tierLabel: 'Sinh viên (20.000 ₫)',
    quantity: 26,
    timeSlot: '14:00 – 17:30',
    totalAmountVnd: 720000,
    hasGuide: true,
    status: 'Đã vào cổng',
    createdAt: '2026-12-09T11:02:51+07:00',
  },
  {
    code: 'VME-2026-1090',
    visitorName: 'Phạm Quốc Bảo',
    tierLabel: 'Người lớn (40.000 ₫)',
    quantity: 2,
    timeSlot: '11:00 – 14:00',
    totalAmountVnd: 80000,
    hasGuide: false,
    status: 'Đã hủy',
    createdAt: '2026-12-09T11:30:09+07:00',
  },
];

export const SECURITY_CAMERAS: SecurityCameraZone[] = [
  {
    id: 'CAM-TD-01',
    zoneName: 'Tầng 2 · Tủ kính Sách lá buông',
    artifactFocus: 'Sách lá buông Khơ-me (VME-ARM-01)',
    perimeterCm: 80,
    status: 'SAFE',
    lastCheck: '14:32:10',
    fps: 30,
  },
  {
    id: 'CAM-TD-02',
    zoneName: 'Tầng 2 · Cụm Nhạc cụ Chăm',
    artifactFocus: 'Trống Paranưng Chăm (VME-MUS-03)',
    perimeterCm: 80,
    status: 'WARNING',
    lastCheck: '14:32:14',
    fps: 30,
  },
  {
    id: 'CAM-CD-01',
    zoneName: 'Tòa Cánh Diều · Sưu tập Đông Nam Á',
    artifactFocus: 'Tranh kính Indonesia & Gốm châu Á',
    perimeterCm: 100,
    status: 'SAFE',
    lastCheck: '14:32:08',
    fps: 28,
  },
  {
    id: 'CAM-VK-01',
    zoneName: 'Vườn Kiến trúc · Nhà Rông Ba-na',
    artifactFocus: 'Cầu thang & Sàn gỗ nguyên bản',
    perimeterCm: 120,
    status: 'SAFE',
    lastCheck: '14:32:12',
    fps: 25,
  },
];

export const INITIAL_CONSERVATION_ALERTS: ConservationAlertLog[] = [
  {
    id: 'ALT-401',
    time: '14:31:52',
    cameraId: 'CAM-TD-02',
    zoneName: 'Tòa Trống Đồng · Tầng 2',
    detail: 'Phát hiện du khách đưa tay vượt vạch an toàn 80 cm quanh tủ trưng bày Trống Paranưng.',
    severity: 'Cảnh báo',
    acknowledged: false,
  },
  {
    id: 'ALT-400',
    time: '14:18:05',
    cameraId: 'CAM-TD-01',
    zoneName: 'Tòa Trống Đồng · Tầng 2',
    detail: 'Nhắc nhở bật đèn flash điện thoại trong khu vực bảo quản Sách lá buông.',
    severity: 'Nhắc nhở',
    acknowledged: true,
  },
  {
    id: 'ALT-399',
    time: '11:42:19',
    cameraId: 'CAM-VK-01',
    zoneName: 'Vườn Kiến trúc Dân gian',
    detail: 'Đoàn tham quan tập trung sát bậc thang Nhà Rông vượt ngưỡng 30 người tại một điểm.',
    severity: 'Nhắc nhở',
    acknowledged: false,
  },
];
