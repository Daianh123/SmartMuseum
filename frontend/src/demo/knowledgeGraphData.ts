import { API_BASE_URL } from './apiConfig';
import { ARTIFACTS_COLLECTION } from './vmeData';
import { translate } from './visitorTranslate';
import type { KGEdge, KGNode } from '../types';

export function formatRelationLabel(relation: string): string {
  const map: Record<string, string> = {
    THUỘC_DÂN_TỘC: 'Thuộc dân tộc',
    THUỘC_NGỮ_HỆ: 'Thuộc ngữ hệ',
    TRƯNG_BÀY_TẠI: 'Trưng bày tại',
    GẮN_VỚI_SỰ_KIỆN: 'Gắn với sự kiện',
    CHẾ_TÁC_TỪ: 'Chế tác từ',
    LIÊN_QUAN_NHÂN_VẬT: 'Liên quan nhân vật',
    THUỘC_TRIỀU_ĐẠI: 'Thuộc triều đại',
    SÁNG_LẬP: 'Sáng lập',
    KẾ_THỪA_BỞI: 'Kế thừa bởi',
    TƯƠNG_ĐỒNG_VĂN_HÓA: 'Tương đồng văn hóa',
    LIÊN_KẾT_DI_SẢN: 'Liên kết di sản',
    PHÂN_BỐ_TẠI: 'Phân bố tại',
    HIỆN_VẬT_TIÊU_BIỂU: 'Hiện vật tiêu biểu',
  };
  return map[relation] ?? relation.replace(/_/g, ' ').toLowerCase();
}

export type KgNodeType = KGNode['type'];

export interface KnowledgeNode extends KGNode {
  scope: 'vme' | 'national' | 'api';
  subtitle: string;
  vmeArtifactId?: string;
  aliases?: string[];
  eraOrGroup?: string;
}

export interface KnowledgeEdge extends KGEdge {
  hop?: 1 | 2;
}

export interface KnowledgeTriple {
  id: string;
  source: string;
  target: string;
  sourceId: string;
  targetId: string;
  relation: string;
  fact: string;
  hop: 1 | 2;
}

export interface GraphRagReasoningResult {
  mode: 'api' | 'local';
  engineLabel: string;
  latencyMs: number;
  title: string;
  answer: string;
  /** English version of a locally composed answer; absent for backend answers. */
  answerEn?: string;
  triples: KnowledgeTriple[];
  highlightedNodeIds: string[];
  hop1NodeIds: string[];
  hop2NodeIds: string[];
  highlightedEdgeIds: string[];
}

export const NODE_TYPE_META: Record<
  KgNodeType,
  {
    label: string;
    chipLabel: string;
    color: string;
    bgLight: string;
    border: string;
    description: string;
  }
> = {
  artifact: {
    label: 'Hiện vật',
    chipLabel: 'Hiện vật',
    color: '#C59B27',
    bgLight: '#FEF9E7',
    border: '#C59B27',
    description: 'Hiện vật VME & Bảo vật Quốc gia trưng bày',
  },
  dynasty: {
    label: 'Dân tộc / Triều đại',
    chipLabel: 'Dân tộc / Triều đại',
    color: '#2C4A3E',
    bgLight: '#ECF3F0',
    border: '#2C4A3E',
    description: 'Dân tộc, ngữ hệ hoặc triều đại lịch sử',
  },
  person: {
    label: 'Nhân vật',
    chipLabel: 'Nhân vật',
    color: '#5C677D',
    bgLight: '#F1F3F6',
    border: '#5C677D',
    description: 'Vua chúa, danh nhân, chủ thể văn hóa',
  },
  event: {
    label: 'Sự kiện / Nghi lễ',
    chipLabel: 'Sự kiện / Nghi lễ',
    color: '#9E2A2B',
    bgLight: '#FBECEE',
    border: '#9E2A2B',
    description: 'Lễ hội truyền thống, sự kiện lịch sử, danh hiệu UNESCO',
  },
  material: {
    label: 'Chất liệu',
    chipLabel: 'Chất liệu',
    color: '#7F5539',
    bgLight: '#F6F0EB',
    border: '#7F5539',
    description: 'Chất liệu & kỹ thuật chế tác thủ công',
  },
  gallery: {
    label: 'Không gian trưng bày',
    chipLabel: 'Không gian trưng bày',
    color: '#1F2421',
    bgLight: '#F2F3F2',
    border: '#1F2421',
    description: 'Tòa nhà & phòng trưng bày trong bảo tàng',
  },
};

export function normalizeViText(text: string): string {
  return (text || '')
    .replace(/\u00a0/g, ' ')
    .replace(/[đĐ]/g, 'd')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Bộ dữ liệu Đồ thị Tri thức thống nhất:
 * 1) Hiện vật, dân tộc, ngữ hệ, lễ hội và không gian trưng bày của Bảo tàng Dân tộc học Việt Nam (VME)
 * 2) Bảo vật Quốc gia, triều đại, nhân vật & sự kiện lịch sử trong đề tài Smart Museum (28+ nodes, 38+ edges)
 */
