export interface ExhibitionSpace {
  id: string;
  code: string;
  name: string;
  subtitle: string;
  areaLabel: string;
  summary: string;
  image: string;
  imageAlt: string;
  highlights: string[];
  zonesTitle: string;
  zones: string[];
}

export interface MuseumArtifact {
  id: string;
  catalogCode: string;
  name: string;
  ethnicGroup: string;
  languageFamily: string;
  category: 'Di sản & Tri thức' | 'Nhạc cụ & Tín ngưỡng' | 'Trang phục & Đan lát' | 'Nghệ thuật dân gian';
  location: string;
  material: string;
  eraOrYear: string;
  shortNote: string;
  description: string;
  culturalMeaning: string;
  image: string;
}

export interface LanguageFamily {
  id: string;
  name: string;
  groups: string;
  representativePeoples: string;
  distribution: string;
  culturalTrait: string;
}

export interface TicketTier {
  label: string;
  price: string;
  note: string;
}

export interface SampleVisionScan {
  id: string;
  artifactId: string;
  label: string;
  confidence: string;
  bboxLabel: string;
  image: string;
  galleryNote: string;
}

export interface ChatbotQuickPrompt {
  id: string;
  label: string;
  prompt: string;
  language: 'VI' | 'EN' | 'FR';
}

export interface VisitorChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  language: 'VI' | 'EN' | 'FR';
  inputMode?: 'text' | 'voice' | 'multimodal';
  attachedArtifactName?: string;
  attachedImageUrl?: string;
  graphTriples?: string[];
  engineMode?: string;
  latencyMs?: number;
  isOos?: boolean;
  suggestions?: string[];
  timestamp: string;
}

export interface BookingTierOption {
  id: string;
  label: string;
  unitPrice: number;
  priceLabel: string;
  note: string;
}

export const VME_INFO = {
  brand: 'Bảo tàng Dân tộc học Việt Nam',
  shortCode: 'VME · Cổng Du khách',
  tagline: 'Không gian Di sản 54 Dân tộc & Kiến trúc Dân gian',
  address: 'Đường Nguyễn Văn Huyên, Nghĩa Đô, Hà Nội',
  hours: '08:30 – 17:30 hằng ngày',
  closedNote: 'Đóng cửa các ngày Thứ Hai và Tết Nguyên đán',
  phone: '+84-24-3756-2193',
  email: 'information@vme.org.vn',
  stats: [
    { value: '54', label: 'Dân tộc Việt Nam' },
    { value: '5', label: 'Ngữ hệ & 8 nhóm ngôn ngữ' },
    { value: '15.000+', label: 'Hiện vật lưu giữ & trưng bày' },
    { value: '10', label: 'Công trình Vườn Kiến trúc' },
  ],
};

