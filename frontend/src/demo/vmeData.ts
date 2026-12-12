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
  galleryImages: string[];
  fullContent: string[];
  sourceUrl: string;
  imageCaption?: string;
  authorCredit?: string;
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

export interface ChatArtifactCard {
  id: string;
  catalog_code: string;
  name: string;
  ethnic_group: string;
  language_family: string;
  category: string;
  location: string;
  image: string;
  detail_route: string;
}

export interface ChatSimilarSuggestion {
  class_id: string;
  artifact_id: string | null;
  detail_route: string;
  collection_route: string;
  display_name: string;
  ethnic_group: string;
  category: string;
  image_url: string | null;
  confidence: number;
  confidence_pct: number;
  short_description: string;
  is_vme: boolean;
  is_top1: boolean;
  similarity_note: string;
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
  activeArtifactId?: string | null;
  visionTier?: 'high' | 'suggest_similar' | 'low' | null;
  similarSuggestions?: ChatSimilarSuggestion[];
  relatedArtifacts?: ChatArtifactCard[];
  followUpPrompts?: string[];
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
  shortCode: 'VIETNAM MUSEUM OF ETHNOLOGY',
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
    image: '/images/toatrongdong.jpg',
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
    image: '/images/canh-dieu/01-toa-nha-canh-dieu.jpg',
    imageAlt:
      'Tòa nhà "Cánh diều" Bảo tàng Đông Nam Á trong khuôn viên Bảo tàng Dân tộc học · Ảnh: PetroTimes (Nguyễn Hoan)',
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
    image: '/images/kientrucngoaitroi.jpg',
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
    "id": "sach-la-buong",
    "catalogCode": "VME-ARM-01",
    "name": "Sách lá buông của người Khơ-me",
    "ethnicGroup": "Khơ-me",
    "languageFamily": "Nam Á (Môn – Khơ-me)",
    "category": "Di sản & Tri thức",
    "location": "Tầng 2 · Tòa Trống Đồng · Khu trưng bày Khơ-me",
    "material": "Lá cây buông cắt phiến dài ~60 cm, mực dầu chống mối mọt, dây buộc",
    "eraOrYear": "Di sản văn hóa phi vật thể quốc gia (2017)",
    "shortNote": "Chế tác từ phiến lá buông dài ~60 cm, rộng 5 cm; khắc 5 dòng chữ Khơ-me cổ mỗi mặt bằng bút đầu kim và quét mực dầu.",
    "description": "Sách lá buông là loại tài liệu cổ của người Khơ-me, được lưu giữ chủ yếu tại các ngôi chùa. Sách được làm từ lá cây buông – một loại cây họ dừa, bởi lá có đặc tính dai, bền, màu trắng sáng dễ viết chữ, ít phai mờ và mục. Người ta chọn và xử lý lá cẩn thận trước khi cắt thành các tấm dài khoảng 60cm, rộng 5cm. Trên mỗi tấm có thể khắc 5 dòng chữ.",
    "culturalMeaning": "Lưu giữ kinh Phật, truyện cổ, y học dân gian và đạo lý ứng xử của cộng đồng Khơ-me Đồng bằng sông Cửu Long.",
    "image": "/images/vme-artifacts/sach-la-buong.jpg",
    "galleryImages": [
      "/images/vme-artifacts/sach-la-buong.jpg",
      "/images/vme-artifacts/sach-la-buong-2.jpg"
    ],
    "fullContent": [
      "Ở Việt Nam, người Khơ-me sống chủ yếu tại khu vực đồng bằng sông Cửu Long. Hầu hết người Khơ-me là tín đồ Phật giáo Nam Tông nên con trai khi lớn lên, trước khi lập gia đình, thường vào chùa tu tập, học chữ Khơ-me trong một thời gian nhất định.",
      "Sách lá buông là loại tài liệu cổ của người Khơ-me, được lưu giữ chủ yếu tại các ngôi chùa. Sách được làm từ lá cây buông – một loại cây họ dừa, bởi lá có đặc tính dai, bền, màu trắng sáng dễ viết chữ, ít phai mờ và mục. Người ta chọn và xử lý lá cẩn thận trước khi cắt thành các tấm dài khoảng 60cm, rộng 5cm. Trên mỗi tấm có thể khắc 5 dòng chữ.",
      "Kỹ thuật khắc chữ trên lá phức tạp và kỳ công. Người ta đặt lá lên giá đỡ, dùng bút có đầu như lưỡi kim để khắc chữ trên lá, sau đó dùng mực quét lên, đợi mực thấm vào các rãnh khắc thì dùng vải lau sạch những chỗ không có chữ để chữ hiện lên rõ nét. Cuối cùng, họ thoa một lớp dầu mỏng trên cả hai mặt lá để tạo độ sáng bóng và tránh sự xâm hại của côn trùng, sau đó kết thành tập bằng cách xỏ dây buộc qua lỗ nhỏ đã xuyên ở vị trí khoảng 1/3 chiều dài lá.",
      "Sách lá buông được coi là báu vật, chứa đựng nhiều tri thức có giá trị về lịch sử, văn hóa của người Khơ-me, đồng thời có giá trị lớn về mặt kỹ thuật, mỹ thuật và nghệ thuật. Sách lá buông ghi chép về kinh Phật, Phật thoại; giáo huấn ca; văn học dân gian; phong tục, hội hè… Vì lẽ đó, năm 2017, tri thức và kỹ thuật viết chữ trên lá buông của người Khơ-me (tỉnh An Giang) đã được Bộ Văn hóa, Thể thao và Du lịch công nhận là Di sản văn hóa phi vật thể quốc gia.",
      "Sách lá buông hiện được trưng bày tại tầng 2 tòa nhà Trống đồng."
    ],
    "sourceUrl": "https://vme.org.vn/vi/p/sach-la-buong-cua-nguoi-kho-me-40437.html",
    "authorCredit": "Người viết: Vũ Thị Thanh Tâm | Ảnh: BTDTHVN"
  },
  {
    "id": "lich-doi-muong",
    "catalogCode": "VME-ARM-02",
    "name": "Lịch Đoi của người Mường",
    "ethnicGroup": "Mường",
    "languageFamily": "Nam Á (Việt – Mường)",
    "category": "Di sản & Tri thức",
    "location": "Tầng 1 · Tòa Trống Đồng · Không gian Mường, Thổ, Chứt",
    "material": "12 thẻ tre vót thủ công, khắc vạch ký hiệu",
    "eraOrYear": "Tri thức thiên văn dân gian cổ truyền",
    "shortNote": "Bộ lịch gồm 12 thanh tre tương ứng 12 tháng, khắc ký hiệu tuần trăng, ngày tốt – xấu theo quy luật sao Tua Rua (sao Đoi).",
    "description": "Trước đây, người Mường sử dụng lịch riêng của họ dựa trên sự vận hành của sao Tua Rua (sao Đoi/Roi) và mặt trăng. Họ khắc lịch lên 12 thẻ tre tương ứng với 12 tháng trong năm nên lịch này còn được gọi là lịch tre (hay lịch Đoi/Roi). Mỗi thẻ tre khắc ký hiệu tháng ở đầu thẻ; ngày và các hiện tượng tự nhiên (mưa, gió, cá, thú…) ở sườn thẻ. Mỗi tháng được chia thành 3 tuần: thượng tuần (tuần kâl), trung tuần (tuần lôồng) và hạ tuần (tuần cối). Người Mường sử dụng lịch tre để tính ngày tốt, xấu cho các hoạt động sản xuất (trồng trọt, đánh bắt cá, săn thú…), sinh hoạt thường ngày (mua trâu, làm nhà…), nghi lễ đời người (cưới xin, tang ma…), lễ hội của cộng đồng.",
    "culturalMeaning": "Minh chứng cho trình độ quan sát thiên văn tinh tế để định mùa gieo cấy, cưới hỏi và dựng nhà của người Mường.",
    "image": "/images/vme-artifacts/lich-doi-muong.jpg",
    "galleryImages": [
      "/images/vme-artifacts/lich-doi-muong.jpg"
    ],
    "fullContent": [
      "Người Mường sinh sống lâu đời ở nước ta, có nền văn hóa phong phú, giàu bản sắc tộc người, họ sống chủ yếu ở tỉnh Hòa Bình và vùng núi của các tỉnh Phú Thọ, Thanh Hóa... Trước đây, hoạt động kinh tế chủ yếu của họ là nông nghiệp ruộng nước kết hợp nương rẫy, chăn nuôi, săn bắt, hái lượm và tiểu thủ công nghiệp. Bởi vậy, việc xem lịch để lập kế hoạch cho các hoạt động canh tác và sinh hoạt có ý nghĩa quan trọng đối với người Mường.",
      "Trước đây, người Mường sử dụng lịch riêng của họ dựa trên sự vận hành của sao Tua Rua (sao Đoi/Roi) và mặt trăng. Họ khắc lịch lên 12 thẻ tre tương ứng với 12 tháng trong năm nên lịch này còn được gọi là lịch tre (hay lịch Đoi/Roi). Mỗi thẻ tre khắc ký hiệu tháng ở đầu thẻ; ngày và các hiện tượng tự nhiên (mưa, gió, cá, thú…) ở sườn thẻ. Mỗi tháng được chia thành 3 tuần: thượng tuần (tuần kâl), trung tuần (tuần lôồng) và hạ tuần (tuần cối). Người Mường sử dụng lịch tre để tính ngày tốt, xấu cho các hoạt động sản xuất (trồng trọt, đánh bắt cá, săn thú…), sinh hoạt thường ngày (mua trâu, làm nhà…), nghi lễ đời người (cưới xin, tang ma…), lễ hội của cộng đồng.",
      "Hiện nay, chỉ một số ít người Mường còn biết cách sử dụng lịch tre. Năm 2022, Tri thức dân gian lịch tre (lịch Đoi/Roi) được vinh danh là Di sản văn hóa phi vật thể quốc gia.",
      "Bộ lịch này được ông Bùi Văn Nghé ở xóm Khang, xã Văn Sơn, huyện Lạc Sơn, tỉnh Hòa Bình làm năm 1976, được Bảo tàng Dân tộc học Việt Nam sưu tầm năm 1996 và được giới thiệu trong phần trưng bày về các dân tộc nhóm ngôn ngữ Việt - Mường ở tầng 1, tòa nhà Trống đồng."
    ],
    "sourceUrl": "https://vme.org.vn/vi/p/lich-doi-cua-nguoi-muong-38344.html",
    "authorCredit": "Người viết: Vũ Thị Thanh Tâm | Ảnh: BTDTHVN"
  },
  {
    "id": "trong-paranung",
    "catalogCode": "VME-MUS-03",
    "name": "Trống Paranưng của người Chăm",
    "ethnicGroup": "Chăm",
    "languageFamily": "Nam Đảo",
    "category": "Nhạc cụ & Tín ngưỡng",
    "location": "Tầng 2 · Tòa Trống Đồng · Không gian Chăm, Hoa, Khơ-me",
    "material": "Gỗ lim/gỗ cóc/cà chít liền khối, da hoẵng/dê/trâu tơ, đai mây song, nêm gỗ",
    "eraOrYear": "Nhạc cụ nghi lễ truyền thống Ninh Thuận – Bình Thuận",
    "shortNote": "Nhạc cụ họ màng rung một mặt, tang thấp cao ~15 cm đục rỗng liền khối, điều chỉnh cao độ bằng nêm gỗ khi diễn tấu.",
    "description": "Trống Paranưng là nhạc cụ họ màng rung, chi vỗ, kiểu trống một mặt. Trống có hình trụ tròn, tang trống thấp, cao khoảng 15cm, được làm bằng gỗ lim, gỗ cóc hoặc gỗ cà chít liền khối đục rỗng. Một mặt trống được bịt kín bằng da hoẵng hoặc da dê hay da trâu tơ. Người ta dùng hai đai tròn làm từ mây song và hệ thống dây chằng kết hợp với các nêm gỗ để căng mặt trống và căn chỉnh âm thanh. Trống có ba âm chính: tác/tắc, tăm/tin, tằm/tìn. Khi diễn tấu, người chơi trống Paranưng đặt trống trước ngực, vành trống tì vào đùi, tay trái đặt lên vành trống vừa để giữ, vừa để vỗ, tay phải vỗ vào mặt trống để tạo ra âm thanh. Bởi vậy, người chơi trống Paranưng còn được gọi là “ông thầy vỗ”.",
    "culturalMeaning": "Giữ nhịp chủ đạo cùng kèn Saranai và trống Ginăng trong lễ hội Katê và Rija Nưgar linh thiêng của người Chăm.",
    "image": "/images/vme-artifacts/trong-paranung.jpg",
    "galleryImages": [
      "/images/vme-artifacts/trong-paranung.jpg"
    ],
    "fullContent": [
      "Người Chăm Bàlamôn và Chăm Bàni sống tập trung ở hai tỉnh Ninh Thuận và  Bình Thuận. Họ có nền văn hóa lâu đời và đa dạng; trong đó, âm nhạc cổ truyền là một di sản văn hóa đặc sắc, chứa đựng tâm hồn, tính cách và thế giới tâm linh của người Chăm. Bộ nhạc cụ chính không thể thiếu trong các nghi lễ, lễ hội của đồng bào gồm: kèn Saranai, trống Paranưng và trống Ghi-năng. Mỗi nhạc cụ được xem như một bộ phận của cơ thể người: kèn Saranai là phần đầu, trống Paranưng là phần thân người (lục phủ, ngũ tạng), đôi trống Ghi-năng là hai chân.",
      "Trống Paranưng là nhạc cụ họ màng rung, chi vỗ, kiểu trống một mặt. Trống có hình trụ tròn, tang trống thấp, cao khoảng 15cm, được làm bằng gỗ lim, gỗ cóc hoặc gỗ cà chít liền khối đục rỗng. Một mặt trống được bịt kín bằng da hoẵng hoặc da dê hay da trâu tơ. Người ta dùng hai đai tròn làm từ mây song và hệ thống dây chằng kết hợp với các nêm gỗ để căng mặt trống và căn chỉnh âm thanh. Trống có ba âm chính: tác/tắc, tăm/tin, tằm/tìn. Khi diễn tấu, người chơi trống Paranưng đặt trống trước ngực, vành trống tì vào đùi, tay trái đặt lên vành trống vừa để giữ, vừa để vỗ, tay phải vỗ vào mặt trống để tạo ra âm thanh. Bởi vậy, người chơi trống Paranưng còn được gọi là “ông thầy vỗ”.",
      "Trước đây, trống Paranưng chỉ được sử dụng trong các nghi lễ, như: lễ Rija Nagar, lễ Katê, đám tang hay lễ nhập Kut, lễ mừng đôi lứa trong ngày cưới... nên trước khi sử dụng trống, người Chăm phải làm lễ “xin phép”. Ngày nay, trống Paranưng còn được sử dụng trên sân khấu để hòa tấu và đệm nhạc cho các bài hát, bài múa mang âm hưởng truyền thống. Đây là hình thức vừa giới thiệu, quảng bá âm nhạc dân gian Chăm nói chung và nhạc cụ truyền thống Chăm nói riêng, vừa góp phần bảo tồn các giá trị đặc sắc của âm nhạc dân gian Chăm.",
      "Chiếc trống Paranưng này được ông Báo Thừng Mú ở thôn Văn Lâm, xã Phước Nam, huyện Thuận Nam, tỉnh Ninh Thuận chế tác vào khoảng năm 1940 và được Bảo tàng Dân tộc học Việt Nam sưu tầm năm 1996. Hiện nay, chiếc trống đang được giới thiệu trong phần trưng bày về dân tộc Chăm ở tầng 2, tòa nhà Trống đồng."
    ],
    "sourceUrl": "https://vme.org.vn/vi/p/trong-paranung-cua-nguoi-cham-26069.html",
    "authorCredit": "Người viết: Vũ Thị Thanh Tâm | Ảnh: BTDTHVN"
  },
  {
    "id": "tranh-dong-ho",
    "catalogCode": "VME-FOLK-04",
    "name": "Tranh Đông Hồ “Em bé ôm cá chép”",
    "ethnicGroup": "Việt (Kinh)",
    "languageFamily": "Nam Á (Việt – Mường)",
    "category": "Nghệ thuật dân gian",
    "location": "Tầng 1 · Tòa Trống Đồng · Không gian Người Việt",
    "material": "Giấy dó quét điệp, màu tự nhiên (gạch non, hoa hòe, lá chàm, than rơm)",
    "eraOrYear": "Dòng tranh khắc gỗ dân gian Đông Hồ (Bắc Ninh)",
    "shortNote": "In từ bộ ván khắc gỗ thủ công trên giấy dó phủ lớp vỏ sò điệp óng ánh, dùng sắc tố thiên nhiên bền màu.",
    "description": "Tranh Em bé ôm cá chép gắn với sự tích “Cá vượt vũ môn”. Truyện kể rằng, có một cuộc thi vượt vũ môn giữa các loài cá; cá chép là con cá về đích đầu tiên, chiến thắng các loài cá khác và hóa rồng. Vì vậy, cá chép là biểu tượng của sự thành công, thành đạt. Nhà nào muốn con cái học hành, thi cử, đỗ đạt hiển vinh, thành công, thành đạt thường mua bức tranh này treo trong dịp Tết.",
    "culturalMeaning": "Biểu tượng cát tường ngày Tết gắn với tích “Cá chép vượt vũ môn”, ước vọng đỗ đạt và sung túc.",
    "image": "/images/vme-artifacts/tranh-dong-ho.jpg",
    "galleryImages": [
      "/images/vme-artifacts/tranh-dong-ho.jpg"
    ],
    "fullContent": [
      "Tranh “Em bé ôm cá chép” thuộc dòng tranh Đông Hồ - dòng tranh dân gian nổi tiếng của người Việt có nguồn gốc từ làng Đông Hồ (tỉnh Bắc Ninh). Tranh Đông Hồ thể hiện nhiều đề tài, phản ánh cuộc sống dân dã, miêu tả các anh hùng lịch sử, kể truyện cổ, vẽ phong cảnh, phối hợp cỏ cây hoa lá với chim muông, tượng trưng cho 4 mùa. Hình ảnh những em bé bụ bẫm, khỏe mạnh hay những con vật quen thuộc thường xuất hiện trong loại tranh “chúc phúc” (Bé trai ôm gà trống, Bé gái ôm vịt, Em bé ôm cóc, Em bé ôm rùa, Em bé ôm cá chép, Gà trống, Gà đàn, Lợn đàn, Lợn ăn lá ráy…), thường được treo trong dịp Tết, thể hiện những ước mong của gia chủ về một năm mới tốt đẹp.",
      "Tranh Em bé ôm cá chép gắn với sự tích “Cá vượt vũ môn”. Truyện kể rằng, có một cuộc thi vượt vũ môn giữa các loài cá; cá chép là con cá về đích đầu tiên, chiến thắng các loài cá khác và hóa rồng. Vì vậy, cá chép là biểu tượng của sự thành công, thành đạt. Nhà nào muốn con cái học hành, thi cử, đỗ đạt hiển vinh, thành công, thành đạt thường mua bức tranh này treo trong dịp Tết.",
      "Giấy in tranh là giấy dó của làng giấy truyền thống Đống Cao (huyện Yên Phong cũ, nay là phường Phong Khê, tỉnh Bắc Ninh). Để mặt giấy thêm mịn và đẹp, người ta quết lên đó một lớp bột nghiền từ vỏ điệp trộn với hồ, tạo thành giấy điệp. Mực để in tranh được chế từ những nguyên liệu thiên nhiên. Màu trắng chế từ vỏ trai, vỏ sò, điệp; màu đen là than lá tre khô; màu vàng từ hoa hòe hay quả dành dành hoặc gỗ vàng tâm; màu xanh lam lấy từ lá chàm; màu xanh lá cây tạo ra từ lá rau ngót; màu đỏ từ bột son non (loại đá mềm màu đỏ).",
      "Để có ván in tranh, người ta khắc ngược các hình họa trên tấm ván. Tranh được in nhiều lần, mỗi lần in một màu. Vì mỗi lần in chỉ được một màu, nên tờ tranh có bao nhiêu màu thì cần từng ấy ván in và phải in bằng ấy lần. Khi đã in xong các màu, khâu cuối cùng là dùng ván in nét màu đen để tạo nét viền quanh bức tranh. Khi in tranh, người ta cầm ván in nhấn vào màu đã pha sẵn rồi áp lên mặt giấy điệp, dùng xơ mướp xoa lên mặt giấy ở phía sau để màu ăn đều; sau đó, bóc nhẹ nhàng giấy ra khỏi ván in, để khô rồi tiếp tục in màu khác.",
      "Xưa, người làng Đông Hồ in tranh từ tháng 8 đến giữa tháng 12 để bán vào dịp Tết, bởi vậy người ta còn gọi đây là tranh Tết. Trước kia, cứ mỗi dịp Tết đến, các gia đình thường mua vài bức tranh Đông Hồ về trang hoàng nhà cửa để đón mừng năm mới. Hiện nay, tranh được in và bán quanh năm, chủ yếu là bán cho khách du lịch.",
      "Bức tranh Em bé ôm Cá chép được trưng bày tại tủ trưng bày Tranh Đông Hồ, gian trưng bày tầng 1 về người Việt trong tòa nhà Trống đồng và được bán tại cửa hàng lưu niệm Trúc Lâm. Để giúp cho công chúng, đặc biệt là trẻ em thêm hiểu và yêu thích tranh Đông Hồ tại phòng khám phá dành cho trẻ em, tòa nhà Cánh diều có hoạt động khám phá về tranh Đông Hồ trên mạng và hoạt động trải nghiệm cho trẻ em in tranh Đông Hồ. Vào dịp Tết Nguyên Đán hàng năm bảo tàng tổ chức hướng dẫn in tranh cho quảng đại công chúng nhằm bảo tồn và giới thiệu quảng bá tranh dân gian Đông Hồ."
    ],
    "sourceUrl": "https://vme.org.vn/vi/p/tranh-dong-ho-em-be-om-ca-chep-81854.html",
    "authorCredit": "Người viết: Trần Thị Thu Thủy"
  },
  {
    "id": "gui-so-tieng-ede",
    "catalogCode": "VME-CFT-05",
    "name": "Gùi có nắp của người Ê-Đê",
    "ethnicGroup": "Ê-đê",
    "languageFamily": "Nam Đảo",
    "category": "Trang phục & Đan lát",
    "location": "Tầng 2 · Tòa Trống Đồng · Không gian Nam Đảo",
    "material": "Nan lồ ô đan 2 lớp nhuộm đỏ/nâu đen, đế gỗ trụ vuông cao ~20 cm, dây mây",
    "eraOrYear": "Thủ công mỹ nghệ Tây Nguyên",
    "shortNote": "Thân và nắp gùi đan hai lớp kín kẽ bằng nan lồ ô mảnh, phối hoa văn mô phỏng họa tiết váy áo phụ nữ Ê-đê.",
    "description": "Gùi đựng đồ hình trụ tròn, thân loe dần lên miệng. Nắp gùi hình nón, phần chóp khum tròn. Đế gùi cao khoảng 20cm được uốn từ một thanh gỗ dẹt thành trụ vuông có 4 góc bo cong và cột chặt với thân gùi bằng dây mây. Nắp và thân gùi được đan 2 lớp bằng nan lồ ô: lớp trong sử dụng kỹ thuật lóng đôi nan chéo; lớp ngoài dùng nan to dẹt đan lóng mốt ở dưới, dùng nan chẻ nhỏ đan vặn nan kiểu lóng mốt và lóng 3 ở trên. Gùi được trang trí bằng cách kết hợp các nan nhuộm màu đỏ và nâu đen, tập trung ở nửa trên thân gùi và nắp gùi để tạo thành các đai hoa văn với mô típ quen thuộc tương tự hoa văn trên y phục của phụ nữ. Hai quai được đan bằng mây hoặc nan lồ ô, phần đầu gắn chặt vào miệng gùi, phần dưới được nối với nhau bằng một đoạn mây luồn qua đế.",
    "culturalMeaning": "Dùng cất giữ y phục, vải thổ cẩm và trang sức quý của gia đình mẫu hệ Tây Nguyên.",
    "image": "/images/vme-artifacts/gui-so-tieng-ede.jpg",
    "galleryImages": [
      "/images/vme-artifacts/gui-so-tieng-ede.jpg"
    ],
    "fullContent": [
      "Ở Việt Nam, người Ê-đê cư trú tập trung ở tỉnh Đắk Lắk, một số ít sinh sống tại các địa bàn thuộc tỉnh Đắk Nông, Gia Lai, Phú Yên, Khánh Hòa… Họ theo chế độ mẫu hệ, phụ nữ làm chủ gia đình. Trong những gia đình khá giả, chủ nhà thường sử dụng loại gùi có nắp (sơ-tiêng) để đựng của cải, tư trang như vải, y phục, đồ trang sức.",
      "Gùi đựng đồ hình trụ tròn, thân loe dần lên miệng. Nắp gùi hình nón, phần chóp khum tròn. Đế gùi cao khoảng 20cm được uốn từ một thanh gỗ dẹt thành trụ vuông có 4 góc bo cong và cột chặt với thân gùi bằng dây mây. Nắp và thân gùi được đan 2 lớp bằng nan lồ ô: lớp trong sử dụng kỹ thuật lóng đôi nan chéo; lớp ngoài dùng nan to dẹt đan lóng mốt ở dưới, dùng nan chẻ nhỏ đan vặn nan kiểu lóng mốt và lóng 3 ở trên. Gùi được trang trí bằng cách kết hợp các nan nhuộm màu đỏ và nâu đen, tập trung ở nửa trên thân gùi và nắp gùi để tạo thành các đai hoa văn với mô típ quen thuộc tương tự hoa văn trên y phục của phụ nữ. Hai quai được đan bằng mây hoặc nan lồ ô, phần đầu gắn chặt vào miệng gùi, phần dưới được nối với nhau bằng một đoạn mây luồn qua đế.",
      "Chiếc gùi này được bà H'rớt Êban ở buôn Săm, xã Ea Đar, huyện Ea Kar, tỉnh Đắk Lắk sử dụng trong nhiều năm trước khi bán cho Bảo tàng Dân tộc học Việt Nam khi gia đình mua tủ đứng thay thế. Do kỹ thuật đan công phu nên chỉ những người đàn ông Ê-đê khéo léo mới đan được kiểu gùi này. Trước đây, gùi này được sử dụng phổ biến trong các gia đình giàu có. Ngày nay, nó trở thành một đồ vật hiếm trong xã hội Ê-đê.",
      "Chiếc gùi hiện được lưu giữ tại kho bảo quản của Bảo tàng Dân tộc học Việt Nam."
    ],
    "sourceUrl": "https://vme.org.vn/vi/p/gui-co-nap-cua-nguoi-e-de-44358.html",
    "authorCredit": "Người viết: Vũ Phương Nga | Ảnh: BTDTHVN"
  },
  {
    "id": "ao-dai-dao-do",
    "catalogCode": "VME-CFT-06",
    "name": "Áo dài của người Dao đỏ",
    "ethnicGroup": "Dao Đỏ",
    "languageFamily": "Hmông – Dao",
    "category": "Trang phục & Đan lát",
    "location": "Tầng 1 · Tòa Trống Đồng · Không gian Hmông – Dao",
    "material": "Vải chàm dệt tay, chỉ thêu màu sặc sỡ, tua len đỏ, khuy bạc",
    "eraOrYear": "Trang phục truyền thống miền núi phía Bắc",
    "shortNote": "Sưu tầm năm 1995 tại bản Nà Tông, (Vĩnh Yên, Na Hang, Tuyên Quang)",
    "description": "Sưu tầm năm 1995 tại bản Nà Tông, (Vĩnh Yên, Na Hang, Tuyên Quang)",
    "culturalMeaning": "Thước đo tài năng, sự kiên nhẫn của phụ nữ Dao Đỏ và dấu ấn nhận diện cộng đồng trong lễ cưới, cấp sắc.",
    "image": "/images/vme-artifacts/ao-dai-dao-do.jpg",
    "galleryImages": [
      "/images/vme-artifacts/ao-dai-dao-do.jpg"
    ],
    "fullContent": [
      "Áo dài của phụ nữ Dao Đỏ",
      "Sưu tầm năm 1995 tại bản Nà Tông, (Vĩnh Yên, Na Hang, Tuyên Quang)",
      "Dân tộc Dao ở tỉnh Tuyên Quang có khoảng 90.600 người (theo số liệu điều tra dân số năm 2019), gồm 9 nhóm; trong đó, nhóm Dao Đỏ cư trú chủ yếu tại hai huyện Na Hang và Lâm Bình. Trang phục truyền thống của họ không chỉ là vật dụng bảo hộ cơ thể mà còn biểu đạt sinh động bản sắc văn hóa, phản ánh sâu sắc thế giới quan, thẩm mỹ và đặc trưng tộc người.",
      "Áo của phụ nữ (lùy) là loại áo dài đến mắt cá chân, xẻ ngực, không có khuy cài, xẻ tà đến ngang hông, tay áo dài. Áo được làm bằng vải bông nhuộm chàm, trang trí bằng kỹ thuật thêu và ghép vải thủ công. Dọc theo hai nẹp cổ áo là hoa văn hình dấu chân mèo, hình chữ thập có đính cườm, nổi bật với 9 quả len đỏ. Nẹp cổ tay áo có họa tiết hình hoa lá xen kẽ với những mảnh vải ghép màu đỏ, trắng. Nẹp vạt áo được tô điểm với hoa văn hình cây thông và các đường diềm. Nửa dưới thân áo có trang trí cườm và các tua len đỏ. Tông đỏ tạo sự nổi bật cho chiếc áo cũng là màu sắc biểu tượng cho may mắn, hạnh phúc theo quan niệm truyền thống của người Dao Đỏ.",
      "Mỗi chiếc áo là một tác phẩm độc đáo với cách phối hoa văn không trùng lặp, được chế tác kỳ công bởi đôi bàn tay khéo léo của người phụ nữ. Hiện nay, phụ nữ Dao Đỏ ở Tuyên Quang vẫn sử dụng trang phục truyền thống trong các sinh hoạt cộng đồng. Khi mặc những chiếc áo dài, người ta áp vạt trái lên trên vạt phải và thắt dây lưng cố định bên ngoài.",
      "Chiếc áo này do Bảo tàng Dân tộc học Việt Nam sưu tầm năm 1995 tại bản Nà Tông, xã Vĩnh Yên, huyện Na Hang, tỉnh Tuyên Quang và đang được giới thiệu tại không gian trưng bày về các dân tộc thuộc nhóm ngôn ngữ Hmông - Dao ở tầng 2 của tòa nhà Trống đồng."
    ],
    "sourceUrl": "https://vme.org.vn/vi/p/ao-dai-cua-nguoi-dao-do-98341.html",
    "authorCredit": "Người viết: Vũ Phương Nga | Ảnh: BTDTHVN"
  },
  {
    "id": "bu-nhin-bana",
    "catalogCode": "VME-FOLK-07",
    "name": "Bù nhìn hình vượn của người Bana",
    "ethnicGroup": "Ba-na",
    "languageFamily": "Nam Á (Môn – Khơ-me)",
    "category": "Nhạc cụ & Tín ngưỡng",
    "location": "Tầng 2 · Tòa Trống Đồng · Môn – Khơ-me Trường Sơn – Tây Nguyên",
    "material": "Gỗ đẽo thủ công, nan tre, sợi mây",
    "eraOrYear": "Nông cụ & điêu khắc dân gian giữ rẫy Tây Nguyên",
    "shortNote": "Tạo hình vượn bằng gỗ đặt trên nương rẫy, nối dây với hệ thống ống tre gõ vang trong gió để đuổi chim thú bảo vệ lúa.",
    "description": "Trước đây, thú rừng còn nhiều và nương rẫy thường nằm xen giữa những cánh rừng. Để bảo vệ thành quả canh tác của mình, đến mùa lúa chín, người Bana thường làm các loại bù nhìn (hoa), rồi cắm trên nương hoặc treo trên cành cây quanh nương rẫy để xua đuổi chim và thú rừng phá lúa. Mỗi nương có thể có nhiều bù nhìn. Bù nhìn trong ảnh được ông Hlip ở thôn Chúp, xã Lơ Pang, huyện Mang Yang, tỉnh Gia Lai làm năm 1996 từ tre và nứa, sử dụng kỹ thuật đan lóng mốt, sau đó, dùng than củi (hoặc nhọ nồi) vẽ làm nổi bật hình con vượn. Thông thường bù nhìn được kết hợp với mõ hoặc dàn ống nứa để tạo ra âm thanh, gia tăng hiệu quả đuổi chim, thú.",
    "culturalMeaning": "Kết hợp hài hòa giữa điêu khắc dân gian và tri thức bảo vệ mùa màng của cư dân Trường Sơn – Tây Nguyên.",
    "image": "/images/vme-artifacts/bu-nhin-bana.jpg",
    "galleryImages": [
      "/images/vme-artifacts/bu-nhin-bana.jpg"
    ],
    "fullContent": [
      "Là một trong những tộc người thiểu số cư trú khá đông tại tỉnh Gia Lai, người Bana sinh sống chủ yếu dựa vào nông nghiệp. Họ thực hành tập quán canh tác lúa trên nương dốc vốn phụ thuộc nhiều vào tự nhiên, sử dụng phương thức “phát, đốt, chọc, trỉa” (phát cây trên một khoảnh nương, rồi đốt cây đó sau khi cây đã khô [tro được dùng làm phân cho mảnh nương đó], dùng gậy chọc lỗ trên đất rồi tra hạt giống vào lỗ).",
      "Trước đây, thú rừng còn nhiều và nương rẫy thường nằm xen giữa những cánh rừng. Để bảo vệ thành quả canh tác của mình, đến mùa lúa chín, người Bana thường làm các loại bù nhìn (hoa), rồi cắm trên nương hoặc treo trên cành cây quanh nương rẫy để xua đuổi chim và thú rừng phá lúa. Mỗi nương có thể có nhiều bù nhìn. Bù nhìn trong ảnh được ông Hlip ở thôn Chúp, xã Lơ Pang, huyện Mang Yang, tỉnh Gia Lai làm năm 1996 từ tre và nứa, sử dụng kỹ thuật đan lóng mốt, sau đó, dùng than củi (hoặc nhọ nồi) vẽ làm nổi bật hình con vượn. Thông thường bù nhìn được kết hợp với mõ hoặc dàn ống nứa để tạo ra âm thanh, gia tăng hiệu quả đuổi chim, thú.",
      "Ngày nay, diện tích rừng bị thu hẹp, chim, thú rừng phá nương rẫy đã giảm nhiều nhưng cách bảo vệ mùa màng này vẫn được sử dụng."
    ],
    "sourceUrl": "https://vme.org.vn/vi/p/bu-nhin-hinh-vuon-cua-nguoi-bana-48045.html",
    "authorCredit": "Người viết: Vũ Phương Nga | Ảnh: BTDTHVN"
  },
  {
    "id": "vay-hmong-hoa",
    "catalogCode": "VME-CFT-08",
    "name": "Váy của phụ nữ Hmông Hoa",
    "ethnicGroup": "Hmông Hoa",
    "languageFamily": "Hmông – Dao",
    "category": "Trang phục & Đan lát",
    "location": "Tầng 1 · Tòa Trống Đồng · Không gian Hmông – Dao",
    "material": "Vải lanh dệt tay, sáp ong vẽ hoa văn, nhuộm chàm, vải ghép màu và chỉ thêu",
    "eraOrYear": "Nghệ thuật dệt lanh & vẽ sáp ong Tây Bắc",
    "shortNote": "Váy xếp hàng trăm nếp ly xòe tròn, vẽ hoa văn sáp ong nóng trên nền lanh trước khi nhuộm chàm nhiều lần rồi ghép vải màu.",
    "description": "Phụ nữ Hmông Hoa ở Mù Cang Chải nổi bật với trang phục có màu sắc rực rỡ, đặc biệt là chiếc chân váy truyền thống xếp nếp (taz) được làm từ vải lanh nhuộm chàm. Váy được ghép từ nhiều mảnh khác nhau, gồm: Cạp váy (đouz taz) cao khoảng 3cm và thân trên (sư taz) cao 10-15cm đều giữ nguyên nền màu chàm, không trang trí; thân giữa (nthu taz) cao khoảng 27-30cm, được trang trí bằng hoa văn in sáp ong (mô típ thường thấy là các chấm tròn xen kẽ với đường thẳng hoặc hình xoắn ốc xen lẫn hình hoa lá); thân dưới (tangz taz) cao khoảng 15-20cm, được trang trí bởi hoa văn thêu (chủ yếu là các đường kỷ hà, vết chân trâu, chó nằm ngủ...) và hoa văn ghép vải (là các đường sọc dọc, hình chữ nhật, hình tam giác); và chân váy (tơư taz) cao khoảng 5-9cm, là vải nhuộm chàm hoặc đỏ. Váy do bà Sồng Thị Dinh, người Hmông ở xã Kim Nọi, huyện Mù Cang Chải, tỉnh Yên Bái làm năm 1995 và được Bảo tàng Dân tộc học Việt Nam sưu tầm năm 2000.",
    "culturalMeaning": "Biểu tượng thẩm mỹ độc đáo của phụ nữ Hmông Hoa, gắn liền với vòng đời và lễ hội mùa xuân.",
    "image": "/images/vme-artifacts/vay-hmong-hoa.jpg",
    "galleryImages": [
      "/images/vme-artifacts/vay-hmong-hoa.jpg"
    ],
    "fullContent": [
      "Ở huyện Mù Cang Chải, tỉnh Yên Bái, người Hmông chiếm 90% dân số, bao gồm 4 nhóm: Hmông Trắng (Hmông Đơ), Hmông Đen (Hmông Đu), Hmông Đỏ (Hmông Si) và Hmông Hoa (Hmông Lềnh). Trong đó, người Hmông Hoa sống chủ yếu ở các xã La Pán Tẩn, Cao Phạ, Chế Tạo, Mồ Dề, Nậm Có, Dế Xu Phình, Kim Nọi, Púng Luông và thị trấn Mù Cang Chải.",
      "Phụ nữ Hmông Hoa ở Mù Cang Chải nổi bật với trang phục có màu sắc rực rỡ, đặc biệt là chiếc chân váy truyền thống xếp nếp (taz) được làm từ vải lanh nhuộm chàm. Váy được ghép từ nhiều mảnh khác nhau, gồm: Cạp váy (đouz taz) cao khoảng 3cm và thân trên (sư taz) cao 10-15cm đều giữ nguyên nền màu chàm, không trang trí; thân giữa (nthu taz) cao khoảng 27-30cm, được trang trí bằng hoa văn in sáp ong (mô típ thường thấy là các chấm tròn xen kẽ với đường thẳng hoặc hình xoắn ốc xen lẫn hình hoa lá); thân dưới (tangz taz) cao khoảng 15-20cm, được trang trí bởi hoa văn thêu (chủ yếu là các đường kỷ hà, vết chân trâu, chó nằm ngủ...) và hoa văn ghép vải (là các đường sọc dọc, hình chữ nhật, hình tam giác); và chân váy (tơư taz) cao khoảng 5-9cm, là vải nhuộm chàm hoặc đỏ. Váy do bà Sồng Thị Dinh, người Hmông ở xã Kim Nọi, huyện Mù Cang Chải, tỉnh Yên Bái làm năm 1995 và được Bảo tàng Dân tộc học Việt Nam sưu tầm năm 2000.",
      "Hiện nay, trong sinh hoạt hàng ngày, phụ nữ Hmông Hoa ở Mù Cang Chải thường mặc váy được làm bằng vải sản xuất công nghiệp bán sẵn ở chợ. Vào các dịp hội hè, lễ tết, cưới xin, họ vẫn mặc bộ trang phục truyền thống bằng vải lanh. Đặc biệt, theo quan niệm của người Hmông, cây lanh là vật trung gian nối giữa hai thế giới của người sống và người chết, giữa con người với thế giới thần linh. Vì vậy, khi chết, họ cũng mặc váy bằng vải lanh; nếu không, người phụ nữ đó sẽ không được coi là người Hmông và không về được với thế giới tổ tiên của mình."
    ],
    "sourceUrl": "https://vme.org.vn/vi/p/vay-cua-phu-nu-hmong-hoa-79214.html",
    "authorCredit": "Người viết: Võ Thị Mai Phương | Ảnh: BTDTHVN"
  },
  {
    "id": "do-bat-ca-co-tu",
    "catalogCode": "VME-TOL-09",
    "name": "Đó bắt cá bống của người Cơ-tu",
    "ethnicGroup": "Cơ-tu",
    "languageFamily": "Nam Á (Môn – Khơ-me)",
    "category": "Di sản & Tri thức",
    "location": "Tầng 2 · Tòa Trống Đồng · Môn – Khơ-me Trường Sơn – Tây Nguyên",
    "material": "Nan tre vót mảnh, sợi mây buộc",
    "eraOrYear": "Ngư cụ đan lát truyền thống Trường Sơn",
    "shortNote": "Ngư cụ hình ống thuôn đan thưa đều bằng nan tre có hom một chiều giúp đặt đón dòng nước suối bắt cá bống.",
    "description": "Đó bắt cá bống (grăm) của người Cơ-tu là một dụng cụ có hình trụ tròn được làm từ tre lồ ô và dây mây. Người ta lấy một ống lồ ô dài khoảng 1,4-1,5m, giữ lại đoạn mấu ở một đầu (khoảng 25-30cm) làm đuôi đó, dùng dây mây quấn quanh 4-5 vòng để đuôi đó không bị bửa. Phần ống lồ ô còn lại được chẻ thành các nan dọc rồi đan nan ngang theo kiểu lóng mốt để tạo thành thân đó có chu vi khoảng 50cm. Chiếc hom được đan riêng và đặt lọt trong miệng đó.",
    "culturalMeaning": "Phản ánh tri thức khai thác nguồn lợi thủy sản tự nhiên bền vững gắn với địa hình khe suối miền núi.",
    "image": "/images/vme-artifacts/do-bat-ca-co-tu.jpg",
    "galleryImages": [
      "/images/vme-artifacts/do-bat-ca-co-tu.jpg"
    ],
    "fullContent": [
      "Người Cơ-tu cư trú lâu đời ở phía bắc dãy Trường Sơn, nơi có nhiều sông, suối nên họ thường xuyên khai thác nguồn lợi thủy sản để cải thiện bữa ăn gia đình và sử dụng trong các nghi lễ cộng đồng. Hai hình thức đánh bắt chính gồm đánh bắt tập thể và đánh bắt cá nhân. Phương thức đánh bắt tập thể tiêu biểu gồm: dùng lá cây có chất độc nhẹ (chong chưl); đắp đập, chặn suối (chơ p'rôh); dùng nơm, vợt, lưới nhỏ (t'riêl/p'riêu). Công cụ đánh bắt cá nhân của người Cơ-tu khá đa dạng từ các loại xiên đâm cá (dụ), ná bắn cá (pa'nanh) cho đến vợt, đó.",
      "Đó bắt cá bống (grăm) của người Cơ-tu là một dụng cụ có hình trụ tròn được làm từ tre lồ ô và dây mây. Người ta lấy một ống lồ ô dài khoảng 1,4-1,5m, giữ lại đoạn mấu ở một đầu (khoảng 25-30cm) làm đuôi đó, dùng dây mây quấn quanh 4-5 vòng để đuôi đó không bị bửa. Phần ống lồ ô còn lại được chẻ thành các nan dọc rồi đan nan ngang theo kiểu lóng mốt để tạo thành thân đó có chu vi khoảng 50cm. Chiếc hom được đan riêng và đặt lọt trong miệng đó.",
      "Loại đó này được dùng chủ yếu để bắt cá bống ở suối và thường do đàn ông sử dụng. Người Cơ-tu cho mồi giun vào trong đó rồi tìm đến các đoạn suối có nhiều cá bống, thả chìm đó xuống nước, miệng đó ngược hướng nước chảy, dùng cành cây và đá nhỏ để giữ đó không bị trôi. Khi cá chui vào đó ăn mồi thì sẽ bị hom giữ lại, không thể bơi ngược ra. Khi không sử dụng, người ta gác đó lên gác bếp, khói bếp bám vào đó tạo thành bồ hóng khiến đó bền chắc hơn. Đến nay, người Cơ-tu vẫn dùng loại đó này để bắt cá bởi nó tiện dụng, khiến tri thức bản địa này tiếp tục được duy trì trong đời sống cộng đồng.",
      "Chiếc đó này được một người đàn ông ở làng Aduông 1, thị trấn Prao, huyện Hiên, tỉnh Quảng Nam đan để sử dụng phục vụ nhu cầu gia đình. Đến năm 1996, ông bán chiếc đó cho Bảo tàng Dân tộc học Việt Nam. Hiện chiếc đó đang được lưu giữ tại kho bảo quản của Bảo tàng."
    ],
    "sourceUrl": "https://vme.org.vn/vi/p/do-bat-ca-bong-cua-nguoi-co-tu-77176.html",
    "authorCredit": "Người viết, ảnh: Vũ Phương Nga"
  },
  {
    "id": "goi-co-tu",
    "catalogCode": "VME-CFT-10",
    "name": "Gối của người Cơ-tu",
    "ethnicGroup": "Cơ-tu",
    "languageFamily": "Nam Á (Môn – Khơ-me)",
    "category": "Trang phục & Đan lát",
    "location": "Tầng 2 · Tòa Trống Đồng · Môn – Khơ-me Trường Sơn – Tây Nguyên",
    "material": "Mây, tre đan hoặc gỗ đẽo thủ công, vải thổ cẩm",
    "eraOrYear": "Đồ dùng sinh hoạt truyền thống Quảng Nam – Thừa Thiên Huế",
    "shortNote": "Gối của người Cơ-tu",
    "description": "Gối của người Cơ-tu",
    "culturalMeaning": "Thể hiện nét khéo léo trong nghề đan lát, dệt thổ cẩm gắn với nếp sinh hoạt cộng đồng Trường Sơn.",
    "image": "/images/vme-artifacts/goi-co-tu.jpg",
    "galleryImages": [
      "/images/vme-artifacts/goi-co-tu.jpg"
    ],
    "fullContent": [
      "Người Cơ-tu là một trong những tộc người thiểu số cư trú lâu đời ở phía bắc dãy Trường Sơn, tập trung chủ yếu ở các huyện Tây Giang, Đông Giang, Nam Giang (tỉnh Quảng Nam) và một số ít ở tỉnh Thừa Thiên - Huế. Sinh kế chính của họ là canh tác nương rẫy. Bên cạnh đó, hái lượm từ tự nhiên giúp bổ sung nguồn thực phẩm cho gia đình và nguyên liệu làm ra một số đồ dùng phục vụ đời sống.",
      "Gối của người Cơ-tu",
      "Sưu tầm năm 1996 tại thôn Arung, xã Ba Lê, Tây Giang, Quảng Nam",
      "Mã: 1996.12.195-1",
      "Chơ-ơih - loại gối dùng để gối đầu - là một trong những đồ dùng phục vụ đời sống của người Cơ-tu. Gối dài, nhỏ và phồng, được làm từ các loại lá rừng. Ruột gối là lá chuối khô. Vỏ gối được làm từ lá của một loại dứa rừng (alớh). Người ta tước bỏ rìa lá có gai, chẻ thành nan, phơi vài ngày cho ải rồi đan theo kỹ thuật lóng mốt tạo thành vỏ gối. Để nhuộm màu nan, họ lấy vỏ một loại cây rừng (a păng), đun kỹ với nước cho tiết ra màu nâu đỏ rồi cho nan dứa rừng vào luộc khoảng nửa giờ hoặc ngâm một đêm. Để trang trí vỏ gối, họ đan nan màu nâu đỏ xen kẽ với nan không nhuộm để màu sắc của vỏ gối không đơn điệu.",
      "Chiếc gối này do vợ của anh Bling Biên (thôn Arung, xã Ba Lê, huyện Tây Giang, tỉnh Quảng Nam) làm năm 1990, dùng để gối đầu khi ngủ. Loại gối này cũng phổ biến ở vùng người Tà-ôi, gọi là xơ-col. Ở cả hai dân tộc, gối đều do phụ nữ làm; có cả gối đôi dành cho những đôi vợ chồng trẻ. Ngày nay, loại gối lá này vẫn được người dân địa phương sử dụng. Hiện nay, chiếc gối đang được lưu giữ tại kho bảo quản của Bảo tàng."
    ],
    "sourceUrl": "https://vme.org.vn/vi/p/goi-cua-nguoi-co-tu-24432.html",
    "authorCredit": "Người viết: Vũ Phương Nga | Ảnh: BTDTHVN"
  },
  {
    "id": "ong-dung-ten-co-tu",
    "catalogCode": "VME-TOL-11",
    "name": "Ống đựng tên của người Cơ-tu",
    "ethnicGroup": "Cơ-tu",
    "languageFamily": "Nam Á (Môn – Khơ-me)",
    "category": "Di sản & Tri thức",
    "location": "Tầng 2 · Tòa Trống Đồng · Môn – Khơ-me Trường Sơn – Tây Nguyên",
    "material": "Ống nứa/tre già, đai mây đan, nắp đậy bảo quản mũi tên",
    "eraOrYear": "Dụng cụ săn bắn truyền thống vùng núi Trung Bộ",
    "shortNote": "Ống tre chọn đốt kín một đầu, bọc đai mây chắc chắn để đeo bên hông khi mang tên nỏ vào rừng.",
    "description": "Ống đựng tên khi đi săn (chi-ó) thường được làm từ cây lồ ô già. Người ta chọn một đoạn thân tròn và thẳng, có hai đầu mắt bịt kín, rồi cắt ra hai phần: phần dài làm ống đựng, phần ngắn làm nắp đậy. Hai phần đều được gọt bớt vỏ sao cho khi lắp vào nhau thì ống đựng tên thon ở giữa, hơi loe ở hai đầu. Để ống không bị vỡ và cũng để trang trí, người ta chẻ nhỏ dây mây và vót mỏng, đan lóng đôi nan chéo, tạo thành những đai rộng ôm quanh đoạn đầu và cuối các ống. Hai đai liền kề nhau được giãn cách bởi một vòng dây mây to bản. Quai ống là bốn vòng dây tre vót nhọn ghép vào nhau.",
    "culturalMeaning": "Gắn với tập quán săn bắn và bảo vệ buôn làng của nam giới Cơ-tu trong rừng già Trường Sơn.",
    "image": "/images/vme-artifacts/ong-dung-ten-co-tu.jpg",
    "galleryImages": [
      "/images/vme-artifacts/ong-dung-ten-co-tu.jpg"
    ],
    "fullContent": [
      "Người Cơ-tu cư trú chủ yếu ở các huyện miền núi tỉnh Thừa Thiên - Huế và Quảng Nam, đời sống gắn bó với rừng. Vì vậy, hoạt động săn bắn trước đây là sinh kế quan trọng của họ. Tên, nỏ là loại công cụ săn bắn và vũ khí truyền thống lâu đời của đàn ông Cơ-tu.",
      "Ống đựng tên khi đi săn (chi-ó) thường được làm từ cây lồ ô già. Người ta chọn một đoạn thân tròn và thẳng, có hai đầu mắt bịt kín, rồi cắt ra hai phần: phần dài làm ống đựng, phần ngắn làm nắp đậy. Hai phần đều được gọt bớt vỏ sao cho khi lắp vào nhau thì ống đựng tên thon ở giữa, hơi loe ở hai đầu. Để ống không bị vỡ và cũng để trang trí, người ta chẻ nhỏ dây mây và vót mỏng, đan lóng đôi nan chéo, tạo thành những đai rộng ôm quanh đoạn đầu và cuối các ống. Hai đai liền kề nhau được giãn cách bởi một vòng dây mây to bản. Quai ống là bốn vòng dây tre vót nhọn ghép vào nhau.",
      "Ống đựng nhiều loại tên khác nhau tùy vào vật săn. Ống tên của một số người còn có cả lá cây thiêng hay những vật dùng làm bùa ngải với niềm tin gặp may mắn trong săn bắn. Khi đi rừng, người thợ săn khoác ống tên lên vai. Ngày nay, tên, nỏ và ống đựng tên không còn thịnh hành như xưa.",
      "Ống tên này do ông Alăng Thanh ở thôn Zơra, xã Tà Bhing, huyện Giang Nam, tỉnh Quảng Nam chế tác và sử dụng, sau đó bán cho Bảo tàng Dân tộc học Việt Nam năm 1994. Hiện vật này hiện nay đang được giới thiệu trong khu trưng bày về các dân tộc thuộc nhóm ngôn ngữ Môn Khơ-me ở tầng 2 tòa nhà Trống đồng."
    ],
    "sourceUrl": "https://vme.org.vn/vi/p/ong-dung-ten-cua-nguoi-co-tu-10601.html",
    "authorCredit": "Người viết: Nguyễn Thị Thùy Dương | Ảnh: BTDTHVN"
  },
  {
    "id": "vay-gie-trieng",
    "catalogCode": "VME-CFT-12",
    "name": "Váy của phụ nữ Gié-Triêng",
    "ethnicGroup": "Gié-Triêng",
    "languageFamily": "Nam Á (Môn – Khơ-me)",
    "category": "Trang phục & Đan lát",
    "location": "Tầng 2 · Tòa Trống Đồng · Môn – Khơ-me Trường Sơn – Tây Nguyên",
    "material": "Vải bông dệt tay khung cửi lưng, nhuộm chàm đen và sọc hoa văn đỏ trắng",
    "eraOrYear": "Trang phục truyền thống Bắc Tây Nguyên (Kon Tum – Quảng Nam)",
    "shortNote": "Tấm váy quấn dệt thủ công bằng sợi bông tự nhiên với đường sọc ngang và hoa văn hình học truyền thống.",
    "description": "Chiếc váy ống (cle tapang) của phụ nữ Triêng có chiều dài 1,4m, chiều ngang 50cm, được khâu từ hai tấm vải chàm đen có khổ khoảng 70-75cm. Khi dệt, hoa văn được bố trí dọc theo khổ vải; sau khi khâu nối theo chiều dọc của khổ vải, chiếc váy có hoa văn nằm ngang. Đó là những băng màu với màu đỏ là chủ đạo, xen kẽ với các đường kẻ trắng, vàng, đen. Đối với người Triêng, trang phục càng có nhiều màu đỏ càng thể hiện địa vị giàu sang của chủ nhân trong xã hội.",
    "culturalMeaning": "Thể hiện kỹ nghệ dệt khung cửi truyền thống và bản sắc thẩm mỹ của phụ nữ Gié-Triêng.",
    "image": "/images/vme-artifacts/vay-gie-trieng.jpg",
    "galleryImages": [
      "/images/vme-artifacts/vay-gie-trieng.jpg"
    ],
    "fullContent": [
      "Người Gié-Triêng cư trú chủ yếu ở hai tỉnh Kon Tum và Quảng Nam. Ở Quảng Nam, họ gồm các nhóm: Triêng, Ve và Bnoong. Phụ nữ Triêng ở Quảng Nam từ lâu đã trồng bông, dệt vải, nhuộm chàm và tự làm ra bộ trang phục truyền thống, bao gồm: váy, áo, xà cạp và áo choàng.",
      "Chiếc váy ống (cle tapang) của phụ nữ Triêng có chiều dài 1,4m, chiều ngang 50cm, được khâu từ hai tấm vải chàm đen có khổ khoảng 70-75cm. Khi dệt, hoa văn được bố trí dọc theo khổ vải; sau khi khâu nối theo chiều dọc của khổ vải, chiếc váy có hoa văn nằm ngang. Đó là những băng màu với màu đỏ là chủ đạo, xen kẽ với các đường kẻ trắng, vàng, đen. Đối với người Triêng, trang phục càng có nhiều màu đỏ càng thể hiện địa vị giàu sang của chủ nhân trong xã hội.",
      "Khi mặc, phụ nữ Triêng quấn váy cao ngang nách, che kín bộ ngực. Trong các dịp lễ hội, họ khoác thêm một tấm choàng che kín đôi vai. Trước kia, vào những ngày nóng nực, phụ nữ Triêng để ngực trần và gấp váy quấn ngang lưng, gập ép phần váy rộng so với vòng bụng sang một bên hông rồi gài vào phía trong. Ngày nay, họ thường mặc áo kết hợp với chân váy hoặc mặc quần áo giống người Kinh để tiện sinh hoạt và lao động. Loại váy ống này thường chỉ được sử dụng trong dịp lễ, Tết, cưới xin hay các sự kiện sinh hoạt cộng đồng.",
      "Chiếc váy này được chủ nhân dệt vào năm 1983, được lưu giữ như vật quý trong gia đình, cho đến năm 1994 thì bán lại cho Bảo tàng Dân tộc học Việt Nam. Chiếc váy hiện đang được lưu giữ tại kho bảo quản của Bảo tàng Dân tộc học Việt Nam."
    ],
    "sourceUrl": "https://vme.org.vn/vi/p/vay-cua-phu-nu-gie-trieng-27145.html",
    "authorCredit": "Người viết: Vũ Phương Nga | Ảnh: BTDTHVN"
  },
  {
    "id": "long-ga-pa-then",
    "catalogCode": "VME-CFT-13",
    "name": "Lồng đựng gà xin dâu của người Pà Thẻn",
    "ethnicGroup": "Pà Thẻn",
    "languageFamily": "Hmông – Dao",
    "category": "Nhạc cụ & Tín ngưỡng",
    "location": "Tầng 1 · Tòa Trống Đồng · Không gian Hmông – Dao",
    "material": "Nan tre, cật nứa và dây mây đan kín",
    "eraOrYear": "Đồ nghi lễ cưới hỏi truyền thống (Tuyên Quang – Hà Giang)",
    "shortNote": "Chiếc lồng tre đan tỉ mỉ có cửa cài dùng đựng đôi gà lễ vật trong nghi thức đón/xin dâu của người Pà Thẻn.",
    "description": "Trước ngày xin dâu, gia đình chú rể thường nhờ những phụ nữ khéo tay trong bản để trang trí lồng gà sao cho thật bắt mắt, công phu, tốn gần một ngày mới hoàn thiện. Các vật liệu trang trí chủ yếu là vải, sợi len và tơ với hàm ý rằng mong cô dâu khéo léo trong việc dệt vải và thêu thùa. Những đồng xu gắn trên lồng gửi gắm ước vọng về một cuộc sống sung túc, đầy đủ cho đôi vợ chồng trẻ.",
    "culturalMeaning": "Mang ý nghĩa chúc phúc hòa hợp âm dương và sự sung túc cho cặp vợ chồng mới.",
    "image": "/images/vme-artifacts/long-ga-pa-then.jpg",
    "galleryImages": [
      "/images/vme-artifacts/long-ga-pa-then.jpg"
    ],
    "fullContent": [
      "Lồng đựng gà xin dâu của người Pà Thẻn được làm từ tre đan kiểu mắt cáo, tạo hình tròn vững chắc, có quai xách bằng vải đỏ. Xung quanh lồng, người Pà Thẻn khéo léo quấn những dải vải đỏ đính kèm các tua len sặc sỡ cùng những đồng xu đính kết; vì vậy, nó được gọi là “lồng hoa” và có ý nghĩa trang trọng cho lễ cưới.",
      "Trước ngày xin dâu, gia đình chú rể thường nhờ những phụ nữ khéo tay trong bản để trang trí lồng gà sao cho thật bắt mắt, công phu, tốn gần một ngày mới hoàn thiện. Các vật liệu trang trí chủ yếu là vải, sợi len và tơ với hàm ý rằng mong cô dâu khéo léo trong việc dệt vải và thêu thùa. Những đồng xu gắn trên lồng gửi gắm ước vọng về một cuộc sống sung túc, đầy đủ cho đôi vợ chồng trẻ.",
      "Màu đỏ, màu chủ đạo trên lồng gà, là biểu tượng cho sự may mắn theo quan niệm của người Pà Thẻn. Lồng gà chứa 8 con gà trống thiến - lễ vật quan trọng trong nghi thức xin dâu, được nhà trai mang đến nhà gái trong lễ cưới. Thầy cúng là người đại diện cho gia đình chú rể đặt lồng gà lễ cạnh bàn thờ và thưa chuyện với nhà gái, với mong muốn đôi vợ chồng trẻ hạnh phúc bền lâu, tình cảm họ hàng hai bên ngày càng gắn bó. Sau nghi thức cúng tổ tiên, nhà gái dành 2 con gà để làm quà cho nhà trai mang về, rồi làm thịt số gà còn lại để thết đãi họ hàng. Hiện nay, lồng đựng gà xin dâu vẫn là một phần truyền thống không thể thiếu, được gìn giữ như một giá trị văn hóa trong mỗi đám cưới của người Pà Thẻn.",
      "Lồng đựng gà xin dâu của người Pà Thẻn được Bảo tàng Dân tộc học Việt Nam sưu tầm tại thôn Mí Bắc, xã Tân Trịnh, huyện Bắc Quang (nay là huyện Quang Bình), tỉnh Hà Giang và đang được trưng bày tại khu vực nhóm ngôn ngữ Hmông - Dao ở tầng 2, tòa nhà Trống đồng."
    ],
    "sourceUrl": "https://vme.org.vn/vi/p/long-dung-ga-xin-dau-cua-nguoi-pa-then-40863.html",
    "authorCredit": "Người viết: Võ Thị Mai Phương | Ảnh: BTDTHVN"
  },
  {
    "id": "gio-thoc-bru-van-kieu",
    "catalogCode": "VME-CFT-14",
    "name": "Giỏ đựng thóc giống của người Bru-Vân Kiều",
    "ethnicGroup": "Bru – Vân Kiều",
    "languageFamily": "Nam Á (Môn – Khơ-me)",
    "category": "Di sản & Tri thức",
    "location": "Tầng 2 · Tòa Trống Đồng · Môn – Khơ-me Trường Sơn – Tây Nguyên",
    "material": "Nan tre, giang và mây rừng đan hai lớp chắc chắn",
    "eraOrYear": "Nông cụ bảo quản hạt giống truyền thống Quảng Bình – Quảng Trị",
    "shortNote": "Giỏ đựng thóc giống của người Bru-Vân Kiều",
    "description": "Giỏ đựng thóc giống của người Bru-Vân Kiều",
    "culturalMeaning": "Thể hiện sự trân trọng hạt giống và hồn lúa trong văn hóa canh tác nương rẫy của cư dân Trường Sơn.",
    "image": "/images/vme-artifacts/gio-thoc-bru-van-kieu.jpg",
    "galleryImages": [
      "/images/vme-artifacts/gio-thoc-bru-van-kieu.jpg"
    ],
    "fullContent": [
      "Người Bru-Vân Kiều là một trong những tộc người cư trú lâu đời ở khu vực Trường Sơn, tập trung ở các tỉnh Quảng Trị, Quảng Bình và Thừa Thiên - Huế. Họ sống dựa chủ yếu vào canh tác nương rẫy với lúa là cây trồng chính. Phương pháp trồng trọt là “phát, đốt, chọc, trỉa” (phát rừng, đốt cây đã khô, chọc lỗ, gieo hạt) với các nông cụ thô sơ như rìu, dao quắm, gậy chọc lỗ, giỏ đựng thóc giống...",
      "Giỏ đựng thóc giống của người Bru-Vân Kiều",
      "Sưu tầm năm 1996 tại thôn Tà Rùng, xã Húc, Hướng Hóa, Quảng Trị",
      "Cao: 18cm, ĐK: 18,5cm",
      "Mã: 1996.34.70",
      "Giỏ đựng thóc giống (saro) là loại giỏ nhỏ, hình trụ, cao khoảng 18cm, được đan bằng nan cật của cây lùng (ralung) với kỹ thuật lóng mốt. Miệng giỏ tròn, được cạp và tết cầu kỳ bằng dây mây. Đế giỏ thấp, hình vuông với các cạnh là loại mây to được uốn võng vào phía trong. Người ta kết dây mây tạo thành hình tam giác cân ở bốn góc để vừa gắn chặt đế với thân giỏ, vừa tạo đồ án trang trí khá đẹp mắt. Quai đeo duy nhất được tết từ dây mây rồi luồn cố định vào khe giữa đế giỏ và đáy giỏ.",
      "Giỏ đựng thóc giống là một trong những sản phẩm đan lát của nam giới Bru-Vân Kiều. Đôi khi, người ta dùng nó để đựng thuốc, trầu khi tiếp khách song chủ yếu phụ nữ Bru-Vân Kiều sử dụng loại giỏ này để đựng thóc giống khi gieo hạt trên nương. Họ quàng quai giỏ chéo qua vai, để giỏ ở tầm ngang hông sao cho vừa tầm tay lấy thóc giống tra vào các lỗ trên đất.",
      "Chiếc giỏ này do ông Hồ Văn Đì (người Vân Kiều ở thôn Tà Rùng, xã Húc, huyện Hướng Hóa, tỉnh Quảng Trị) đan năm 1992 rồi bán lại cho gia đình bà Hồ Thị Mun. Bà Mun đã mua và sử dụng đến ngày 31/7/1996 thì bán lại cho Bảo tàng Dân tộc học Việt Nam. Hiện nay, chiếc gùi đang được lưu giữ tại kho bảo quản của Bảo tàng."
    ],
    "sourceUrl": "https://vme.org.vn/vi/p/gio-dung-thoc-giong-cua-nguoi-bru-van-kieu-52066.html",
    "authorCredit": "Người viết: Vũ Phương Nga | Ảnh: BTDTHVN"
  },
  {
    "id": "mu-be-gai-dao-do",
    "catalogCode": "VME-CFT-15",
    "name": "Mũ đội đầu của bé gái Dao Đỏ",
    "ethnicGroup": "Dao Đỏ",
    "languageFamily": "Hmông – Dao",
    "category": "Trang phục & Đan lát",
    "location": "Tầng 1 · Tòa Trống Đồng · Không gian Hmông – Dao",
    "material": "Vải chàm, vải đỏ, chỉ thêu màu, hạt cườm và tua len đỏ",
    "eraOrYear": "Trang phục trẻ em truyền thống vùng cao phía Bắc",
    "shortNote": "Mũ bé gái",
    "description": "Mũ bé gái",
    "culturalMeaning": "Vừa giữ ấm vùng núi cao vừa gửi gắm mong ước che chở, bình an cho bé gái từ thuở ấu thơ.",
    "image": "/images/vme-artifacts/mu-be-gai-dao-do.jpg",
    "galleryImages": [
      "/images/vme-artifacts/mu-be-gai-dao-do.jpg"
    ],
    "fullContent": [
      "Người Dao Đỏ sinh sống chủ yếu ở miền núi phía Bắc. Đây là một trong những tộc người có bộ trang phục đặc sắc, trong đó có mũ đội đầu của trẻ em, thể hiện bản sắc văn hóa tộc người rõ nét. Giới tính của đứa trẻ Dao Đỏ cũng được phân biệt qua cách trang trí mũ nên mũ của bé gái và bé trai không giống nhau. Trong đó, mũ đội đầu của bé gái mang một ý nghĩa đặc biệt: ngoài là điểm nhấn của bộ trang phục trẻ em gái, nó còn thể hiện sự quan tâm, chăm sóc của cộng đồng người Dao Đỏ dành cho thế hệ tương lai.",
      "Mũ bé gái",
      "Sưu tầm năm 1999 tại xã Tả Phìn, huyện Sa Pa, tỉnh Lào Cai",
      "Mã: 99.4.2",
      "Mũ bé gái được làm bằng vải sợi bông nhuộm chàm, cắt may thành múi vải trên đó thêu nhiều hoa văn hình hoa (tầm xồng), thần sấm (bọ ông), đính thêm những hạt ý dĩ màu trắng ghép lại thành hình hoa, các hạt cườm bằng bạc được ghép thành hình quả núi. Chóp mũ đính các vật được tin là kỵ ma như đồng tiền xu, quả chuông bạc, túi hạt thảo quả, lá gianh, chùm tua sợi màu đỏ. Hình dáng mũ thường có dạng tròn, ôm sát đầu và có quai mũ bằng hạt cườm.",
      "Khi mới sinh, bé gái thường được các bà tặng những chiếc mũ xinh xắn, sặc sỡ với mong muốn đứa trẻ sẽ khỏe mạnh, nhanh lớn. Theo quan niệm dân gian, mũ trẻ em vừa có chức năng bảo vệ đầu, chống lạnh, chống lại các tác động vật lý, vừa có tác dụng phòng trừ tà ma.",
      "Hiện nay, mũ đội đầu vẫn đang được các bé gái Dao Đỏ sử dụng phổ biến. Mũ bé gái Dao Đỏ hiện đang lưu giữ tại kho bảo quản của Bảo tàng Dân tộc học Việt Nam. Mũ này được dùng cho bé gái khoảng 4 - 5 tuổi và được Bảo tàng Dân tộc học Việt Nam sưu tầm năm 1999 tại xã Tả Phìn, huyện Sa Pa, tỉnh Lào Cai."
    ],
    "sourceUrl": "https://vme.org.vn/vi/p/mu-doi-dau-cua-be-gai-dao-do-22700.html",
    "authorCredit": "Người viết: Võ Thị Mai Phương | Ảnh: BTDTHVN"
  },
  {
    "id": "gui-ba-ngan-gie-trieng",
    "catalogCode": "VME-CFT-16",
    "name": "Gùi ba ngăn của người Gié-Triêng",
    "ethnicGroup": "Gié-Triêng",
    "languageFamily": "Nam Á (Môn – Khơ-me)",
    "category": "Trang phục & Đan lát",
    "location": "Tầng 2 · Tòa Trống Đồng · Môn – Khơ-me Trường Sơn – Tây Nguyên",
    "material": "Nan lồ ô, mây song và đế gỗ",
    "eraOrYear": "Đồ đan lát thủ công Tây Nguyên",
    "shortNote": "Gùi ba ngăn của người Gié-Triêng",
    "description": "Gùi ba ngăn của người Gié-Triêng",
    "culturalMeaning": "Minh chứng cho tư duy thiết kế tiện dụng và kỹ thuật đan nan tinh xảo của người Gié-Triêng.",
    "image": "/images/vme-artifacts/gui-ba-ngan-gie-trieng.jpg",
    "galleryImages": [
      "/images/vme-artifacts/gui-ba-ngan-gie-trieng.jpg",
      "/images/vme-artifacts/gui-ba-ngan-gie-trieng-2.jpg"
    ],
    "fullContent": [
      "Người Gié-Triêng là một trong sáu dân tộc thiểu số sinh sống lâu đời ở tỉnh Kon Tum. Để thích nghi với địa hình cư trú chủ yếu là núi cao, người Gié-Triêng thường sử dụng phương thức vận chuyển chính là đeo, vác, cõng, xách, kéo, đi bộ; theo đó, gùi là một trong những phương tiện vận chuyển phổ biến nhất.",
      "Gùi ba ngăn của người Gié-Triêng",
      "Sưu tầm năm 1996 tại làng Đắk Vel, xã Đắk Péc, huyện Đắk Glei, tỉnh Kon Tum",
      "Mã: 1996.12.54",
      "Kniếc là kiểu gùi ba ngăn khá độc đáo, mỗi ngăn là một hình trụ bầu dục có cạnh phía trong thấp hơn cạnh ngoài 4-5cm. Ngăn giữa rộng và cao gần gấp đôi hai ngăn ở hai bên. Các ngăn được ghép với nhau tạo độ khum ôm vào lưng người đeo. Người ta dùng 4 thanh tre nẹp dọc các ngăn gùi và chừa một đoạn ngắn bên dưới làm chân gùi. Quai gùi to bản nối ngăn giữa với hai ngăn hai bên, có thể được đáp thêm miếng da thú ở bên trên.",
      "Gùi được đan từ nan tre; các phần miệng, đáy, quai gùi đều được nẹp bằng dây mây vừa bền chắc, vừa tăng độ dẻo dai khi sử dụng. Kỹ thuật đan chủ yếu là lóng đôi, riêng phần miệng gùi được đan bằng kỹ thuật lóng mốt. Kỹ thuật đan lóng 3 kết hợp với lóng mốt được sử dụng để tạo trang trí ở phần thân của ngăn giữa và phía dưới miệng của hai ngăn hai bên.",
      "Chiếc gùi này do ông A Át ở làng Đắk Vel, xã Đắk Péc, huyện Đắk Glei, tỉnh Kon Tum làm năm 1985. Trước kia, gùi là vật dùng cần thiết và phổ biến. Đàn ông Gié-Triêng đan gùi để dùng khi đi rừng hoặc đi xa. Họ đựng các vật dụng cần thiết như cơm, gạo, ống điếu, thuốc lá, gia vị, ống tên, đồ đánh lửa, dụng cụ dẫn lửa... Hiện nay, nhiều loại đồ đựng hiện đại được sản xuất hàng loạt nên giới trẻ Gié-Triêng ít dùng gùi và không còn biết đan gùi. Những chiếc gùi như thế này đang dần bị quên lãng.",
      "Chiếc gùi hiện đang được lưu giữ tại kho bảo quản của Bảo tàng Dân tộc học Việt Nam."
    ],
    "sourceUrl": "https://vme.org.vn/vi/p/gui-ba-ngan-cua-nguoi-gie-trieng-55912.html",
    "authorCredit": "Người viết: Vũ Phương Nga | Ảnh: BTDTHVN"
  },
  {
    "id": "tau-thuoc-brau",
    "catalogCode": "VME-TOL-17",
    "name": "Tẩu thuốc của người Brâu",
    "ethnicGroup": "Brâu",
    "languageFamily": "Nam Á (Môn – Khơ-me)",
    "category": "Di sản & Tri thức",
    "location": "Tầng 2 · Tòa Trống Đồng · Môn – Khơ-me Trường Sơn – Tây Nguyên",
    "material": "Gỗ rừng hoặc rễ tre chạm khắc thủ công, cần hút bằng trúc mảnh",
    "eraOrYear": "Đồ dùng sinh hoạt truyền thống vùng ngã ba Đông Dương (Kon Tum)",
    "shortNote": "Tẩu thuốc của người Brâu",
    "description": "Tẩu thuốc của người Brâu",
    "culturalMeaning": "Phản ánh nếp sinh hoạt cộng đồng bên bếp lửa nhà sàn của dân tộc Brâu — một trong những dân tộc ít người nhất Việt Nam.",
    "image": "/images/vme-artifacts/tau-thuoc-brau.jpg",
    "galleryImages": [
      "/images/vme-artifacts/tau-thuoc-brau.jpg"
    ],
    "fullContent": [
      "Người Brâu là một trong 7 dân tộc thiểu số ở Kon Tum với kho tàng văn hóa phong phú và đa dạng. Trong đó, không thể không kể đến những giá trị đặc trưng của ẩm thực Brâu mà một trong những điểm nhấn là chiếc tẩu thuốc (kook).",
      "Tẩu thuốc của người Brâu",
      "Sưu tầm năm 1996 tại Đắk Mế, Pà Y, Ngọc Hồi, Kon Tum",
      "Mã: 1996.12.272",
      "Tẩu thuốc (kook) gồm nõ, thân và ống hút. Nõ và thân tẩu là một khối liền được nặn từ đất sét rồi nung. Miệng nõ loe tròn, lòng rộng để đựng thuốc (một loại thuốc lá được người Brâu trồng trên rẫy). Thân tẩu lượn cong nhẹ và được trang trí hoa văn khá tinh tế bằng các vòng gờ nổi hoặc chìm cùng với đai hoa văn hình chấm và khía vốn được tạo ra trước khi nung. Ống hút là một đoạn ống le nhỏ, dài gần bằng thân tẩu, được gắn khít với lỗ thông ở phần cuối thân tẩu. Tại đây, người ta quấn một đai kim loại mỏng màu trắng sáng và một đai dây đồng nhỏ xung quanh nhằm cố định phần kết nối giữa ống hút và thân tẩu, bảo vệ ống tẩu khỏi nứt vỡ, đồng thời cũng để trang trí.",
      "Trước đây, cả nam và nữ Brâu đều hút thuốc bằng tẩu. Loại tẩu được giới thiệu ở Bảo tàng do người Brâu ở Lào chế tác, được bà An ở thôn Đắk Mế (xã Pờ Y, huyện Ngọc Hồi, tỉnh Kon Tum) đổi bằng một chiếc váy mới từ năm 1996. Ngày nay, trong xã hội Brâu, tập quán hút thuốc bằng tẩu chỉ còn thấy ở những người già."
    ],
    "sourceUrl": "https://vme.org.vn/vi/p/tau-thuoc-cua-nguoi-brau-20161.html",
    "authorCredit": "Người viết: Vũ Phương Nga | Ảnh: BTDTHVN"
  }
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
    "id": "scan-la-buong",
    "artifactId": "sach-la-buong",
    "label": "Sách lá buông (Khơ-me)",
    "confidence": "98.9%",
    "bboxLabel": "VME-ARM-01 · SÁCH LÁ BUÔNG",
    "image": "/images/vme-artifacts/sach-la-buong.jpg",
    "galleryNote": "Tòa Trống Đồng · Tầng 2 · Không gian Chăm, Hoa, Khơ-me"
  },
  {
    "id": "scan-paranung",
    "artifactId": "trong-paranung",
    "label": "Trống Paranưng (Chăm)",
    "confidence": "98.6%",
    "bboxLabel": "VME-MUS-03 · TRỐNG PARANƯNG",
    "image": "/images/vme-artifacts/trong-paranung.jpg",
    "galleryNote": "Tòa Trống Đồng · Tầng 2 · Không gian Chăm, Hoa, Khơ-me"
  },
  {
    "id": "scan-bu-nhin",
    "artifactId": "bu-nhin-bana",
    "label": "Bù nhìn hình vượn (Ba-na)",
    "confidence": "97.4%",
    "bboxLabel": "VME-FOLK-07 · BÙ NHÌN BA-NA",
    "image": "/images/vme-artifacts/bu-nhin-bana.jpg",
    "galleryNote": "Tầng 2 · Môn – Khơ-me Trường Sơn – Tây Nguyên"
  },
  {
    "id": "scan-gui-ede",
    "artifactId": "gui-so-tieng-ede",
    "label": "Gùi có nắp Sơ-tiêng (Ê-đê)",
    "confidence": "98.2%",
    "bboxLabel": "VME-CFT-05 · GÙI SƠ-TIÊNG",
    "image": "/images/vme-artifacts/gui-so-tieng-ede.jpg",
    "galleryNote": "Tòa Trống Đồng · Tầng 2 · Không gian Nam Đảo"
  }
];

export const CHATBOT_QUICK_PROMPTS: ChatbotQuickPrompt[] = [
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
    label: 'Giá vé & Giờ mở cửa',
    prompt: 'Bảo tàng mở cửa mấy giờ và giá vé cho sinh viên là bao nhiêu?',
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
    text: 'Xin chào quý khách! Tôi là trợ lý hỗ trợ tham quan của Bảo tàng Dân tộc học Việt Nam. Quý khách có thể gõ câu hỏi, nhấn nút Micro để nói (Việt / Anh / Pháp), hoặc gửi ảnh hiện vật để tìm hiểu thêm.',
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