export const INITIAL_KG_NODES: KnowledgeNode[] = [
  // === CỤM VME (BẢO TÀNG DÂN TỘC HỌC VIỆT NAM) — BÊN TRÁI (x: 110..620) ===
  {
    id: 'trong-paranung',
    label: 'Trống Paranưng',
    type: 'artifact',
    scope: 'vme',
    vmeArtifactId: 'trong-paranung',
    subtitle: 'VME-MUS-03 · Nhạc cụ Chăm',
    eraOrGroup: 'Dân tộc Chăm · Nam Đảo',
    x: 240,
    y: 170,
    summary:
      'Nhạc cụ gõ một mặt da trâu của người Chăm, giữ nhịp thiêng trong lễ hội Katê và nghi lễ cộng đồng vùng Ninh Thuận – Bình Thuận.',
    aliases: ['trong paranung cua nguoi cham', 'paranung'],
  },
  {
    id: 'sach-la-buong',
    label: 'Sách lá buông',
    type: 'artifact',
    scope: 'vme',
    vmeArtifactId: 'sach-la-buong',
    subtitle: 'VME-HER-01 · Kinh thư Khơ-me',
    eraOrGroup: 'Dân tộc Khơ-me · Nam Á',
    x: 420,
    y: 145,
    summary:
      'Thư tịch cổ khắc bằng bút sắt trên lá cây buông phơi nắng, thoa mực than gỗ của đồng bào Khơ-me Nam Bộ để lưu giữ kinh Phật và tri thức dân gian.',
    aliases: ['sach la buong cua nguoi kho me', 'la buong'],
  },
  {
    id: 'lich-doi-muong',
    label: 'Lịch Đoi Mường',
    type: 'artifact',
    scope: 'vme',
    vmeArtifactId: 'lich-doi-muong',
    subtitle: 'VME-ARM-02 · Lịch tre thiên văn',
    eraOrGroup: 'Dân tộc Mường · Nam Á',
    x: 560,
    y: 235,
    summary:
      'Bộ lịch gồm 12 thẻ tre vót thủ công khắc vạch ký hiệu, tính ngày tốt – xấu và mùa gieo cấy theo quy luật vận hành của sao Đoi.',
    aliases: ['lich doi cua nguoi muong', 'lich tre'],
  },
  {
    id: 'nha-rong-bana',
    label: 'Nhà rông Ba Na',
    type: 'artifact',
    scope: 'vme',
    subtitle: 'Kiến trúc cộng đồng Tây Nguyên',
    eraOrGroup: 'Dân tộc Ba-na · Nam Á',
    x: 155,
    y: 350,
    summary:
      'Ngôi nhà cộng đồng mái cao vút dựng bằng gỗ, tre, nứa tại Vườn Kiến trúc — trung tâm sinh hoạt lễ hội và hội họp của buôn làng Ba-na (Kon Tum).',
    aliases: ['nha rong ba na', 'nha rong'],
  },
  {
    id: 'ao-dai-dao-do',
    label: 'Áo dài Dao Đỏ',
    type: 'artifact',
    scope: 'vme',
    vmeArtifactId: 'ao-dai-dao-do',
    subtitle: 'VME-COS-06 · Trang phục thêu tay',
    eraOrGroup: 'Dân tộc Dao Đỏ · Hmông-Dao',
    x: 345,
    y: 320,
    summary:
      'Trang phục nhuộm chàm truyền thống của phụ nữ Dao Đỏ, nổi bật với hàng chục nghìn mũi thêu chỉ đỏ mặt trái hình chữ vạn và hoa văn rừng núi.',
    aliases: ['ao dai cua nguoi dao do'],
  },
  {
    id: 'do-bat-ca-co-tu',
    label: 'Đó bắt cá Cơ-tu',
    type: 'artifact',
    scope: 'vme',
    vmeArtifactId: 'do-bat-ca-co-tu',
    subtitle: 'VME-CRF-09 · Đan lát mây tre',
    eraOrGroup: 'Dân tộc Cơ-tu · Nam Á',
    x: 165,
    y: 495,
    summary:
      'Ngư cụ đan bằng nan tre và dây mây rừng với hom một chiều giúp bắt cá bống dưới suối chảy xiết vùng Trường Sơn – Quảng Nam.',
    aliases: ['do bat ca bong cua nguoi co tu'],
  },

  // Dân tộc & Ngữ hệ (dynasty/ethnic)
  {
    id: 'eth-cham',
    label: 'Dân tộc Chăm',
    type: 'dynasty',
    scope: 'vme',
    subtitle: 'Cộng đồng cư dân duyên hải Nam Trung Bộ',
    x: 145,
    y: 80,
    summary:
      'Cộng đồng giàu di sản kiến trúc tháp gạch, gốm Bàu Trúc, dệt thổ cẩm Mỹ Nghiệp và âm nhạc nghi lễ truyền thống.',
  },
  {
    id: 'fam-nam-dao',
    label: 'Ngữ hệ Nam Đảo',
    type: 'dynasty',
    scope: 'vme',
    subtitle: 'Nhóm ngôn ngữ Chăm, Ê-đê, Gia-rai, Ra-glai, Chu-ru',
    x: 300,
    y: 55,
    summary:
      'Một trong 5 ngữ hệ của 54 dân tộc Việt Nam, đặc trưng bởi chế độ mẫu hệ, trường ca sử thi và âm nhạc cồng chiêng, trống vỗ.',
  },
  {
    id: 'eth-khome',
    label: 'Dân tộc Khơ-me',
    type: 'dynasty',
    scope: 'vme',
    subtitle: 'Cư dân bản địa vùng Đồng bằng sông Cửu Long',
    x: 490,
    y: 65,
    summary:
      'Cộng đồng gắn bó mật thiết với hệ thống chùa Nam Tông, nghệ thuật khắc chữ trên lá buông và lễ hội Ok Om Bok.',
  },
  {
    id: 'fam-nam-a',
    label: 'Ngữ hệ Nam Á',
    type: 'dynasty',
    scope: 'vme',
    subtitle: 'Nhóm ngôn ngữ Việt-Mường và Môn-Khơ-me',
    x: 615,
    y: 120,
    summary:
      'Ngữ hệ đông dân nhất Việt Nam (gồm Kinh, Mường, Khơ-me, Ba-na, Cơ-tu...), gắn với văn minh lúa nước và kỹ nghệ mây tre.',
  },
  {
    id: 'eth-bana',
    label: 'Dân tộc Ba-na',
    type: 'dynasty',
    scope: 'vme',
    subtitle: 'Cư dân Trường Sơn – Bắc Tây Nguyên',
    x: 85,
    y: 250,
    summary:
      'Chủ nhân của kiến trúc nhà rông cao vút, tượng nhà mồ và không gian văn hóa cồng chiêng Tây Nguyên.',
  },
  {
    id: 'eth-muong',
    label: 'Dân tộc Mường',
    type: 'dynasty',
    scope: 'vme',
    subtitle: 'Cư dân vùng Hòa Bình – Thanh Hóa',
    x: 610,
    y: 345,
    summary:
      'Cộng đồng lưu giữ sử thi Đẻ đất đẻ nước, dàn chiêng 12 chiếc và tri thức lịch Đoi độc đáo trên thẻ tre.',
  },

  // Sự kiện / Nghi lễ VME
  {
    id: 'evt-kate',
    label: 'Lễ hội Katê',
    type: 'event',
    scope: 'vme',
    subtitle: 'Lễ hội truyền thống lớn nhất của người Chăm',
    x: 80,
    y: 160,
    summary:
      'Diễn ra vào tháng 7 Chăm lịch để tưởng nhớ thần linh, tổ tiên và vua Pô Klong Garai với tiếng trống Paranưng và kèn Saranai.',
  },

  // Không gian trưng bày VME
  {
    id: 'gal-trong-dong',
    label: 'Tòa Trống Đồng',
    type: 'gallery',
    scope: 'vme',
    subtitle: 'Khu trưng bày 54 dân tộc Việt Nam (2 tầng)',
    x: 425,
    y: 250,
    summary:
      'Không gian trưng bày chính thức giới thiệu đời sống, trang phục, nhạc cụ và tri thức bản địa của 54 dân tộc Việt Nam theo 5 ngữ hệ.',
  },
  {
    id: 'gal-vuon-kien-truc',
    label: 'Vườn Kiến trúc',
    type: 'gallery',
    scope: 'vme',
    subtitle: 'Không gian ngoài trời (10 ngôi nhà dân gian)',
    x: 110,
    y: 425,
    summary:
      'Khu vườn rộng 2 ha quy tụ 10 công trình kiến trúc dân gian nguyên bản như Nhà rông Ba-na, Nhà dài Ê-đê, Nhà sàn Tày và hồ múa rối nước.',
  },

  // Chất liệu VME
  {
    id: 'mat-da-trau-go-mit',
    label: 'Da trâu & Gỗ mít',
    type: 'material',
    scope: 'vme',
    subtitle: 'Chất liệu chế tác nhạc cụ gõ',
    x: 245,
    y: 255,
    summary:
      'Tang trống khoét từ lõi gỗ mít nguyên khối lâu năm, bịt một mặt da trâu kéo căng bằng dây mây để tạo âm trầm vang.',
  },
  {
    id: 'mat-la-buong',
    label: 'Lá buông & Mực than',
    type: 'material',
    scope: 'vme',
    subtitle: 'Chất liệu thư tịch cổ Khơ-me',
    x: 525,
    y: 155,
    summary:
      'Lá buông non phơi ép phẳng, dùng bút kim khắc nét chữ rồi xoa hỗn hợp dầu thực vật và muội than làm nổi dòng kinh.',
  },
  {
    id: 'mat-tre-may',
    label: 'Tre nứa & Mây rừng',
    type: 'material',
    scope: 'vme',
    subtitle: 'Vật liệu đan lát & kiến trúc dân gian',
    x: 295,
    y: 455,
    summary:
      'Nan tre cật và dây mây rừng hun khói bếp chống mối mọt, dùng đan gùi, làm lịch Đoi, đó bắt cá và lợp khung nhà rông.',
  },
  {
    id: 'per-nghe-nhan-vme',
    label: 'Nghệ nhân Chăm & Khơ-me',
    type: 'person',
    scope: 'vme',
    subtitle: 'Chủ thể bảo tồn tri thức & nghề thủ công',
    x: 345,
    y: 110,
    summary:
      'Các thầy cả, sư sãi và nghệ nhân dân gian truyền dạy kỹ thuật gõ trống Katê và nghệ thuật khắc chữ trên lá buông qua nhiều thế hệ.',
  },

  // === CỤM BẢO VẬT QUỐC GIA & LỊCH SỬ VIỆT NAM (ĐỀ TÀI SMART MUSEUM) — BÊN PHẢI (x: 680..1240) ===
  {
    id: 'art_trongdong',
    label: 'Trống đồng Ngọc Lũ',
    type: 'artifact',
    scope: 'national',
    subtitle: 'Bảo vật Quốc gia · Niên đại ~2.500 năm',
    eraOrGroup: 'Văn hóa Đông Sơn',
    x: 780,
    y: 135,
    summary:
      'Đỉnh cao nghệ thuật đúc đồng văn hóa Đông Sơn với mặt trống khắc họa ngôi sao 14 cánh, đàn chim Lạc bay ngược chiều kim đồng hồ và cảnh sinh hoạt cộng đồng.',
    aliases: ['trong dong ngoc lu', 'ngoc lu'],
  },
  {
    id: 'art_anvang',
    label: 'Ấn vàng Hoàng đế chi bảo',
    type: 'artifact',
    scope: 'national',
    subtitle: 'Bảo vật Quốc gia · Đúc năm 1823 (10,78 kg)',
    eraOrGroup: 'Triều Nguyễn',
    x: 920,
    y: 295,
    summary:
      'Kim ấn lớn và đẹp nhất của Triều Nguyễn bằng vàng ròng 10 tuổi, đúc năm Minh Mạng thứ 4 (1823), gắn với lễ thoái vị của Vua Bảo Đại ngày 30/8/1945.',
    aliases: ['an vang hoang de chi bao', 'hoang de chi bao', 'an vang'],
  },
  {
    id: 'art_cuudinh',
    label: 'Cửu Đỉnh Huế',
    type: 'artifact',
    scope: 'national',
    subtitle: 'Bảo vật Quốc gia · Di sản Tư liệu UNESCO 2024',
    eraOrGroup: 'Triều Nguyễn (1835–1837)',
    x: 1125,
    y: 350,
    summary:
      'Chín chiếc đỉnh đồng đồ sộ đặt trước Thế Tổ Miếu (Hoàng thành Huế) khắc 162 bức phù điêu tinh xảo biểu trưng cho non sông và chủ quyền Đại Nam.',
    aliases: ['cuu dinh hue', 'cuu dinh'],
  },
  {
    id: 'art_mocban',
    label: 'Mộc Bản Triều Nguyễn',
    type: 'artifact',
    scope: 'national',
    subtitle: 'Di sản Tư liệu Thế giới UNESCO đầu tiên của VN (2009)',
    eraOrGroup: 'Triều Nguyễn',
    x: 1185,
    y: 190,
    summary:
      'Hơn 34.000 tấm ván gỗ khắc chữ Hán-Nôm ngược dùng để in các bộ chính sử như Đại Nam Thực Lục, Khâm định Việt sử Thông giám Cương mục.',
    aliases: ['moc ban trieu nguyen', 'moc ban'],
  },
  {
    id: 'art_biatiensi',
    label: 'Bia Tiến sĩ Văn Miếu',
    type: 'artifact',
    scope: 'national',
    subtitle: 'Di sản Tư liệu UNESCO · 82 bia đá (1442–1779)',
    eraOrGroup: 'Triều Lê Sơ – Lê Trung Hưng',
    x: 840,
    y: 485,
    summary:
      '82 tấm bia đá đặt trên lưng rùa ghi danh 1.304 vị tiến sĩ, khắc thông điệp bất hủ "Hiền tài là nguyên khí của quốc gia".',
    aliases: ['bia tien si van mieu', 'van mieu'],
  },
  {
    id: 'art_gomchudau',
    label: 'Bình Gốm Hoa Lam Chu Đậu',
    type: 'artifact',
    scope: 'national',
    subtitle: 'Thế kỷ XV · Con đường Tơ lụa trên biển',
    eraOrGroup: 'Triều Lê Sơ',
    x: 695,
    y: 445,
    summary:
      'Tuyệt tác gốm men tro trấu vẽ lam coban xuất khẩu ra hàng chục quốc gia, tiêu biểu là bình tỳ bà lưu giữ tại Bảo tàng Topkapi (Thổ Nhĩ Kỳ).',
    aliases: ['binh gom hoa lam chu dau', 'gom chu dau'],
  },

  // Thời kỳ / Triều đại
  {
    id: 'dyn_dongson',
    label: 'Văn hóa Đông Sơn',
    type: 'dynasty',
    scope: 'national',
    subtitle: 'Thế kỷ VII TCN – Thế kỷ I SCN',
    x: 780,
    y: 50,
    summary:
      'Nền văn minh rực rỡ thời kỳ dựng nước Văn Lang – Âu Lạc, đặt nền móng cho kỹ nghệ luyện kim đồng thau và biểu tượng trống đồng Việt Nam.',
  },
  {
    id: 'dyn_leso',
    label: 'Triều Lê Sơ',
    type: 'dynasty',
    scope: 'national',
    subtitle: '1428 – 1527 · Thời kỳ thịnh trị Hồng Đức',
    x: 735,
    y: 355,
    summary:
      'Triều đại hưng thịnh về Nho học, pháp chế (Luật Hồng Đức), giáo dục khoa cử và thủ công mỹ nghệ gốm Chu Đậu.',
  },
  {
    id: 'dyn_nguyen',
    label: 'Triều Nguyễn',
    type: 'dynasty',
    scope: 'national',
    subtitle: '1802 – 1945 · Triều đại phong kiến cuối cùng',
    x: 1050,
    y: 155,
    summary:
      'Triều đại thống nhất lãnh thổ từ Bắc vào Nam, để lại hệ thống di sản cung đình Huế, Mộc bản, Châu bản và Cửu Đỉnh đồ sộ.',
  },

  // Nhân vật lịch sử
  {
    id: 'per_minhmang',
    label: 'Vua Minh Mạng',
    type: 'person',
    scope: 'national',
    subtitle: 'Hoàng đế thứ hai Triều Nguyễn (1820–1841)',
    x: 1075,
    y: 250,
    summary:
      'Vị vua cải cách hành chính sâu rộng, trực tiếp cho đúc Ấn vàng Hoàng đế chi bảo (1823) và Cửu Đỉnh Huế (1835).',
  },
  {
    id: 'per_baodai',
    label: 'Vua Bảo Đại',
    type: 'person',
    scope: 'national',
    subtitle: 'Vị hoàng đế cuối cùng của Việt Nam',
    x: 915,
    y: 190,
    summary:
      'Ngày 30/8/1945 tại Ngọ Môn (Huế), Vua Bảo Đại tuyên bố thoái vị và trao lại Ấn vàng Hoàng đế chi bảo cho Chính phủ Cách mạng lâm thời.',
  },
  {
    id: 'per_lethanhtong',
    label: 'Vua Lê Thánh Tông',
    type: 'person',
    scope: 'national',
    subtitle: 'Minh quân thời Lê Sơ (1460–1497)',
    x: 865,
    y: 390,
    summary:
      'Người khởi xướng dựng những tấm Bia Tiến sĩ đầu tiên tại Văn Miếu – Quốc Tử Giám năm 1484 để tôn vinh nhân tài.',
  },

  // Sự kiện lịch sử
  {
    id: 'evt_1945',
    label: 'Cách mạng Tháng Tám 1945',
    type: 'event',
    scope: 'national',
    subtitle: 'Mốc son lịch sử 30/8/1945 tại Ngọ Môn',
    x: 925,
    y: 85,
    summary:
      'Sự kiện lịch sử trọng đại chấm dứt chế độ quân chủ, khai sinh nước Việt Nam Dân chủ Cộng hòa, đánh dấu bằng lễ trao ấn – kiếm.',
  },
  {
    id: 'evt_unesco',
    label: 'Di sản Tư liệu UNESCO',
    type: 'event',
    scope: 'national',
    subtitle: 'Chương trình Ký ức Thế giới (Memory of the World)',
    x: 1035,
    y: 480,
    summary:
      'Danh hiệu cao quý của UNESCO vinh danh các di sản tư liệu đặc biệt giá trị của Việt Nam như Mộc Bản Triều Nguyễn, Bia Tiến sĩ Văn Miếu và Cửu Đỉnh Huế.',
  },

  // Chất liệu lịch sử
  {
    id: 'mat_dong',
    label: 'Đồng thau Đông Sơn',
    type: 'material',
    scope: 'national',
    subtitle: 'Hợp kim đồng – thiếc – chì cổ đại',
    x: 685,
    y: 225,
    summary:
      'Hợp kim đồng thau đạt chuẩn kỹ thuật cao cho phép đúc trống đồng kích thước lớn với hoa văn siêu mảnh sắc nét.',
  },
  {
    id: 'mat_vang',
    label: 'Vàng ròng 10 tuổi',
    type: 'material',
    scope: 'national',
    subtitle: 'Chất liệu kim ấn vương triều',
    x: 985,
    y: 390,
    summary:
      'Vàng nguyên chất nặng 10,78 kg dùng đúc bảo ấn tượng trưng cho quyền uy tối cao của hoàng đế Triều Nguyễn.',
  },

  // Phòng trưng bày bảo vật (theo Chương 3 PDF)
  {
    id: 'gal_dongson',
    label: 'Phòng Đông Sơn (B1)',
    type: 'gallery',
    scope: 'national',
    subtitle: 'Tầng 1 · Không gian Văn minh Việt cổ',
    x: 880,
    y: 120,
    summary:
      'Không gian trưng bày chuyên đề nghệ thuật đúc đồng Đông Sơn với tâm điểm là Trống đồng Ngọc Lũ.',
  },
  {
    id: 'gal_trieunguyen',
    label: 'Phòng Triều Nguyễn (C1)',
    type: 'gallery',
    scope: 'national',
    subtitle: 'Tầng 2 · Di sản Cung đình Huế',
    x: 1175,
    y: 280,
    summary:
      'Không gian trưng bày bảo vật Triều Nguyễn gồm Ấn vàng Hoàng đế chi bảo, mô hình Cửu Đỉnh Huế và Mộc Bản.',
  },
  {
    id: 'gal_leso',
    label: 'Phòng Lê Sơ & Gốm sứ (A2)',
    type: 'gallery',
    scope: 'national',
    subtitle: 'Tầng 1 · Tri thức Khoa cử & Mỹ thuật',
    x: 705,
    y: 525,
    summary:
      'Không gian giới thiệu truyền thống hiếu học qua Bia Tiến sĩ Văn Miếu và giao thương gốm Hoa Lam Chu Đậu.',
  },
];