export const EXHIBITION_SPACES: ExhibitionSpace[] = [
  {
    id: 'trong-dong',
    code: 'KHU A · 2 TẦNG',
    name: 'Tòa Trống Đồng',
    subtitle: 'Các dân tộc Việt Nam — Đại gia đình 54 dân tộc',
    areaLabel: 'Tầng 1 & Tầng 2 • 12 không gian nối tiếp',
    summary:
      'Giới thiệu toàn cảnh đời sống vật chất, tinh thần, phong tục, trang phục và nghệ thuật của 54 dân tộc Việt Nam (người Kinh/Việt và 53 dân tộc thiểu số) phân chia theo 5 ngữ hệ và 8 nhóm ngôn ngữ, trình bày bằng 3 ngôn ngữ Việt – Anh – Pháp.',
    image: '/images/gallery-trong-dong.jpg',
    imageAlt: 'Không gian trưng bày hiện vật và dệt thổ cẩm truyền thống tại Tòa Trống Đồng',
    highlights: [
      '8 nhóm ngôn ngữ: Việt – Mường, Tày – Thái, Kađai, Hmông – Dao, Hán, Tạng – Miến, Môn – Khơ-me, Nam Đảo',
      '42.000 phim/ảnh màu, 2.190 phim dương bản, 273 băng ghi âm âm nhạc & phỏng vấn điền dã',
      'Khu trưng bày Sách lá buông của người Khơ-me tại Tầng 2',
    ],
    zonesTitle: '12 không gian trưng bày nối tiếp',
    zones: [
      '01. Giới thiệu chung',
      '02. Người Việt (Kinh)',
      '03. Mường, Thổ, Chứt',
      '04. Nhóm Tày – Thái',
      '05. Nhóm Kađai',
      '06. Nhóm Hmông – Dao',
      '07. Nhóm Tạng – Miến',
      '08. Môn – Khơ-me miền Bắc',
      '09. Môn – Khơ-me Trường Sơn – Tây Nguyên',
      '10. Nhóm Nam Đảo',
      '11. Chăm, Hoa, Khơ-me',
      '12. Giao lưu văn hóa',
    ],
  },
  {
    id: 'canh-dieu',
    code: 'KHU B · 2 TẦNG',
    name: 'Tòa Cánh Diều',
    subtitle: 'Các dân tộc Đông Nam Á & Thế giới',
    areaLabel: 'Hơn 300 m² tầng 2 • 4 chuyên đề quốc tế',
    summary:
      'Mở rộng đối thoại văn hóa từ không gian Đông Nam Á sang châu Á và 4 châu lục, giới thiệu các bộ sưu tập quý do học giả quốc tế và Việt Nam hiến tặng, giúp du khách đặt văn hóa 54 dân tộc Việt Nam trong dòng chảy nhân loại.',
    image: '/images/artifacts-editorial.jpg',
    imageAlt: 'Hiện vật di sản Đông Nam Á và sưu tập trưng bày chuyên đề tại Tòa Cánh Diều',
    highlights: [
      'Văn hóa Đông Nam Á: 11 quốc gia theo 5 dòng ngôn ngữ khu vực',
      'Một thoáng châu Á: 560 hiện vật do GS. Kaneko Kazushige (Nhật Bản) hiến tặng năm 2005',
      'Vòng quanh thế giới: gần 200 tác phẩm tuyển chọn từ bộ sưu tập GS. Lê Thành Khôi',
    ],
    zonesTitle: '4 không gian & chuyên đề chính',
    zones: [
      'Văn hóa Đông Nam Á (11 quốc gia & vùng lân cận)',
      'Tranh kính Indonesia (Nghệ thuật vẽ ngược Java & Bali)',
      'Một thoáng châu Á (Gốm Nhật Bản, sơn mài & rối dây Myanmar, diều Trung Quốc)',
      'Vòng quanh thế giới (Châu Á, Châu Đại Dương, Châu Mỹ, Châu Phi)',
    ],
  },
  {
    id: 'vuon-kien-truc',
    code: 'KHU C · NGOÀI TRỜI',
    name: 'Vườn Kiến trúc Dân gian',
    subtitle: '10 công trình truyền thống nguyên bản giữa không gian xanh',
    areaLabel: 'Khuôn viên ngoài trời • Biểu diễn rối nước cuối tuần',
    summary:
      'Tái hiện sống động các loại hình nhà ở, nhà sinh hoạt cộng đồng và nhà mồ đặc trưng từ miền núi phía Bắc, đồng bằng Bắc Bộ, miền Trung đến Trường Sơn – Tây Nguyên, cùng thủy đình biểu diễn rối nước dân gian.',
    image: '/images/garden-nha-rong.jpg',
    imageAlt: 'Nhà rông của người Ba-na tại Vườn Kiến trúc ngoài trời Bảo tàng Dân tộc học Việt Nam',
    highlights: [
      'Gồm cả ghe Ngo của người Khơ-me và cối giã gạo bằng sức nước của người Dao',
      'Biểu diễn múa rối nước dân gian vào Thứ Bảy & Chủ nhật trước Nhà Việt',
      'Kiến trúc dựng nguyên bản theo kỹ thuật cổ truyền bằng gỗ, tre, nứa, đất trình tường',
    ],
    zonesTitle: '10 công trình kiến trúc dân gian',
    zones: [
      '01. Nhà rông của người Ba-na',
      '02. Nhà sàn dài của người Ê-đê',
      '03. Nhà sàn của người Tày',
      '04. Nhà nửa sàn nửa đất của người Dao',
      '05. Nhà trệt lợp ván pơmu của người Hmông',
      '06. Nhà ngói của người Việt',
      '07. Nhà sàn thấp của người Chăm',
      '08. Nhà trình tường của người Hà Nhì',
      '09. Nhà mồ tập thể của người Gia-rai',
      '10. Nhà mồ cá nhân của người Cơ-tu',
    ],
  },
];