export const INITIAL_KG_EDGES: KnowledgeEdge[] = [
  // === CẠNH CỤM VME ===
  {
    id: 'vme-e1',
    source: 'trong-paranung',
    relation: 'THUỘC_DÂN_TỘC',
    target: 'eth-cham',
    fact: 'Trống Paranưng là nhạc cụ gõ thiêng đặc trưng trong đời sống văn hóa của dân tộc Chăm.',
  },
  {
    id: 'vme-e2',
    source: 'eth-cham',
    relation: 'THUỘC_NGỮ_HỆ',
    target: 'fam-nam-dao',
    fact: 'Dân tộc Chăm thuộc Ngữ hệ Nam Đảo cùng với người Ê-đê, Gia-rai, Ra-glai và Chu-ru.',
  },
  {
    id: 'vme-e3',
    source: 'trong-paranung',
    relation: 'GẮN_VỚI_SỰ_KIỆN',
    target: 'evt-kate',
    fact: 'Trống Paranưng giữ vai trò dẫn nhịp chính trong nghi lễ mở cửa tháp của Lễ hội Katê.',
  },
  {
    id: 'vme-e4',
    source: 'trong-paranung',
    relation: 'CHẾ_TÁC_TỪ',
    target: 'mat-da-trau-go-mit',
    fact: 'Trống Paranưng được làm từ tang gỗ mít nguyên khối và một mặt bịt da trâu kéo dây mây.',
  },
  {
    id: 'vme-e5',
    source: 'trong-paranung',
    relation: 'TRƯNG_BÀY_TẠI',
    target: 'gal-trong-dong',
    fact: 'Trống Paranưng được trưng bày tại Tầng 2, Tòa Trống Đồng trong không gian Chăm – Hoa – Khơ-me.',
  },
  {
    id: 'vme-e6',
    source: 'trong-paranung',
    relation: 'LIÊN_QUAN_NHÂN_VẬT',
    target: 'per-nghe-nhan-vme',
    fact: 'Các nghệ nhân và thầy cả Mư-duôn người Chăm trực tiếp giữ gìn kỹ thuật vỗ trống Paranưng.',
  },
  {
    id: 'vme-e7',
    source: 'sach-la-buong',
    relation: 'THUỘC_DÂN_TỘC',
    target: 'eth-khome',
    fact: 'Sách lá buông là di sản thư tịch quý giá của đồng bào dân tộc Khơ-me vùng Đồng bằng sông Cửu Long.',
  },
  {
    id: 'vme-e8',
    source: 'eth-khome',
    relation: 'THUỘC_NGỮ_HỆ',
    target: 'fam-nam-a',
    fact: 'Dân tộc Khơ-me thuộc nhóm ngôn ngữ Môn – Khơ-me trong Ngữ hệ Nam Á.',
  },
  {
    id: 'vme-e9',
    source: 'sach-la-buong',
    relation: 'CHẾ_TÁC_TỪ',
    target: 'mat-la-buong',
    fact: 'Sách lá buông được chế tác từ lá buông phơi phẳng, khắc bằng bút sắt và thoa mực than.',
  },
  {
    id: 'vme-e10',
    source: 'sach-la-buong',
    relation: 'TRƯNG_BÀY_TẠI',
    target: 'gal-trong-dong',
    fact: 'Sách lá buông hiện được trưng bày trang trọng tại Tầng 2, Tòa Trống Đồng.',
  },
  {
    id: 'vme-e11',
    source: 'sach-la-buong',
    relation: 'LIÊN_QUAN_NHÂN_VẬT',
    target: 'per-nghe-nhan-vme',
    fact: 'Các vị sư sãi và nghệ nhân Khơ-me truyền thụ kỹ thuật khắc kinh chữ Pali trên lá buông.',
  },
  {
    id: 'vme-e12',
    source: 'lich-doi-muong',
    relation: 'THUỘC_DÂN_TỘC',
    target: 'eth-muong',
    fact: 'Lịch Đoi là bộ lịch thiên văn cổ truyền do người Mường sáng tạo từ quan sát sao Đoi.',
  },
  {
    id: 'vme-e13',
    source: 'eth-muong',
    relation: 'THUỘC_NGỮ_HỆ',
    target: 'fam-nam-a',
    fact: 'Dân tộc Mường nằm trong nhóm Việt – Mường thuộc Ngữ hệ Nam Á.',
  },
  {
    id: 'vme-e14',
    source: 'lich-doi-muong',
    relation: 'CHẾ_TÁC_TỪ',
    target: 'mat-tre-may',
    fact: 'Lịch Đoi gồm 12 thẻ tre vót thủ công, khắc vạch ngày tốt – xấu và liên kết bằng dây mây.',
  },
  {
    id: 'vme-e15',
    source: 'lich-doi-muong',
    relation: 'TRƯNG_BÀY_TẠI',
    target: 'gal-trong-dong',
    fact: 'Lịch Đoi của người Mường được trưng bày tại Tầng 1, Tòa Trống Đồng.',
  },
  {
    id: 'vme-e16',
    source: 'nha-rong-bana',
    relation: 'THUỘC_DÂN_TỘC',
    target: 'eth-bana',
    fact: 'Nhà rông mái rìu cao vút là biểu tượng kiến trúc cộng đồng của dân tộc Ba-na.',
  },
  {
    id: 'vme-e17',
    source: 'eth-bana',
    relation: 'THUỘC_NGỮ_HỆ',
    target: 'fam-nam-a',
    fact: 'Dân tộc Ba-na thuộc nhóm ngôn ngữ Môn – Khơ-me (Ngữ hệ Nam Á).',
  },
  {
    id: 'vme-e18',
    source: 'nha-rong-bana',
    relation: 'TRƯNG_BÀY_TẠI',
    target: 'gal-vuon-kien-truc',
    fact: 'Nhà rông Ba-na được phục dựng nguyên bản ngay trung tâm Vườn Kiến trúc Ngoài trời.',
  },
  {
    id: 'vme-e19',
    source: 'nha-rong-bana',
    relation: 'CHẾ_TÁC_TỪ',
    target: 'mat-tre-may',
    fact: 'Nhà rông Ba-na dựng hoàn toàn bằng gỗ quý, tre nứa và lạt mây buộc thủ công không dùng đinh sắt.',
  },
  {
    id: 'vme-e20',
    source: 'ao-dai-dao-do',
    relation: 'TRƯNG_BÀY_TẠI',
    target: 'gal-trong-dong',
    fact: 'Áo dài Dao Đỏ được trưng bày tại Tầng 2, Tòa Trống Đồng trong không gian Hmông – Dao.',
  },
  {
    id: 'vme-e21',
    source: 'do-bat-ca-co-tu',
    relation: 'CHẾ_TÁC_TỪ',
    target: 'mat-tre-may',
    fact: 'Đó bắt cá Cơ-tu được đan thủ công từ nan tre vót mảnh và dây mây rừng bền dẻo.',
  },
  {
    id: 'vme-e22',
    source: 'do-bat-ca-co-tu',
    relation: 'TRƯNG_BÀY_TẠI',
    target: 'gal-trong-dong',
    fact: 'Đó bắt cá bống của người Cơ-tu hiện được trưng bày tại Tầng 1, Tòa Trống Đồng.',
  },

  // === CẠNH CỤM BẢO VẬT QUỐC GIA & LỊCH SỬ ===
  {
    id: 'kg-e1',
    source: 'art_trongdong',
    relation: 'THUỘC_TRIỀU_ĐẠI',
    target: 'dyn_dongson',
    fact: 'Trống đồng Ngọc Lũ là bảo vật tiêu biểu nhất của Văn hóa Đông Sơn (khoảng 2.500 năm tuổi).',
  },
  {
    id: 'kg-e2',
    source: 'art_trongdong',
    relation: 'CHẾ_TÁC_TỪ',
    target: 'mat_dong',
    fact: 'Trống đồng Ngọc Lũ được đúc từ hợp kim đồng thau Đông Sơn với họa tiết chim Lạc và ngôi sao 14 cánh.',
  },
  {
    id: 'kg-e3',
    source: 'art_trongdong',
    relation: 'TRƯNG_BÀY_TẠI',
    target: 'gal_dongson',
    fact: 'Trống đồng Ngọc Lũ được trưng bày làm điểm nhấn trung tâm tại Phòng Đông Sơn (B1).',
  },
  {
    id: 'kg-e4',
    source: 'gal_dongson',
    relation: 'KẾ_THỪA_BỞI',
    target: 'gal-trong-dong',
    fact: 'Biểu tượng trống đồng Đông Sơn được lấy làm cảm hứng kiến trúc và tên gọi cho Tòa Trống Đồng VME.',
  },
  {
    id: 'kg-e5',
    source: 'art_anvang',
    relation: 'THUỘC_TRIỀU_ĐẠI',
    target: 'dyn_nguyen',
    fact: 'Ấn vàng Hoàng đế chi bảo là kim ấn truyền quốc tối cao của Triều Nguyễn.',
  },
  {
    id: 'kg-e6',
    source: 'art_anvang',
    relation: 'LIÊN_QUAN_NHÂN_VẬT',
    target: 'per_minhmang',
    fact: 'Vua Minh Mạng trực tiếp cho đúc Ấn vàng Hoàng đế chi bảo vào năm 1823.',
  },
  {
    id: 'kg-e7',
    source: 'art_anvang',
    relation: 'LIÊN_QUAN_NHÂN_VẬT',
    target: 'per_baodai',
    fact: 'Vua Bảo Đại là vị hoàng đế cuối cùng nắm giữ và thực hiện lễ trao Ấn vàng Hoàng đế chi bảo.',
  },
  {
    id: 'kg-e8',
    source: 'art_anvang',
    relation: 'CHẾ_TÁC_TỪ',
    target: 'mat_vang',
    fact: 'Ấn vàng Hoàng đế chi bảo đúc bằng vàng ròng 10 tuổi với trọng lượng lên tới 10,78 kg.',
  },
  {
    id: 'kg-e9',
    source: 'art_anvang',
    relation: 'TRƯNG_BÀY_TẠI',
    target: 'gal_trieunguyen',
    fact: 'Ấn vàng Hoàng đế chi bảo được giới thiệu tại Phòng Di sản Triều Nguyễn (C1).',
  },
  {
    id: 'kg-e10',
    source: 'per_baodai',
    relation: 'GẮN_VỚI_SỰ_KIỆN',
    target: 'evt_1945',
    fact: 'Trong Cách mạng Tháng Tám 1945 (ngày 30/8/1945), Vua Bảo Đại thoái vị tại Ngọ Môn và giao nộp quốc ấn.',
  },
  {
    id: 'kg-e11',
    source: 'art_anvang',
    relation: 'GẮN_VỚI_SỰ_KIỆN',
    target: 'evt_1945',
    fact: 'Ấn vàng Hoàng đế chi bảo là chứng nhân lịch sử của thời khắc Cách mạng Tháng Tám 1945.',
  },
  {
    id: 'kg-e12',
    source: 'per_minhmang',
    relation: 'THUỘC_TRIỀU_ĐẠI',
    target: 'dyn_nguyen',
    fact: 'Vua Minh Mạng trị vì giai đoạn 1820–1841, đặt nền tảng thể chế vững mạnh cho Triều Nguyễn.',
  },
  {
    id: 'kg-e13',
    source: 'art_cuudinh',
    relation: 'THUỘC_TRIỀU_ĐẠI',
    target: 'dyn_nguyen',
    fact: 'Cửu Đỉnh Huế là công trình đúc đồng quy mô lớn bậc nhất thời Triều Nguyễn.',
  },
  {
    id: 'kg-e14',
    source: 'art_cuudinh',
    relation: 'LIÊN_QUAN_NHÂN_VẬT',
    target: 'per_minhmang',
    fact: 'Vua Minh Mạng cho khởi đúc Cửu Đỉnh Huế vào năm 1835 và hoàn thành năm 1837.',
  },
  {
    id: 'kg-e15',
    source: 'art_cuudinh',
    relation: 'GẮN_VỚI_SỰ_KIỆN',
    target: 'evt_unesco',
    fact: 'Những bản đúc nổi trên Cửu Đỉnh Huế được UNESCO công nhận Di sản Tư liệu khu vực châu Á – TBD năm 2024.',
  },
  {
    id: 'kg-e16',
    source: 'art_cuudinh',
    relation: 'TRƯNG_BÀY_TẠI',
    target: 'gal_trieunguyen',
    fact: 'Hồ sơ và mô hình phù điêu Cửu Đỉnh Huế được trưng bày tại Phòng Triều Nguyễn (C1).',
  },
  {
    id: 'kg-e17',
    source: 'art_mocban',
    relation: 'THUỘC_TRIỀU_ĐẠI',
    target: 'dyn_nguyen',
    fact: 'Mộc Bản Triều Nguyễn là bộ ván khắc dùng để in ấn chính sử và điển chế của Triều Nguyễn.',
  },
  {
    id: 'kg-e18',
    source: 'art_mocban',
    relation: 'GẮN_VỚI_SỰ_KIỆN',
    target: 'evt_unesco',
    fact: 'Mộc Bản Triều Nguyễn được UNESCO công nhận là Di sản Tư liệu Thế giới đầu tiên của Việt Nam (2009).',
  },
  {
    id: 'kg-e19',
    source: 'art_mocban',
    relation: 'TRƯNG_BÀY_TẠI',
    target: 'gal_trieunguyen',
    fact: 'Bản khắc Mộc Bản Triều Nguyễn được giới thiệu tại Phòng Triều Nguyễn (C1).',
  },
  {
    id: 'kg-e20',
    source: 'art_biatiensi',
    relation: 'THUỘC_TRIỀU_ĐẠI',
    target: 'dyn_leso',
    fact: 'Bia Tiến sĩ Văn Miếu được khởi dựng dưới Triều Lê Sơ nhằm khuyến học và đề cao hiền tài.',
  },
  {
    id: 'kg-e21',
    source: 'art_biatiensi',
    relation: 'LIÊN_QUAN_NHÂN_VẬT',
    target: 'per_lethanhtong',
    fact: 'Vua Lê Thánh Tông là người ban chiếu dựng những tấm Bia Tiến sĩ đầu tiên năm 1484.',
  },
  {
    id: 'kg-e22',
    source: 'per_lethanhtong',
    relation: 'SÁNG_LẬP',
    target: 'art_biatiensi',
    fact: 'Vua Lê Thánh Tông trực tiếp chỉ đạo soạn văn bia tôn vinh trí thức Đại Việt.',
  },
  {
    id: 'kg-e23',
    source: 'art_biatiensi',
    relation: 'GẮN_VỚI_SỰ_KIỆN',
    target: 'evt_unesco',
    fact: '82 Bia Tiến sĩ Văn Miếu được UNESCO vinh danh là Di sản Tư liệu Thế giới năm 2011.',
  },
  {
    id: 'kg-e24',
    source: 'art_biatiensi',
    relation: 'TRƯNG_BÀY_TẠI',
    target: 'gal_leso',
    fact: 'Tư liệu Bia Tiến sĩ Văn Miếu được giới thiệu tại Phòng Lê Sơ & Gốm sứ (A2).',
  },
  {
    id: 'kg-e25',
    source: 'art_gomchudau',
    relation: 'THUỘC_TRIỀU_ĐẠI',
    target: 'dyn_leso',
    fact: 'Bình Gốm Hoa Lam Chu Đậu đạt đỉnh cao nghệ thuật xuất khẩu vào thời Triều Lê Sơ (thế kỷ XV).',
  },
  {
    id: 'kg-e26',
    source: 'art_gomchudau',
    relation: 'TRƯNG_BÀY_TẠI',
    target: 'gal_leso',
    fact: 'Bình Gốm Hoa Lam Chu Đậu được trưng bày tại Phòng Lê Sơ & Gốm sứ (A2).',
  },
  {
    id: 'kg-e27',
    source: 'dyn_dongson',
    relation: 'KẾ_THỪA_BỞI',
    target: 'dyn_leso',
    fact: 'Truyền thống văn hóa – nghệ thuật Đông Sơn được các triều đại phong kiến như Triều Lê Sơ tiếp nối và phát triển.',
  },
  {
    id: 'kg-e28',
    source: 'dyn_leso',
    relation: 'KẾ_THỪA_BỞI',
    target: 'dyn_nguyen',
    fact: 'Thể chế quân chủ, khoa cử và thư tịch từ Triều Lê Sơ được kế thừa qua Triều Nguyễn.',
  },
];