export const ARTIFACTS_COLLECTION: MuseumArtifact[] = [
  {
    id: 'sach-la-buong',
    catalogCode: 'VME-ARM-01',
    name: 'Sách lá buông của người Khơ-me',
    ethnicGroup: 'Khơ-me',
    languageFamily: 'Nam Á (Môn – Khơ-me)',
    category: 'Di sản & Tri thức',
    location: 'Tầng 2 · Tòa Trống Đồng',
    material: 'Lá cây buông phơi khô, mực dầu chống mối mọt, dây buộc',
    eraOrYear: 'Di sản văn hóa phi vật thể quốc gia (2017)',
    shortNote: 'Kinh điển, lịch sử và tri thức dân gian khắc tay trên từng phiến lá dài 60 cm.',
    description:
      'Chế tác từ lá cây buông cắt thành từng tấm dài khoảng 60 cm, rộng 5 cm; nghệ nhân dùng bút đầu kim khắc 5 dòng chữ Khơ-me cổ mỗi mặt, quét hỗn hợp mực than và dầu thực vật để làm nổi chữ và bảo quản bền vững qua nhiều thế hệ.',
    culturalMeaning:
      'Lưu giữ kinh Phật, truyện cổ, y học cổ truyền và đạo lý ứng xử của cộng đồng Khơ-me Đồng bằng sông Cửu Long.',
    image: '/images/artifacts-editorial.jpg',
  },
  {
    id: 'lich-doi-muong',
    catalogCode: 'VME-ARM-02',
    name: 'Lịch Đoi của người Mường',
    ethnicGroup: 'Mường',
    languageFamily: 'Nam Á (Việt – Mường)',
    category: 'Di sản & Tri thức',
    location: 'Tầng 1 · Không gian Mường, Thổ, Chứt',
    material: '12 thẻ tre vót thủ công, khắc vạch ký hiệu',
    eraOrYear: 'Tri thức thiên văn dân gian cổ truyền',
    shortNote: 'Hệ thống 12 thẻ tre tính lịch canh tác và ngày lành theo sao Tua Rua (sao Đoi).',
    description:
      'Bộ lịch gồm 12 thanh tre tương ứng với 12 tháng trong năm, trên mỗi thẻ khắc chi tiết ký hiệu tuần trăng, ngày tốt – xấu và biến đổi thời tiết dựa theo quy luật mọc – lặn của chòm sao Tua Rua (người Mường gọi là sao Đoi/Roi).',
    culturalMeaning:
      'Phản ánh trình độ quan sát thiên văn tinh tế của cư dân nông nghiệp Mường để định mùa gieo cấy, cưới hỏi và dựng nhà.',
    image: '/images/artifacts-editorial.jpg',
  },
  {
    id: 'trong-paranung',
    catalogCode: 'VME-MUS-03',
    name: 'Trống Paranưng của người Chăm',
    ethnicGroup: 'Chăm',
    languageFamily: 'Nam Đảo',
    category: 'Nhạc cụ & Tín ngưỡng',
    location: 'Tầng 2 · Không gian Chăm, Hoa, Khơ-me',
    material: 'Gỗ lim / gỗ cóc liền khối, da hoẵng / dê / trâu tơ, đai mây song',
    eraOrYear: 'Nhạc cụ nghi lễ truyền thống Ninh Thuận – Bình Thuận',
    shortNote: 'Nhạc cụ họ màng rung một mặt giữ nhịp chủ đạo trong lễ hội Katê và Rija Nưgar.',
    description:
      'Tang trống thấp cao khoảng 15 cm được đục rỗng từ một khúc gỗ quý liền khối; mặt trống bịt bằng da hoẵng hoặc da dê căng chặt nhờ hai đai mây song, dây chằng và hệ thống nêm gỗ giúp nghệ nhân điều chỉnh cao độ ngay khi diễn tấu.',
    culturalMeaning:
      'Kết hợp cùng kèn Saranai và trống Ginăng tạo thành bộ tam nhạc linh thiêng dẫn dắt múa dân gian và nghi lễ cộng đồng Chăm.',
    image: '/images/gallery-trong-dong.jpg',
  },
  {
    id: 'tranh-dong-ho',
    catalogCode: 'VME-FOLK-04',
    name: 'Tranh Đông Hồ “Em bé ôm cá chép”',
    ethnicGroup: 'Việt (Kinh)',
    languageFamily: 'Nam Á (Việt – Mường)',
    category: 'Nghệ thuật dân gian',
    location: 'Tầng 1 · Không gian Người Việt',
    material: 'Giấy dó quét điệp, màu tự nhiên (gạch non, hoa hòe, lá chàm, than rơm)',
    eraOrYear: 'Dòng tranh khắc gỗ dân gian Bắc Ninh',
    shortNote: 'Biểu tượng cát tường ngày Tết gắn với tích “Cá chép vượt vũ môn”.',
    description:
      'In từ bộ ván khắc gỗ thủ công trên giấy dó phủ lớp vỏ sò điệp óng ánh, sử dụng hoàn toàn sắc tố thiên nhiên tạo nét mộc mạc, ấm áp nhưng bền màu hàng trăm năm.',
    culturalMeaning:
      'Gửi gắm ước vọng con cháu thông minh, đỗ đạt, gia đình sung túc và bình an trong năm mới.',
    image: '/images/gallery-trong-dong.jpg',
  },
  {
    id: 'gui-so-tieng-ede',
    catalogCode: 'VME-CFT-05',
    name: 'Gùi có nắp (Sơ-tiêng) của người Ê-đê',
    ethnicGroup: 'Ê-đê',
    languageFamily: 'Nam Đảo',
    category: 'Trang phục & Đan lát',
    location: 'Tầng 2 · Không gian Nam Đảo',
    material: 'Nan lồ ô đan 2 lớp nhuộm đỏ/nâu đen, đế gỗ trụ vuông, dây mây',
    eraOrYear: 'Thủ công mỹ nghệ Tây Nguyên',
    shortNote: 'Đồ đan lát tinh xảo dùng cất giữ y phục, vải thổ cẩm và trang sức quý.',
    description:
      'Thân và nắp gùi đan hai lớp kín kẽ bằng nan lồ ô mảnh, phối hoa văn hình học đỏ – nâu đen mô phỏng họa tiết trên váy áo phụ nữ Ê-đê, đặt trên chân đế gỗ uốn trụ vuông cao khoảng 20 cm buộc dây mây chắc chắn.',
    culturalMeaning:
      'Thể hiện sự khéo léo của người đàn ông Tây Nguyên trong nghề đan lát phục vụ sinh hoạt và gia sản của gia đình mẫu hệ.',
    image: '/images/artifacts-editorial.jpg',
  },
  {
    id: 'ao-dai-dao-do',
    catalogCode: 'VME-CFT-06',
    name: 'Áo dài thêu tay của người Dao Đỏ',
    ethnicGroup: 'Dao Đỏ',
    languageFamily: 'Hmông – Dao',
    category: 'Trang phục & Đan lát',
    location: 'Tầng 1 · Không gian Hmông – Dao',
    material: 'Vải chàm dệt tay, chỉ thêu sặc sỡ, tua len đỏ, khuy bạc',
    eraOrYear: 'Trang phục truyền thống miền núi phía Bắc',
    shortNote: 'Nổi bật với sắc đỏ rực rỡ ở cổ áo, nẹp ngực và hoa văn mặt sau thêu đếm sợi.',
    description:
      'Phụ nữ Dao Đỏ thêu trực tiếp từ mặt trái vải không cần vẽ mẫu trước, đếm từng sợi canh vải để tạo nên các mô-típ cây thông, dấu chân hổ, chữ vạn và hoa văn hình học cân xứng tuyệt đối.',
    culturalMeaning:
      'Là thước đo tài năng, sự kiên nhẫn của người phụ nữ và dấu ấn nhận diện tộc người trong các dịp lễ cưới, cấp sắc.',
    image: '/images/gallery-trong-dong.jpg',
  },
  {
    id: 'bu-nhin-bana',
    catalogCode: 'VME-FOLK-07',
    name: 'Bù nhìn hình vượn của người Ba-na',
    ethnicGroup: 'Ba-na',
    languageFamily: 'Nam Á (Môn – Khơ-me)',
    category: 'Nhạc cụ & Tín ngưỡng',
    location: 'Tầng 2 · Môn – Khơ-me Trường Sơn – Tây Nguyên',
    material: 'Gỗ đẽo thủ công, nan tre, sợi mây',
    eraOrYear: 'Nông cụ & tập quán giữ rẫy Tây Nguyên',
    shortNote: 'Tạo hình sinh động kết hợp chuyển động cơ học giữ lúa nương khỏi chim thú.',
    description:
      'Được chế tác từ gỗ và tre đặt trên nương rẫy, kết nối dây kéo với hệ thống ống tre gõ vang trong gió để vừa tạo hình ảnh răn đe vừa phát âm thanh bảo vệ mùa màng.',
    culturalMeaning:
      'Minh chứng cho sự hòa hợp giữa nghệ thuật điêu khắc dân gian và tri thức canh tác nương rẫy của cư dân Trường Sơn – Tây Nguyên.',
    image: '/images/garden-nha-rong.jpg',
  },
  {
    id: 'vay-hmong-hoa',
    catalogCode: 'VME-CFT-08',
    name: 'Váy xếp ly sáp ong của phụ nữ Hmông Hoa',
    ethnicGroup: 'Hmông Hoa',
    languageFamily: 'Hmông – Dao',
    category: 'Trang phục & Đan lát',
    location: 'Tầng 1 · Không gian Hmông – Dao',
    material: 'Vải lanh dệt tay, sáp ong vẽ hoa văn, nhuộm chàm, vải ghép màu',
    eraOrYear: 'Nghệ thuật dệt lanh & vẽ sáp ong Tây Bắc',
    shortNote: 'Kỹ thuật vẽ sáp ong nóng trước khi nhuộm chàm tạo hàng trăm nếp gấp xòe tròn.',
    description:
      'Tấm vải lanh trắng được dùng bút đồng chấm sáp ong nóng vẽ họa tiết xoắn ốc, chữ thập, rồi nhuộm chàm nhiều lần; khi nấu tan sáp ong, hoa văn hiện ra sắc nét trên nền chàm thẫm trước khi ghép vải màu và thêu chỉ.',
    culturalMeaning:
      'Biểu tượng bản sắc thẩm mỹ độc đáo của phụ nữ Hmông Hoa, gắn liền với vòng đời từ thiếu nữ đến khi về với tổ tiên.',
    image: '/images/gallery-trong-dong.jpg',
  },
];