// Bổ sung tự động đủ 17/17 hiện vật VME + Tòa Cánh Diều để không bao giờ gãy liên kết chéo
(function syncFullMuseumGraph() {
  const existingNodeIds = new Set(INITIAL_KG_NODES.map((n) => n.id));
  const existingEdgeIds = new Set(INITIAL_KG_EDGES.map((e) => e.id));

  const pushNode = (node: KnowledgeNode) => {
    if (existingNodeIds.has(node.id)) return;
    existingNodeIds.add(node.id);
    INITIAL_KG_NODES.push(node);
  };
  const pushEdge = (edge: KnowledgeEdge) => {
    if (existingEdgeIds.has(edge.id) || !existingNodeIds.has(edge.source) || !existingNodeIds.has(edge.target)) {
      return;
    }
    existingEdgeIds.add(edge.id);
    INITIAL_KG_EDGES.push(edge);
  };

  pushNode({
    id: 'gal-canh-dieu',
    label: 'Tòa Cánh Diều',
    type: 'gallery',
    scope: 'vme',
    subtitle: 'Khu B · Bảo tàng Đông Nam Á',
    eraOrGroup: '5 chủ đề Đông Nam Á',
    x: 565,
    y: 465,
    summary:
      'Tòa nhà 4 tầng mang dáng cánh diều trong khuôn viên Bảo tàng Dân tộc học Việt Nam, trưng bày gần 400 hiện vật và 130 ảnh tư liệu văn hóa Đông Nam Á.',
    aliases: ['toa canh dieu', 'canh dieu', 'bao tang dong nam a'],
  });

  // Đảm bảo đủ 17/17 hiện vật VME từ ARTIFACTS_COLLECTION
  let extraIdx = 0;
  for (const art of ARTIFACTS_COLLECTION) {
    if (!existingNodeIds.has(art.id)) {
      const col = extraIdx % 4;
      const row = Math.floor(extraIdx / 4);
      extraIdx += 1;
      pushNode({
        id: art.id,
        label: art.name,
        type: 'artifact',
        scope: 'vme',
        vmeArtifactId: art.id,
        subtitle: `${art.catalogCode} · ${art.ethnicGroup}`,
        eraOrGroup: `Dân tộc ${art.ethnicGroup} · ${art.languageFamily}`,
        x: 105 + col * 135,
        y: 355 + row * 72,
        summary: art.description || art.shortNote,
        aliases: [art.catalogCode, art.ethnicGroup],
      });
    }
    const galId = art.location.toLowerCase().includes('cánh diều')
      ? 'gal-canh-dieu'
      : art.location.toLowerCase().includes('vườn')
      ? 'gal-vuon-kien-truc'
      : 'gal-trong-dong';
    pushEdge({
      id: `sync-gal-${art.id}`,
      source: art.id,
      relation: 'TRƯNG_BÀY_TẠI',
      target: galId,
      fact: `${art.name} (${art.catalogCode}) của dân tộc ${art.ethnicGroup} trưng bày tại ${art.location}.`,
    });
  }

  // Các hiện vật tiêu biểu Tòa Cánh Diều (Bảo tàng Đông Nam Á)
  const kiteNodes: KnowledgeNode[] = [
    {
      id: 'cd-tuong-phat-myanmar',
      label: 'Tượng Phật Myanmar',
      type: 'artifact',
      scope: 'vme',
      subtitle: 'VME-CD-02 · Tôn giáo (Myanmar)',
      eraOrGroup: 'Đông Nam Á · Tòa Cánh Diều',
      x: 680,
      y: 380,
      summary: 'Tượng Phật sơn son thếp vàng tiêu biểu cho truyền thống Phật giáo Nam tông Myanmar, trưng bày tại tầng 1 Tòa Cánh Diều.',
      aliases: ['tuong phat myanmar', 'phat giao myanmar'],
    },
    {
      id: 'cd-bo-do-an-trau',
      label: 'Bộ đồ ăn trầu Thái Lan & Malaysia',
      type: 'artifact',
      scope: 'vme',
      subtitle: 'VME-CD-08/09 · Đời sống hàng ngày',
      eraOrGroup: 'Đông Nam Á · Tòa Cánh Diều',
      x: 685,
      y: 465,
      summary: 'Bộ khay ăn trầu Thái Lan (kim loại, gốm sơn mài) và Tepak Sirih Malaysia (đồng thau chạm hoa văn), thể hiện tục ăn trầu hiếu khách chung khắp Đông Nam Á.',
      aliases: ['bo do an trau', 'tepak sirih', 'thai lan', 'malaysia'],
    },
    {
      id: 'cd-sach-la-co-lao',
      label: 'Sách lá cọ người Lào',
      type: 'artifact',
      scope: 'vme',
      subtitle: 'VME-CD-05 · Tôn giáo (Lào)',
      eraOrGroup: 'Đông Nam Á · Tòa Cánh Diều',
      x: 675,
      y: 540,
      summary: 'Kinh điển Phật giáo và tri thức dân gian khắc trên lá cọ phơi khô của người Lào, có nét tương đồng gần gũi với Sách lá buông người Khơ-me.',
      aliases: ['sach la co', 'sach la co lao'],
    },
    {
      id: 'cd-dao-ho-than-indonesia',
      label: 'Dao hộ thân Indonesia (Keris)',
      type: 'artifact',
      scope: 'vme',
      subtitle: 'VME-CD-07 · Đời sống xã hội',
      eraOrGroup: 'Đông Nam Á · Tòa Cánh Diều',
      x: 560,
      y: 555,
      summary: 'Vật phẩm hộ thân truyền thống Keris biểu trưng cho phẩm giá và địa vị của người đàn ông Indonesia.',
      aliases: ['dao ho than', 'keris', 'indonesia'],
    },
  ];
  for (const kn of kiteNodes) {
    pushNode(kn);
    pushEdge({
      id: `sync-cd-${kn.id}`,
      source: kn.id,
      relation: 'TRƯNG_BÀY_TẠI',
      target: 'gal-canh-dieu',
      fact: `${kn.label} được trưng bày trong không gian 5 chủ đề tại tầng 1 Tòa Cánh Diều (Bảo tàng Đông Nam Á).`,
    });
  }
  pushEdge({
    id: 'sync-cd-laco-labuong',
    source: 'cd-sach-la-co-lao',
    relation: 'TƯƠNG_ĐỒNG_VĂN_HÓA',
    target: 'sach-la-buong',
    fact: 'Sách lá cọ của người Lào (Tòa Cánh Diều) chia sẻ kỹ thuật chế tác thư tịch cổ trên lá tự nhiên với Sách lá buông của người Khơ-me (Tòa Trống Đồng).',
  });
})();

export const QUERY_TO_NODE_ALIASES: Record<string, string> = {
  'trong-paranung': 'trong-paranung',
  'sach-la-buong': 'sach-la-buong',
  'lich-doi-muong': 'lich-doi-muong',
  'ao-dai-dao-do': 'ao-dai-dao-do',
  'do-bat-ca-co-tu': 'do-bat-ca-co-tu',
  'nha-rong-bana': 'nha-rong-bana',
  'toa-canh-dieu': 'gal-canh-dieu',
  'canh-dieu': 'gal-canh-dieu',
  'toa-trong-dong': 'gal-trong-dong',
  'vuon-kien-truc': 'gal-vuon-kien-truc',
  art_trongdong: 'art_trongdong',
  art_anvang: 'art_anvang',
  art_cuudinh: 'art_cuudinh',
  art_mocban: 'art_mocban',
  art_biatiensi: 'art_biatiensi',
  art_gomchudau: 'art_gomchudau',
};

export function resolveNodeIdParam(param: string | null): string | null {
  if (!param) return null;
  const trimmed = param.trim();
  if (QUERY_TO_NODE_ALIASES[trimmed]) return QUERY_TO_NODE_ALIASES[trimmed];
  if (INITIAL_KG_NODES.some((n) => n.id === trimmed)) return trimmed;
  const norm = normalizeViText(trimmed);
  const byLabel = INITIAL_KG_NODES.find(
    (n) =>
      normalizeViText(n.label) === norm ||
      n.aliases?.some((a) => normalizeViText(a) === norm)
  );
  return byLabel?.id ?? null;
}