export const LANGUAGE_FAMILIES: LanguageFamily[] = [
  {
    id: 'nam-a',
    name: 'Ngữ hệ Nam Á',
    groups: 'Nhóm Việt – Mường & Môn – Khơ-me',
    representativePeoples: 'Việt (Kinh), Mường, Khơ-me, Ba-na, Cơ-tu, Bru – Vân Kiều, Gié-Triêng, Brâu…',
    distribution: 'Từ đồng bằng Bắc Bộ, Trường Sơn – Tây Nguyên đến Đồng bằng sông Cửu Long',
    culturalTrait: 'Nền văn minh lúa nước lâu đời, nhà rông – nhà ngói cổ truyền, trống đồng và văn hóa cồng chiêng.',
  },
  {
    id: 'thai-kadai',
    name: 'Ngữ hệ Thái – Kađai',
    groups: 'Nhóm Tày – Thái & Nhóm Kađai',
    representativePeoples: 'Tày, Thái, Nùng, Sán Chay, Giáy, Lào, Lự, Bố Y, La Chí, La Ha, Cờ Lao, Pu Péo',
    distribution: 'Thung lũng và vùng trung du miền núi Bắc Bộ, Bắc Trung Bộ',
    culturalTrait: 'Kỹ thuật mương – phai dẫn thủy nhập điền, nhà sàn thoáng mát, hát Then, xòe Thái và chữ viết cổ.',
  },
  {
    id: 'hmong-dao',
    name: 'Ngữ hệ Hmông – Dao',
    groups: 'Nhóm Hmông – Dao',
    representativePeoples: 'Hmông, Dao, Pà Thẻn',
    distribution: 'Vùng núi cao Tây Bắc và Đông Bắc Việt Nam',
    culturalTrait: 'Kỹ nghệ rèn đúc, trồng lanh vẽ sáp ong, thêu đếm sợi, nhà trình tường – nửa sàn nửa đất và nghi lễ Cấp sắc.',
  },
  {
    id: 'han-tang',
    name: 'Ngữ hệ Hán – Tạng',
    groups: 'Nhóm Hán & Nhóm Tạng – Miến',
    representativePeoples: 'Hoa, Ngái, Sán Dìu, Hà Nhì, La Hủ, Phù Lá, Lô Lô, Si La, Cống',
    distribution: 'Vùng biên giới phía Bắc và các đô thị giao thương lâu đời',
    culturalTrait: 'Nhà trình tường đất nện chống rét, ruộng bậc thang kỳ vĩ, trống đồng Lô Lô và nghệ thuật trang phục ghép vải.',
  },
  {
    id: 'nam-dao',
    name: 'Ngữ hệ Nam Đảo',
    groups: 'Nhóm Nam Đảo',
    representativePeoples: 'Chăm, Ê-đê, Gia-rai, Ra-glai, Chu-ru',
    distribution: 'Duyên hải Nam Trung Bộ và cao nguyên Tây Nguyên',
    culturalTrait: 'Chế độ mẫu hệ, nhà sàn dài Ê-đê, sử thi Đam San, tháp Chăm, trống Paranưng và lễ hội Katê – bỏ mả.',
  },
];

export const OFFICIAL_TICKET_TIERS: TicketTier[] = [
  { label: 'Người lớn (Giá niêm yết)', price: '40.000 ₫ / lượt', note: 'Áp dụng toàn bộ khu trưng bày trong nhà & ngoài trời' },
  { label: 'Sinh viên', price: '20.000 ₫ / lượt', note: 'Xuất trình thẻ sinh viên hợp lệ' },
  { label: 'Học sinh', price: '10.000 ₫ / lượt', note: 'Áp dụng cho học sinh phổ thông' },
  { label: 'Đối tượng giảm 50%', price: '20.000 ₫ / lượt', note: 'Người cao tuổi, khuyết tật nặng, người dân tộc thiểu số' },
  { label: 'Miễn vé vào cửa', price: '0 ₫', note: 'Trẻ em < 6 tuổi, thẻ ICOM, Bạn của Bảo tàng, nhà báo, nhà tài trợ' },
];

export const CONSERVATION_RULES = [
  'Không cầm, sờ, ngồi lên hoặc di chuyển hiện vật trưng bày.',
  'Không sử dụng đèn flash khi chụp ảnh trong các phòng trưng bày.',
  'Giữ trật tự, không gây ồn ào, không mang đồ ăn thức uống vào khu vực hiện vật.',
  'Đoàn tham quan có hướng dẫn viên tối đa 30 người / thuyết minh viên.',
  'Không trèo cây, bẻ cành, ngắt hoa hoặc tác động lên kiến trúc tại Vườn Kiến trúc.',
];