export function buildAdjacencyMap(
  nodes: KnowledgeNode[],
  edges: KnowledgeEdge[]
): Map<string, Array<{ edge: KnowledgeEdge; neighborId: string }>> {
  const nodeIds = new Set(nodes.map((n) => n.id));
  const map = new Map<string, Array<{ edge: KnowledgeEdge; neighborId: string }>>();
  for (const n of nodes) {
    map.set(n.id, []);
  }
  for (const edge of edges) {
    if (!nodeIds.has(edge.source) || !nodeIds.has(edge.target)) continue;
    map.get(edge.source)?.push({ edge, neighborId: edge.target });
    map.get(edge.target)?.push({ edge, neighborId: edge.source });
  }
  return map;
}

export function computeTwoHopNeighborhood(
  centerNodeId: string | null,
  edges: KnowledgeEdge[]
): {
  hop1NodeIds: Set<string>;
  hop2NodeIds: Set<string>;
  hop1EdgeIds: Set<string>;
  hop2EdgeIds: Set<string>;
} {
  const hop1NodeIds = new Set<string>();
  const hop2NodeIds = new Set<string>();
  const hop1EdgeIds = new Set<string>();
  const hop2EdgeIds = new Set<string>();

  if (!centerNodeId) {
    return { hop1NodeIds, hop2NodeIds, hop1EdgeIds, hop2EdgeIds };
  }

  for (const e of edges) {
    if (e.source === centerNodeId) {
      hop1NodeIds.add(e.target);
      hop1EdgeIds.add(e.id);
    } else if (e.target === centerNodeId) {
      hop1NodeIds.add(e.source);
      hop1EdgeIds.add(e.id);
    }
  }

  for (const e of edges) {
    if (hop1EdgeIds.has(e.id)) continue;
    const srcInHop1 = hop1NodeIds.has(e.source);
    const tgtInHop1 = hop1NodeIds.has(e.target);
    if (srcInHop1 && e.target !== centerNodeId) {
      hop2EdgeIds.add(e.id);
      if (!hop1NodeIds.has(e.target)) hop2NodeIds.add(e.target);
    } else if (tgtInHop1 && e.source !== centerNodeId) {
      hop2EdgeIds.add(e.id);
      if (!hop1NodeIds.has(e.source)) hop2NodeIds.add(e.source);
    }
  }

  return { hop1NodeIds, hop2NodeIds, hop1EdgeIds, hop2EdgeIds };
}

/**
 * Tìm đường đi 2-hop (hoặc đường đi ngắn nhất tối đa 3 hop nếu 2 nút ở 2 cụm xa)
 * và tổng hợp giải trình GraphRAG có dẫn nguồn Knowledge Triples.
 */
export function runLocalTwoHopPathReasoning(
  startId: string,
  endId: string,
  nodes: KnowledgeNode[],
  edges: KnowledgeEdge[]
): GraphRagReasoningResult {
  const t0 = performance.now();
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const startNode = byId.get(startId);
  const endNode = byId.get(endId);

  if (!startNode || !endNode) {
    return {
      mode: 'local',
      engineLabel: 'Mạng lưới Liên kết Tri thức',
      latencyMs: 0.2,
      title: 'Chưa chọn đủ 2 thực thể',
      answer: 'Vui lòng chọn Điểm bắt đầu và Điểm đích để tìm cầu nối di sản.',
      triples: [],
      highlightedNodeIds: [],
      hop1NodeIds: [],
      hop2NodeIds: [],
      highlightedEdgeIds: [],
    };
  }

  if (startId === endId) {
    return runLocalNodeReasoning(startId, nodes, edges);
  }

  const adj = buildAdjacencyMap(nodes, edges);
  const collectedEdges: Array<{ edge: KnowledgeEdge; hop: 1 | 2 }> = [];
  const seenEdgeIds = new Set<string>();
  const hop1Set = new Set<string>();
  const hop2Set = new Set<string>();

  // 1) Kiểm tra 1-hop trực tiếp
  for (const item of adj.get(startId) ?? []) {
    if (item.neighborId === endId) {
      collectedEdges.push({ edge: item.edge, hop: 1 });
      seenEdgeIds.add(item.edge.id);
      hop1Set.add(endId);
    }
  }

  // 2) Kiểm tra mọi cầu nối đúng 2-hop: startId -> mid -> endId
  const startNeighbors = adj.get(startId) ?? [];
  const endNeighborByMid = new Map<string, KnowledgeEdge[]>();
  for (const item of adj.get(endId) ?? []) {
    const arr = endNeighborByMid.get(item.neighborId) ?? [];
    arr.push(item.edge);
    endNeighborByMid.set(item.neighborId, arr);
  }

  const bridgeNames: string[] = [];
  for (const item of startNeighbors) {
    if (item.neighborId === endId) continue;
    const secondEdges = endNeighborByMid.get(item.neighborId);
    if (secondEdges && secondEdges.length > 0) {
      const midNode = byId.get(item.neighborId);
      if (midNode && !bridgeNames.includes(midNode.label)) {
        bridgeNames.push(midNode.label);
      }
      if (!seenEdgeIds.has(item.edge.id)) {
        seenEdgeIds.add(item.edge.id);
        collectedEdges.push({ edge: item.edge, hop: 1 });
      }
      hop1Set.add(item.neighborId);

      for (const e2 of secondEdges) {
        if (!seenEdgeIds.has(e2.id)) {
          seenEdgeIds.add(e2.id);
          collectedEdges.push({ edge: e2, hop: 2 });
        }
      }
      hop2Set.add(endId);
    }
  }

  // 3) Nếu cách nhau > 2 hop, tìm đường ngắn nhất bằng BFS (tối đa 4 bước) để vẫn minh họa liên thông
  let extraHopAnswer = '';
  let extraHopAnswerEn = '';
  if (collectedEdges.length === 0) {
    const queue: Array<{ nid: string; pathEdges: KnowledgeEdge[]; pathNodes: string[] }> = [
      { nid: startId, pathEdges: [], pathNodes: [startId] },
    ];
    const visited = new Set<string>([startId]);
    let foundPath: { pathEdges: KnowledgeEdge[]; pathNodes: string[] } | null = null;

    while (queue.length > 0) {
      const curr = queue.shift()!;
      if (curr.pathEdges.length >= 4) continue;
      for (const next of adj.get(curr.nid) ?? []) {
        if (visited.has(next.neighborId)) continue;
        const nextEdges = [...curr.pathEdges, next.edge];
        const nextNodes = [...curr.pathNodes, next.neighborId];
        if (next.neighborId === endId) {
          foundPath = { pathEdges: nextEdges, pathNodes: nextNodes };
          break;
        }
        visited.add(next.neighborId);
        queue.push({ nid: next.neighborId, pathEdges: nextEdges, pathNodes: nextNodes });
      }
      if (foundPath) break;
    }

    if (foundPath) {
      foundPath.pathEdges.forEach((e, idx) => {
        const hop: 1 | 2 = idx === 0 ? 1 : 2;
        collectedEdges.push({ edge: e, hop });
        seenEdgeIds.add(e.id);
      });
      foundPath.pathNodes.slice(1).forEach((nid, idx) => {
        if (idx === 0) hop1Set.add(nid);
        else hop2Set.add(nid);
      });
      const chainLabels = foundPath.pathNodes.map((id) => byId.get(id)?.label ?? id).join(' → ');
      extraHopAnswer = `Hai thực thể cách nhau ${foundPath.pathEdges.length} bước bắc cầu trong Đồ thị Tri thức theo chuỗi: ${chainLabels}.`;
      const chainLabelsEn = foundPath.pathNodes.map((id) => translate(byId.get(id)?.label ?? id)).join(' → ');
      extraHopAnswerEn = `The two entities are ${foundPath.pathEdges.length} steps apart in the knowledge graph: ${chainLabelsEn}.`;
    }
  }

  const triples: KnowledgeTriple[] = collectedEdges.map(({ edge, hop }) => ({
    id: edge.id,
    source: byId.get(edge.source)?.label ?? edge.source,
    target: byId.get(edge.target)?.label ?? edge.target,
    sourceId: edge.source,
    targetId: edge.target,
    relation: edge.relation,
    fact: edge.fact,
    hop,
  }));

  const highlightedNodes = Array.from(new Set([startId, endId, ...hop1Set, ...hop2Set]));

  const startEn = translate(startNode.label);
  const endEn = translate(endNode.label);
  const factsEn = triples.map((t) => translate(t.fact));

  let answer: string;
  let answerEn: string;
  if (triples.length === 0) {
    answerEn = `No short connection (4 steps or fewer) was found between **${startEn}** and **${endEn}** in the current graph.`;
    answer = `Không tìm thấy đường liên kết ngắn (≤ 4 bước) giữa **${startNode.label}** và **${endNode.label}** trong nhánh đồ thị hiện tại.`;
  } else if (extraHopAnswer) {
    answerEn = `${extraHopAnswerEn} In detail: ${factsEn.join(' ')}`;
    answer = `${extraHopAnswer} Cụ thể: ${triples.map((t) => t.fact).join(' ')}`;
  } else if (bridgeNames.length > 0) {
    answerEn = `In the knowledge graph, **${startEn}** and **${endEn}** are connected through **${bridgeNames.map((name) => translate(name)).join(', ')}**. ${factsEn.slice(0, 4).join(' ')}`;
    answer = `Trên Đồ thị Tri thức, **${startNode.label}** và **${endNode.label}** được kết nối bắc cầu qua thực thể trung gian **${bridgeNames.join(', ')}**. ${triples.slice(0, 4).map((t) => t.fact).join(' ')}`;
  } else {
    answerEn = `**${startEn}** is directly linked to **${endEn}**: ${factsEn.join(' ')}`;
    answer = `**${startNode.label}** có liên kết trực tiếp tới **${endNode.label}**: ${triples.map((t) => t.fact).join(' ')}`;
  }

  return {
    mode: 'local',
    engineLabel: 'Cầu nối Di sản 2 bước',
    latencyMs: Number(Math.max(0.4, performance.now() - t0).toFixed(2)),
    title: `${startNode.label} ↔ ${endNode.label}`,
    answer,
    answerEn,
    triples,
    highlightedNodeIds: highlightedNodes,
    hop1NodeIds: Array.from(hop1Set),
    hop2NodeIds: Array.from(hop2Set),
    highlightedEdgeIds: Array.from(seenEdgeIds),
  };
}