export const SAMPLE_VISION_SCANS: SampleVisionScan[] = [
  {
    id: 'scan-la-buong',
    artifactId: 'sach-la-buong',
    label: 'Sách lá buông (Khơ-me)',
    confidence: '98.9%',
    bboxLabel: 'VME-ARM-01 · SÁCH LÁ BUÔNG',
    image: '/images/artifacts-editorial.jpg',
    galleryNote: 'Tòa Trống Đồng · Tầng 2 · Không gian Chăm, Hoa, Khơ-me',
  },
  {
    id: 'scan-paranung',
    artifactId: 'trong-paranung',
    label: 'Trống Paranưng (Chăm)',
    confidence: '98.6%',
    bboxLabel: 'VME-MUS-03 · TRỐNG PARANƯNG',
    image: '/images/gallery-trong-dong.jpg',
    galleryNote: 'Tòa Trống Đồng · Tầng 2 · Không gian Chăm, Hoa, Khơ-me',
  },
  {
    id: 'scan-nha-rong',
    artifactId: 'bu-nhin-bana',
    label: 'Điêu khắc dân gian (Ba-na)',
    confidence: '97.4%',
    bboxLabel: 'VME-FOLK-07 · BÙ NHÌN BA-NA',
    image: '/images/garden-nha-rong.jpg',
    galleryNote: 'Tầng 2 · Môn – Khơ-me Trường Sơn – Tây Nguyên',
  },
  {
    id: 'scan-gui-ede',
    artifactId: 'gui-so-tieng-ede',
    label: 'Gùi Sơ-tiêng (Ê-đê)',
    confidence: '98.2%',
    bboxLabel: 'VME-CFT-05 · GÙI SƠ-TIÊNG',
    image: '/images/artifacts-editorial.jpg',
    galleryNote: 'Tòa Trống Đồng · Tầng 2 · Không gian Nam Đảo',
  },
];