/**
 * Tìm liên kết mở rộng khi bấm chọn 1 nút bất kỳ trên đồ thị.
 */
export function runLocalNodeReasoning(
  nodeId: string,
  nodes: KnowledgeNode[],
  edges: KnowledgeEdge[]
): GraphRagReasoningResult {
  const t0 = performance.now();
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const center = byId.get(nodeId);
  if (!center) {
    return {
      mode: 'local',
      engineLabel: 'Mạng lưới Liên kết Tri thức',
      latencyMs: 0.2,
      title: 'Đồ thị Tri thức',
      answer: 'Chọn một nút trên đồ thị để xem các mối liên kết di sản trực tiếp và mở rộng.',
      triples: [],
      highlightedNodeIds: [],
      hop1NodeIds: [],
      hop2NodeIds: [],
      highlightedEdgeIds: [],
    };
  }

  const { hop1NodeIds, hop2NodeIds, hop1EdgeIds, hop2EdgeIds } = computeTwoHopNeighborhood(
    nodeId,
    edges
  );

  const triples: KnowledgeTriple[] = [];
  for (const e of edges) {
    if (hop1EdgeIds.has(e.id)) {
      triples.push({
        id: e.id,
        source: byId.get(e.source)?.label ?? e.source,
        target: byId.get(e.target)?.label ?? e.target,
        sourceId: e.source,
        targetId: e.target,
        relation: e.relation,
        fact: e.fact,
        hop: 1,
      });
    }
  }
  for (const e of edges) {
    if (hop2EdgeIds.has(e.id) && triples.length < 12) {
      triples.push({
        id: e.id,
        source: byId.get(e.source)?.label ?? e.source,
        target: byId.get(e.target)?.label ?? e.target,
        sourceId: e.source,
        targetId: e.target,
        relation: e.relation,
        fact: e.fact,
        hop: 2,
      });
    }
  }

  const hop1Labels = Array.from(hop1NodeIds)
    .flatMap((id) => byId.get(id)?.label ?? [])
    .slice(0, 4);
  const hop2Labels = Array.from(hop2NodeIds)
    .flatMap((id) => byId.get(id)?.label ?? [])
    .slice(0, 4);

  const parts = [`**${center.label}**: ${center.summary}`];
  const partsEn = [`**${translate(center.label)}**: ${translate(center.summary)}`];
  if (hop1Labels.length > 0) {
    partsEn.push(`Directly linked to: **${hop1Labels.map(translate).join(', ')}**.`);
    parts.push(`Liên kết trực tiếp với: **${hop1Labels.join(', ')}**.`);
  }
  if (hop2Labels.length > 0) {
    partsEn.push(`Extended links to: **${hop2Labels.map(translate).join(', ')}**.`);
    parts.push(`Liên kết mở rộng tới: **${hop2Labels.join(', ')}**.`);
  }

  return {
    mode: 'local',
    engineLabel: 'Mạng lưới Liên kết Tri thức',
    latencyMs: Number(Math.max(0.3, performance.now() - t0).toFixed(2)),
    title: center.label,
    answer: parts.join(' '),
    answerEn: partsEn.join(' '),
    triples,
    highlightedNodeIds: [nodeId, ...hop1NodeIds, ...hop2NodeIds],
    hop1NodeIds: Array.from(hop1NodeIds),
    hop2NodeIds: Array.from(hop2NodeIds),
    highlightedEdgeIds: [...hop1EdgeIds, ...hop2EdgeIds],
  };
}

/**
 * Thử gọi API GET /api/graph từ FastAPI backend (timeout ngắn 1.8s).
 * Nếu backend đang tắt hoặc chạy Cloudflare tĩnh, trả null để dùng dữ liệu cục bộ.
 */
export async function tryFetchBackendGraph(): Promise<{
  nodes: KGNode[];
  edges: KGEdge[];
} | null> {
  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), 1800);
  try {
    const resp = await fetch(`${API_BASE_URL}/api/graph`, { signal: ctrl.signal });
    if (!resp.ok) return null;
    const ct = (resp.headers.get('content-type') || '').toLowerCase();
    if (!ct.includes('application/json')) return null;
    const data = (await resp.json()) as { nodes?: KGNode[]; edges?: KGEdge[] };
    if (!Array.isArray(data.nodes) || !Array.isArray(data.edges)) return null;
    return { nodes: data.nodes, edges: data.edges };
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

export interface ApiGraphRagRaw {
  question: string;
  answer: string;
  answer_en?: string;
  engine_mode?: string;
  latency_ms?: number;
  seed_node_ids?: string[];
  matched_node_ids?: string[];
  traversed_edge_ids?: string[];
  triples?: Array<{
    id: string;
    source: string;
    relation: string;
    target: string;
    fact: string;
    hop?: 1 | 2;
  }>;
}

export async function tryQueryBackendGraphRag(
  question: string,
  artifactId: string | null,
  language: 'VI' | 'EN'
): Promise<ApiGraphRagRaw | null> {
  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), 2500);
  try {
    const resp = await fetch(`${API_BASE_URL}/api/graphrag/query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, artifact_id: artifactId, language }),
      signal: ctrl.signal,
    });
    if (!resp.ok) return null;
    const ct = (resp.headers.get('content-type') || '').toLowerCase();
    if (!ct.includes('application/json')) return null;
    return (await resp.json()) as ApiGraphRagRaw;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}