export const CHATBOT_QUICK_PROMPTS: ChatbotQuickPrompt[] = [
  {
    id: 'qp-anvang',
    label: 'Ấn vàng Hoàng đế chi bảo',
    prompt: 'Ấn vàng Hoàng đế chi bảo gắn với sự kiện lịch sử nào?',
    language: 'VI',
  },
  {
    id: 'qp-aodu',
    label: 'Áo dù Tướng Lê Hữu Đức',
    prompt: 'Chiếc áo dù ngụy trang của Trung tướng Lê Hữu Đức đã đồng hành cùng ông tại chiến trường nào?',
    language: 'VI',
  },
  {
    id: 'qp-paranung',
    label: 'Trống Paranưng & Ngữ hệ Nam Đảo',
    prompt: 'Trống Paranưng của người Chăm thuộc ngữ hệ nào và trưng bày ở đâu?',
    language: 'VI',
  },
  {
    id: 'qp-labuong',
    label: 'Cách làm Sách lá buông',
    prompt: 'Hãy thuyết minh về kỹ thuật khắc Sách lá buông của người Khơ-me.',
    language: 'VI',
  },
  {
    id: 'qp-ve',
    label: 'Giá vé & Giờ mở cửa VME',
    prompt: 'Bảo tàng Dân tộc học mở cửa mấy giờ và giá vé cho sinh viên là bao nhiêu?',
    language: 'VI',
  },
  {
    id: 'qp-en',
    label: 'Architecture Garden (EN)',
    prompt: 'Tell me about the Outdoor Architecture Garden and weekend water puppetry.',
    language: 'EN',
  },
];

export const VOICE_SAMPLE_PHRASES: Record<'VI' | 'EN' | 'FR', string[]> = {
  VI: [
    'Cho tôi nghe thuyết minh về Váy xếp ly sáp ong của phụ nữ Hmông Hoa.',
    'Lịch Đoi của người Mường dùng để tính ngày mùa như thế nào?',
    'Tòa Cánh Diều hiện có những chủ đề trưng bày nào?',
  ],
  EN: [
    'Which ethnic groups belong to the Austronesian language family in Vietnam?',
    'What are the ticket prices and opening hours of VME?',
  ],
  FR: [
    'Où se trouve le bâtiment Tambour de Bronze et quelles langues propose-t-il ?',
    'Parlez-moi de la maison longue des Ê-đê dans le jardin architectural.',
  ],
};

export const CHATBOT_INITIAL_MESSAGES: VisitorChatMessage[] = [
  {
    id: 'msg-welcome',
    role: 'assistant',
    language: 'VI',
    inputMode: 'multimodal',
    text: 'Xin chào quý khách! Tôi là Trợ lý Hướng dẫn Tham quan Bảo tàng Dân tộc học Việt Nam (phiên bản UI Demo đa phương tiện). Quý khách có thể gõ câu hỏi, nhấn nút Micro để nhập bằng giọng nói (Việt / Anh / Pháp), hoặc đính kèm ảnh hiện vật để tra cứu nhanh.',
    graphTriples: [
      'Bảo tàng Dân tộc học —[GIỚI_THIỆU]→ 54 Dân tộc',
      'Tòa Trống Đồng —[TỔ_CHỨC_THEO]→ 5 Ngữ hệ',
    ],
    timestamp: 'Sẵn sàng',
  },
];

export const OFFICIAL_BOOKING_TIERS: BookingTierOption[] = [
  {
    id: 'adult',
    label: 'Người lớn (Giá niêm yết)',
    unitPrice: 40000,
    priceLabel: '40.000 ₫',
    note: 'Toàn bộ khu trưng bày trong nhà & Vườn Kiến trúc',
  },
  {
    id: 'student',
    label: 'Sinh viên (Có thẻ hợp lệ)',
    unitPrice: 20000,
    priceLabel: '20.000 ₫',
    note: 'Xuất trình thẻ sinh viên khi soát vé tại cổng',
  },
  {
    id: 'pupil',
    label: 'Học sinh phổ thông',
    unitPrice: 10000,
    priceLabel: '10.000 ₫',
    note: 'Áp dụng cho học sinh các cấp',
  },
  {
    id: 'discount50',
    label: 'Đối tượng giảm 50%',
    unitPrice: 20000,
    priceLabel: '20.000 ₫',
    note: 'Người cao tuổi, khuyết tật nặng, người dân tộc thiểu số',
  },
  {
    id: 'free',
    label: 'Miễn vé vào cửa',
    unitPrice: 0,
    priceLabel: '0 ₫',
    note: 'Trẻ em < 6 tuổi, thẻ ICOM, Bạn của Bảo tàng, nhà báo',
  },
];
