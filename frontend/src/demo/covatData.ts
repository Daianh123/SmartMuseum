export type AntiqueCategoryId =
  | 'bao-vat-quoc-gia'
  | 'co-vat-viet-nam'
  | 'co-vat-nuoc-ngoai'
  | 'dau-gia-co-vat';

export interface AntiqueCategoryMeta {
  id: AntiqueCategoryId;
  label: string;
  shortCode: string;
  description: string;
}

export interface AntiqueArticleEntry {
  id: string;
  categoryId: AntiqueCategoryId;
  title: string;
  subtitle: string;
  period: string;
  material: string;
  locationOrHouse: string;
  image: string;
  imageAlt: string;
  summary: string;
  details: string[];
  highlights: string[];
  sourceLabel: string;
  sourceUrl: string;
  tags: string[];
}

export const ANTIQUE_CATEGORIES: AntiqueCategoryMeta[] = [
  {
    id: 'bao-vat-quoc-gia',
    label: 'Bảo vật Quốc gia',
    shortCode: 'NATIONAL TREASURES',
    description:
      'Tổng hợp những hiện vật độc bản, có giá trị đặc biệt tiêu biểu về lịch sử, văn hóa và mỹ thuật đã được Thủ tướng Chính phủ công nhận là Bảo vật Quốc gia.',
  },
  {
    id: 'co-vat-viet-nam',
    label: 'Cổ vật Việt Nam',
    shortCode: 'VIETNAMESE ANTIQUES',
    description:
      'Hệ thống tư liệu phân loại cổ vật Việt Nam theo chất liệu (đá, đồng, gốm sứ, gỗ, tiền cổ) xuyên suốt từ văn hóa Phùng Nguyên, Đông Sơn đến các triều đại Lý, Trần, Lê, Nguyễn.',
  },
  {
    id: 'co-vat-nuoc-ngoai',
    label: 'Cổ vật nước ngoài',
    shortCode: 'OVERSEAS & INTERNATIONAL',
    description:
      'Khám phá các bộ sưu tập cổ vật quốc tế, triển lãm chuyên đề gốm sứ Đông Nam Á tại Bảo tàng Quốc gia Tokyo, Bảo tàng Guimet (Pháp) và hành trình bảo tồn di sản Việt ở nước ngoài.',
  },
  {
    id: 'dau-gia-co-vat',
    label: 'Đấu giá Cổ vật',
    shortCode: 'ANTIQUE AUCTIONS',
    description:
      'Cập nhật thông tin về các sàn đấu giá danh tiếng (Christie’s, Sotheby’s, Bonhams, Phillips, China Guardian), cổ vật tàu đắm Hội An và kinh nghiệm tra cứu catalogue định giá.',
  },
];

export const ANTIQUE_ARTICLES: AntiqueArticleEntry[] = [
  // 1. BẢO VẬT QUỐC GIA (4)
  {
    id: 'trong-dong-hoang-ha',
    categoryId: 'bao-vat-quoc-gia',
    title: 'Trống đồng Hoàng Hạ',
    subtitle: 'Kiệt tác trống đồng Đông Sơn loại I Heger có hoa văn đặc sắc',
    period: 'Văn hóa Đông Sơn (~2.500 năm BP)',
    material: 'Hợp kim đồng thau đúc nguyên khối',
    locationOrHouse: 'Bảo tàng Lịch sử Quốc gia (Hà Nội)',
    image: '/images/covat/trong-dong-hoang-ha.jpg',
    imageAlt: 'Trống đồng Hoàng Hạ văn hóa Đông Sơn với hoa văn ngôi sao và chim Lạc trên mặt trống',
    summary:
      'Phát hiện tại làng Hoàng Hạ (Phú Xuyên, Hà Nội) năm 1937, nổi tiếng với mặt trống chạm khắc hình ngôi sao 16 cánh, người hóa trang lông chim và thuyền chiến.',
    details: [
      'Trống đồng Hoàng Hạ là một trong những tiêu bản đẹp và nguyên vẹn bậc nhất thuộc nhóm trống đồng Đông Sơn sớm (loại I Heger), cùng hàng với Trống đồng Ngọc Lũ và Cổ Loa.',
      'Mặt trống trang trí ngôi sao nổi 16 cánh ở chính giữa, bao quanh bởi các vành hoa văn hình học, cảnh sinh hoạt cộng đồng, giã gạo, nhảy múa hóa trang lông chim và băng chim Lạc bay ngược chiều kim đồng hồ.',
      'Hiện vật minh chứng trình độ luyện kim và tư duy tạo hình đỉnh cao của cư dân Lạc Việt thời kỳ dựng nước Văn Lang – Âu Lạc.',
    ],
    highlights: [
      'Đường kính mặt trống ~79 cm, chiều cao ~61,5 cm.',
      'Thân trống thể hiện hình tượng thuyền chiến và chiến binh cầm vũ khí.',
      'Được Thủ tướng Chính phủ công nhận là Bảo vật Quốc gia.',
    ],
    sourceLabel: 'Chuyên mục Bảo vật Quốc gia — covatvietnam.info',
    sourceUrl: 'http://www.covatvietnam.info/',
    tags: ['Đông Sơn', 'Trống đồng', 'Bảo vật Quốc gia', 'Đồ đồng'],
  },
  {
    id: 'thap-dong-dao-thinh',
    categoryId: 'bao-vat-quoc-gia',
    title: 'Thạp đồng Đào Thịnh',
    subtitle: 'Bảo vật Đông Sơn với tượng giao hợp trên nắp mang tín ngưỡng phồn thực',
    period: 'Văn hóa Đông Sơn (thế kỷ III – I TCN)',
    material: 'Hợp kim đồng đúc khuôn nhiều mang',
    locationOrHouse: 'Bảo tàng Lịch sử Quốc gia (phát hiện tại Yên Bái)',
    image: '/images/covat/thap-dong-dao-thinh.jpg',
    imageAlt: 'Thạp đồng Đào Thịnh văn hóa Đông Sơn với nắp gắn 4 cặp tượng giao hợp',
    summary:
      'Thạp đồng cỡ lớn (cao 98 cm) chứa thạp nhỏ bên trong, thân khắc hoa văn thuyền chiến và mặt trời, nắp gắn 4 cặp tượng nam nữ thể hiện ước vọng sinh sôi.',
    details: [
      'Thạp đồng Đào Thịnh được phát hiện năm 1960 bên bờ sông Hồng (huyện Trấn Yên, tỉnh Yên Bái), là chiếc thạp đồng Đông Sơn có kích thước lớn nhất được tìm thấy từ trước đến nay.',
      'Đặc điểm độc đáo nhất nằm trên nắp thạp với 4 khối tượng tròn khắc họa đôi nam nữ đang giao phối, phản ánh sâu sắc tín ngưỡng phồn thực cầu mùa màng bội thu và sự sinh sôi nảy nở của cư dân nông nghiệp lúa nước.',
      'Thân thạp chia nhiều vành hoa văn tinh xảo: người chèo thuyền, chim Lạc, hươu nai và họa tiết vòng tròn đồng tâm tiếp tuyến.',
    ],
    highlights: [
      'Chiều cao gần 1 mét, đường kính miệng ~61 cm.',
      'Kỹ thuật đúc đồng ghép khối chuẩn xác của nghệ nhân Đông Sơn.',
      'Được công nhận Bảo vật Quốc gia đợt đầu tiên (năm 2012).',
    ],
    sourceLabel: 'Chuyên mục Bảo vật Quốc gia — covatvietnam.info',
    sourceUrl: 'http://www.covatvietnam.info/',
    tags: ['Thạp đồng', 'Yên Bái', 'Phồn thực', 'Đông Sơn'],
  },
  {
    id: 'binh-ty-ba-hoa-lam-thien-nga',
    categoryId: 'bao-vat-quoc-gia',
    title: 'Bình gốm hoa lam vẽ thiên nga (Chu Đậu)',
    subtitle: 'Hiện vật độc bản khai quật từ con tàu cổ đắm vùng biển Cù Lao Chàm',
    period: 'Thời Lê sơ (cuối thế kỷ XV)',
    material: 'Gốm men trắng vẽ lam cobalt',
    locationOrHouse: 'Bảo tàng Lịch sử Quốc gia',
    image: '/images/covat/binh-ty-ba-hoa-lam-thien-nga.jpg',
    imageAlt: 'Bình gốm hoa lam vẽ thiên nga Chu Đậu thế kỷ XV khai quật từ tàu cổ Cù Lao Chàm',
    summary:
      'Chiếc bình cao hơn 54 cm trang trí hoa sen, lá đề, băng mây và cặp thiên nga bơi trên sóng nước bằng nét bút phóng khoáng, minh chứng thời hoàng kim gốm xuất khẩu Chu Đậu.',
    details: [
      'Bình được vớt từ di tích tàu đắm Cù Lao Chàm (Quảng Nam) mang theo hàng trăm nghìn sản phẩm gốm Chu Đậu đang trên đường xuất khẩu ra thị trường quốc tế thế kỷ XV.',
      'Trên nền men trắng ngà mịn màng, nghệ nhân dùng mực cobalt nhập ngoại vẽ đề tài thiên nga giữa đầm sen – đề tài vừa mang mỹ cảm Á Đông vừa đáp ứng thị hiếu khách hàng thương mại đường biển.',
      'Cổ bình thon cao, vai nở vững chãi, chân đế có vành cánh sen tạo tỉ lệ cân đối bậc nhất trong dòng gốm hoa lam Việt Nam.',
    ],
    highlights: [
      'Hiện vật gốm tàu đắm nguyên vẹn, nét vẽ thủ công tinh mỹ.',
      'Khẳng định vị thế của gốm Chu Đậu (Hải Dương) trên Con đường Tơ lụa trên biển.',
      'Bảo vật Quốc gia gắn với khảo cổ học dưới nước Việt Nam.',
    ],
    sourceLabel: 'Chuyên mục Bảo vật Quốc gia — covatvietnam.info',
    sourceUrl: 'http://www.covatvietnam.info/',
    tags: ['Gốm Chu Đậu', 'Hoa lam', 'Cù Lao Chàm', 'Tàu đắm'],
  },
  {
    id: 'bia-sung-thien-dien-linh-rong-da',
    categoryId: 'bao-vat-quoc-gia',
    title: 'Bia Sùng Thiện Diên Linh & Rồng đá thành bậc',
    subtitle: 'Chuẩn mực điêu khắc đá cung đình và văn bia thời Lý – Lê Trung Hưng',
    period: 'Thời Lý (1121) – Lê Trung Hưng (thế kỷ XVII)',
    material: 'Đá xanh nguyên khối chạm khắc tinh xảo',
    locationOrHouse: 'Chùa Long Đọi Sơn (Hà Nam) & Đền Thượng Cổ Loa (Hà Nội)',
    image: '/images/covat/bia-sung-thien-dien-linh-rong-da.jpg',
    imageAlt: 'Văn bia đá thời Lý và tượng rồng đá thành bậc chạm khắc tinh xảo',
    summary:
      'Đại diện cho truyền thống điêu khắc đá Việt Nam từ bia tháp thời Lý do Thái úy Lý Thường Kiệt chủ trì dựng đến đôi rồng đá uốn lượn uy nghi tại Cổ Loa và đền thờ Lê Văn Thịnh.',
    details: [
      'Bia Sùng Thiện Diên Linh dựng năm 1121 tại chùa Long Đọi Sơn mang bài minh ca ngợi công đức vua Lý Nhân Tông, trang trí hoa văn rồng cuộn trong lá đề và sóng nước mềm mại đặc trưng mỹ thuật Lý.',
      'Bên cạnh văn bia, các tác phẩm rồng đá thời Lý (như rồng đá đền thờ Trạng nguyên Lê Văn Thịnh ở Bắc Ninh) và cặp rồng đá thành bậc Đền Thượng Cổ Loa (thời Lê Trung Hưng) thể hiện sự chuyển biến phong cách tạo hình linh vật qua các vương triều.',
      'Các hiện vật đá này là tư liệu sử học gốc giúp giới nghiên cứu đối chiếu niên đại, trang phục và kỹ thuật tạc tượng truyền thống.',
    ],
    highlights: [
      'Hoa văn rồng thời Lý thanh thoát với thân uốn hình sin và mào lửa.',
      'Lưu giữ trực tiếp tại di tích gốc hoặc các bảo tàng trung ương.',
      'Giá trị kép về văn khắc Hán Nôm và điêu khắc kiến trúc cổ.',
    ],
    sourceLabel: 'Chuyên mục Bảo vật Quốc gia — covatvietnam.info',
    sourceUrl: 'http://www.covatvietnam.info/',
    tags: ['Rồng đá', 'Văn bia', 'Thời Lý', 'Điêu khắc đá'],
  },

  // 2. CỔ VẬT VIỆT NAM (4)
  {
    id: 'co-vat-da-phung-nguyen',
    categoryId: 'co-vat-viet-nam',
    title: 'Đồ đá & Trang sức Thời Tiền sử – Phùng Nguyên',
    subtitle: 'Rìu bôn tứ giác, vòng tay đá và nha chương mở đầu thời đại Kim khí',
    period: 'Tiền sử – Văn hóa Phùng Nguyên (~4.000 năm BP)',
    material: 'Đá ngọc (nephrite), đá phiến mài nhẵn toàn thân',
    locationOrHouse: 'Các di chỉ lưu vực sông Hồng & sưu tập trong nước',
    image: '/images/covat/co-vat-da-phung-nguyen.jpg',
    imageAlt: 'Đồ đá mài nhẵn và vòng tay đá ngọc văn hóa Phùng Nguyên trưng bày trong tủ kính',
    summary:
      'Tập hợp công cụ lao động và đồ trang sức bằng đá được ghè đẽo, cưa, khoan, tiện và đánh bóng công phu, đặt nền móng cho văn minh Đông Sơn.',
    details: [
      'Từ đồ đá cũ đến hậu kỳ đồ đá mới và sơ kỳ kim khí (văn hóa Phùng Nguyên), kỹ thuật chế tác đá tại Việt Nam đạt độ tinh xảo vượt bậc với rìu, bôn có vai, đục và mũi lao mài nhẵn sắc cạnh.',
      'Đáng chú ý nhất là dòng trang sức bằng đá ngọc như vòng tay mặt cắt chữ T, chữ L, khuyên tai hai đầu thú, hạt chuỗi khoan lỗ chính tâm — thể hiện sự phân công lao động chuyên môn hóa và đời sống thẩm mỹ sớm.',
      'Trong các triều đại phong kiến sau này, chất liệu đá tiếp tục phát triển rực rỡ sang tượng linh vật, thành bậc cung điện và bia ký.',
    ],
    highlights: [
      'Kỹ thuật khoan tách lõi và mài bóng đá cứng đạt độ chính xác cao.',
      'Dấu mốc chuyển tiếp từ văn hóa Đá mới sang thời đại Đồng thau.',
      'Tiêu biểu cho mỹ thuật tạo hình tối giản mà cân đối của người Việt cổ.',
    ],
    sourceLabel: 'Chuyên mục Cổ vật Việt Nam — covatvietnam.info',
    sourceUrl: 'http://www.covatvietnam.info/',
    tags: ['Đồ đá', 'Phùng Nguyên', 'Tiền sử', 'Trang sức đá'],
  },
  {
    id: 'co-vat-dong-son-sa-huynh-oc-eo',
    categoryId: 'co-vat-viet-nam',
    title: 'Đồ đồng Đông Sơn & Di vật Sa Huỳnh – Óc Eo',
    subtitle: 'Ba trung tâm văn minh cổ lớn: Trống, thạp, dao găm, chuông và tượng đồng',
    period: 'Thế kỷ VII TCN – Thế kỷ VII SCN',
    material: 'Đồng thau pha thiếc, chì theo tỷ lệ chuẩn',
    locationOrHouse: 'Bắc Bộ (Đông Sơn) · Miền Trung (Sa Huỳnh) · Nam Bộ (Óc Eo)',
    image: '/images/covat/co-vat-dong-son-sa-huynh-oc-eo.jpg',
    imageAlt: 'Dao găm đồng và hiện vật kim khí văn hóa Đông Sơn trưng bày tại bảo tàng',
    summary:
      'Phản ánh kỹ nghệ luyện kim bản địa rực rỡ qua trống đồng, thố, ấm, chuông, chân đèn, vũ khí cán tượng người và giao lưu thương mại cổ đại.',
    details: [
      'Đồ đồng Đông Sơn ở miền Bắc nổi bật với trống đồng, thạp đồng, dao găm cán tạc hình phụ nữ/chiến binh, qua, giáo và khóa thắt lưng trang trí hoa văn khắc chìm dày đặc.',
      'Song song đó, văn hóa Sa Huỳnh ở miền Trung và Óc Eo ở đồng bằng sông Cửu Long bổ sung bức tranh đa dạng về khuyên tai ba mấu, đồ trang sức vàng/thủy tinh và tượng thần bằng đồng mang dấu ấn giao thương Ấn Độ Dương.',
      'Hệ thống đồ đồng tiếp tục được kế thừa sang các triều đại Lý, Trần, Lê, Nguyễn qua đỉnh đồng, lư hương, chuông chùa và ấn triện.',
    ],
    highlights: [
      'Kỹ thuật đúc đồng sáp chảy và khuôn nhiều mang độc đáo.',
      'Hoa văn mô tả sinh hoạt nông nghiệp, lễ hội và quan niệm vũ trụ.',
      'Kết nối di sản khảo cổ ba miền Bắc – Trung – Nam.',
    ],
    sourceLabel: 'Chuyên mục Cổ vật Việt Nam — covatvietnam.info',
    sourceUrl: 'http://www.covatvietnam.info/',
    tags: ['Đồ đồng', 'Đông Sơn', 'Sa Huỳnh', 'Óc Eo'],
  },
  {
    id: 'gom-men-ngoc-hoa-nau-ly-tran',
    categoryId: 'co-vat-viet-nam',
    title: 'Gốm men ngọc & Gốm hoa nâu thời Lý – Trần',
    subtitle: 'Thời đại hoàng kim của gốm sứ Đại Việt thuần Việt',
    period: 'Thế kỷ XI – XIV (Triều Lý – Trần)',
    material: 'Đất sét trắng tinh lọc, men tro thực vật, màu oxit sắt nâu',
    locationOrHouse: 'Thăng Long, Thiên Trường & các bảo tàng trong nước',
    image: '/images/covat/gom-men-ngoc-hoa-nau-ly-tran.jpg',
    imageAlt: 'Hiện vật gốm men thời Lý – Trần tại Bảo tàng Lịch sử Quốc gia Việt Nam',
    summary:
      'Hai dòng gốm đỉnh cao mang bản sắc riêng của Đại Việt: gốm men ngọc thanh tao mang hơi hướng thiền vị và gốm hoa nâu khắc chìm tô nâu khỏe khoắn.',
    details: [
      'Gốm men ngọc (celadon) thời Lý – Trần có lớp men màu xanh ngọc bích trong trẻo, khắc chìm hoa sen, hoa cúc ẩn dưới lớp men dày mượt trên các dáng bát bồng, đĩa, ấm vòi ngắn.',
      'Gốm hoa nâu thời Trần sử dụng kỹ thuật khắc nét trực tiếp lên xương gốm mộc rồi tô nâu sắt hoặc nạo bỏ nền quanh hoa văn sen dây, voi, hổ, chim, võ sĩ — tạo tương phản mạnh mẽ đầy sức sống dân gian.',
      'Đây là nền tảng trực tiếp mở đường cho dòng gốm hoa lam xuất khẩu bùng nổ ở thế kỷ XV – XVI.',
    ],
    highlights: [
      'Thạp gốm hoa nâu thời Trần và bát bồng men ngọc là biểu tượng gốm cổ Việt.',
      'Trang trí hoa sen, cúc cách điệu gắn với văn hóa Phật giáo thời Lý – Trần.',
      'Được giới sưu tập trong và ngoài nước đặc biệt săn tìm.',
    ],
    sourceLabel: 'Chuyên mục Cổ vật Việt Nam — covatvietnam.info',
    sourceUrl: 'http://www.covatvietnam.info/',
    tags: ['Gốm Lý Trần', 'Gốm hoa nâu', 'Gốm men ngọc'],
  },
  {
    id: 'gom-chu-dau-bat-trang',
    categoryId: 'co-vat-viet-nam',
    title: 'Gốm hoa lam Chu Đậu & Gốm men rạn Bát Tràng',
    subtitle: 'Từ làng nghề đồng bằng Bắc Bộ vươn ra thị trường Á – Âu',
    period: 'Thế kỷ XV – XIX (Lê sơ – Mạc – Lê Trung Hưng – Nguyễn)',
    material: 'Gốm hoa lam vẽ cobalt, gốm men rạn đắp nổi tam thái',
    locationOrHouse: 'Chu Đậu (Hải Dương) · Bát Tràng (Hà Nội)',
    image: '/images/covat/gom-chu-dau-bat-trang.jpg',
    imageAlt: 'Lư hương gốm men rạn Bát Tràng đắp nổi rồng và đĩa gốm hoa lam Chu Đậu',
    summary:
      'Gốm Chu Đậu chinh phục thương nhân Nhật Bản, Đông Nam Á, Trung Đông; còn Bát Tràng ghi dấu với dòng gốm men rạn, chân đèn và lư hương khắc minh văn.',
    details: [
      'Gốm Chu Đậu (hưng thịnh thế kỷ XV–XVI) nổi tiếng với bình tỳ bà, đĩa cỡ lớn, hộp phấn vẽ lam và vẽ nhiều màu trên men; tiêu biểu là chiếc bình hoa lam có minh văn ghi năm Thái Hòa thứ 8 (1450) đang lưu tại Bảo tàng Topkapi Saray (Thổ Nhĩ Kỳ).',
      'Làng gốm Bát Tràng phát triển liên tục qua nhiều thế kỷ, sáng tạo dòng gốm men rạn độc đáo kết hợp kỹ thuật đắp nổi rồng phượng, tứ linh trên chân đèn, đỉnh hương phục vụ thờ tự và cung đình.',
      'Qua các bài nghiên cứu trên covatvietnam.info, độc giả có thể phân biệt rõ xương gốm, màu chàm lam và dấu vết chân đế giữa hai lò gốm lớn này.',
    ],
    highlights: [
      'Gốm xuất khẩu Chu Đậu có mặt tại hàng chục bảo tàng trên thế giới.',
      'Gốm Bát Tràng thế kỷ XVI–XVII lưu giữ nhiều minh văn ghi rõ tên nghệ nhân và niên đại.',
      'Minh chứng sức sống bền bỉ của nghề gốm thủ công Việt Nam.',
    ],
    sourceLabel: 'Chuyên mục Cổ vật Việt Nam — covatvietnam.info',
    sourceUrl: 'http://www.covatvietnam.info/',
    tags: ['Gốm Chu Đậu', 'Bát Tràng', 'Men rạn', 'Gốm cổ'],
  },

  // 3. CỔ VẬT NƯỚC NGOÀI (4)
  {
    id: 'gom-dong-nam-a-bao-tang-tokyo',
    categoryId: 'co-vat-nuoc-ngoai',
    title: 'Gốm sứ Đông Nam Á tại Bảo tàng Quốc gia Tokyo',
    subtitle: 'Chuyên đề gốm cổ Việt Nam, Thái Lan và Campuchia tại Phòng 12',
    period: 'Thế kỷ IX – XVI',
    material: 'Gốm men ngọc, gốm hoa nâu, gốm hoa lam xuất khẩu',
    locationOrHouse: 'Bảo tàng Quốc gia Tokyo (Tokyo National Museum, Nhật Bản)',
    image: '/images/covat/gom-dong-nam-a-bao-tang-tokyo.jpg',
    imageAlt: 'Hiện vật gốm cổ Việt Nam thế kỷ XIII–XIV trưng bày tại Bảo tàng Quốc gia Tokyo, Nhật Bản',
    summary:
      'Giới thiệu sưu tập gốm cổ Đông Nam Á trưng bày thường xuyên tại Nhật Bản, trong đó gốm hoa lam và gốm trà đạo từ Việt Nam giữ vị trí đặc biệt.',
    details: [
      'Từ thế kỷ XV–XVII, thương nhân Nhật Bản theo dòng Châu Ấn Thuyền rất ưa chuộng gốm Việt Nam (thường gọi là An Nam đồ) dùng làm trà cụ trong nghi thức Trà đạo và đồ gia dụng cao cấp.',
      'Tại Bảo tàng Quốc gia Tokyo, các hiện vật gốm Việt Nam sản xuất từ thế kỷ IX đến XVI được đặt cạnh gốm Sawankhalok (Thái Lan) và gốm Angkor (Campuchia), giúp người xem đối chiếu kỹ thuật nung lò và giao lưu mỹ thuật khu vực.',
      'Nhiều hiện vật gốm men ngọc, gốm vẽ lam Việt Nam được bảo tồn nguyên vẹn trong các gia tộc Nhật suốt nhiều trăm năm.',
    ],
    highlights: [
      'Trưng bày theo chuyên đề giao thương gốm sứ Đông Nam Á.',
      'Thể hiện ảnh hưởng của gốm Việt trong văn hóa Trà đạo Nhật Bản.',
      'Tài liệu đối chiếu quý cho các nhà nghiên cứu gốm cổ.',
    ],
    sourceLabel: 'Chuyên mục Cổ vật nước ngoài — covatvietnam.info',
    sourceUrl: 'http://www.covatvietnam.info/',
    tags: ['Tokyo', 'Gốm Đông Nam Á', 'Nhật Bản', 'Bảo tàng nước ngoài'],
  },
  {
    id: 'suu-tap-viet-nam-bao-tang-guimet',
    categoryId: 'co-vat-nuoc-ngoai',
    title: 'Kho báu Cổ vật Châu Á & Việt Nam tại Bảo tàng Guimet',
    subtitle: 'Hơn 5.000 hiện vật Champa, Đông Sơn, tượng Phật và gốm sứ Việt tại Paris',
    period: 'Từ văn hóa Đông Sơn đến triều Nguyễn',
    material: 'Đồng, điêu khắc sa thạch Champa, gốm men, sơn thếp',
    locationOrHouse: 'Musée National des Arts Asiatiques — Guimet (Paris, Pháp)',
    image: '/images/covat/suu-tap-viet-nam-bao-tang-guimet.jpg',
    imageAlt: 'Không gian trưng bày nghệ thuật châu Á bên trong Bảo tàng Quốc gia Guimet, Paris',
    summary:
      'Bảo tàng Nghệ thuật Châu Á Guimet là một trong những nơi lưu giữ bộ sưu tập cổ vật Việt Nam phong phú nhất ngoài lãnh thổ Việt Nam, nổi bật với điêu khắc Champa và triển lãm "Rồng bay".',
    details: [
      'Với khoảng 5.000 hiện vật liên quan đến Việt Nam, Bảo tàng Guimet sở hữu những tiêu bản quý hiếm từ trống đồng, thạp đồng đến bộ sưu tập điêu khắc đá Champa và gốm sứ Lý – Trần – Lê.',
      'Năm 2014, nhân Năm Việt Nam tại Pháp, bảo tàng trong nước đã phối hợp với Guimet tổ chức triển lãm chuyên đề "Rồng bay — Nghệ thuật cung đình Việt Nam", đưa hình ảnh rồng phượng Việt Nam giới thiệu rộng rãi tới công chúng châu Âu.',
      'Các tư liệu nghiên cứu về sưu tập tại Guimet giúp bổ sung dữ liệu quan trọng về cổ vật Việt Nam ở hải ngoại.',
    ],
    highlights: [
      'Khoảng 5.000 hiện vật Việt Nam thuộc nhiều giai đoạn lịch sử.',
      'Nổi bật bộ sưu tập tượng Phật giáo, điêu khắc Champa và gốm Chu Đậu.',
      'Cầu nối hợp tác nghiên cứu và trưng bày di sản Việt – Pháp.',
    ],
    sourceLabel: 'Chuyên mục Cổ vật nước ngoài — covatvietnam.info',
    sourceUrl: 'http://www.covatvietnam.info/',
    tags: ['Guimet', 'Paris', 'Champa', 'Cổ vật nước ngoài'],
  },
  {
    id: 'con-duong-gom-su-dong-a',
    categoryId: 'co-vat-nuoc-ngoai',
    title: 'Cổ vật Đông Á & Dấu ấn trên Con đường Gốm sứ Biển',
    subtitle: 'Đối chiếu gốm Trung Hoa, Nhật Bản, Triều Tiên với gốm cổ Việt Nam',
    period: 'Thế kỷ X – XIX',
    material: 'Sứ thanh hoa (Thanh – Minh), gốm Imari/Arita, gốm men ngọc Goryeo',
    locationOrHouse: 'Các bảo tàng Châu Á & Châu Âu (Topkapi, Anh, Hà Lan)',
    image: '/images/covat/con-duong-gom-su-dong-a.jpg',
    imageAlt: 'Bộ sưu tập gốm sứ cổ Đông Á trên tuyến giao thương hàng hải quốc tế',
    summary:
      'Góc nhìn so sánh các dòng đồ sứ ký kiểu, gốm xuất khẩu Đông Á trên tuyến hàng hải quốc tế nối từ vịnh Bắc Bộ qua Eo biển Malacca tới Trung Đông và châu Âu.',
    details: [
      'Chuyên mục Cổ vật nước ngoài phân tích sự giao thoa kỹ thuật giữa gốm sứ Trung Hoa (Cảnh Đức Trấn, Long Tuyền), Nhật Bản (Arita, Imari), Triều Tiên với các trung tâm gốm cổ Việt Nam.',
      'Đặc biệt thú vị là dòng "đồ sứ ký kiểu" thời Lê – Trịnh – Nguyễn do triều đình Việt Nam đặt các lò Cảnh Đức Trấn (Trung Hoa) chế tác theo đề tài thơ văn Nôm, tích truyện Việt và hiệu đề riêng.',
      'Qua đối chiếu hoa văn, men phủ và hiệu đề, người sưu tầm có thể phân biệt chính xác xuất xứ từng hiện vật giao thoa văn hóa.',
    ],
    highlights: [
      'Phân biệt đồ sứ ký kiểu Nội Phủ / Nhật Nam và gốm thuần Việt.',
      'Theo dấu các thương thuyền VOC (Hà Lan) và tàu buôn phương Đông.',
      'Mở rộng hiểu biết về cổ ngoạn châu Á bên cạnh di sản bản địa.',
    ],
    sourceLabel: 'Chuyên mục Cổ vật nước ngoài — covatvietnam.info',
    sourceUrl: 'http://www.covatvietnam.info/',
    tags: ['Đồ sứ ký kiểu', 'Gốm Đông Á', 'Con đường gốm sứ'],
  },
  {
    id: 'giao-luu-hoi-huong-di-san-nuoc-ngoai',
    categoryId: 'co-vat-nuoc-ngoai',
    title: 'Trưng bày Quốc tế & Xu hướng Hồi hương Cổ vật',
    subtitle: 'Câu chuyện bảo tồn, kết nối tư liệu và đưa bảo vật về cố quốc',
    period: 'Giai đoạn hiện đại',
    material: 'Ấn triều Nguyễn, kim bảo, đồ ngự dụng và gốm cổ quý hiếm',
    locationOrHouse: 'Các triển lãm quốc tế & Bảo tàng tư nhân trong nước',
    image: '/images/covat/giao-luu-hoi-huong-di-san-nuoc-ngoai.jpg',
    imageAlt: 'Cổ vật triều Nguyễn thế kỷ XIX–XX được bảo tồn và trưng bày tại bảo tàng Việt Nam',
    summary:
      'Ghi nhận nỗ lực ngoại giao văn hóa, hợp tác số hóa tư liệu tại các bảo tàng nước ngoài và các thương vụ mua lại cổ vật quý đưa về phục vụ công chúng trong nước.',
    details: [
      'Nhiều bài viết trên covatvietnam.info thảo luận sâu về hiện trạng hàng nghìn cổ vật Việt Nam xuất hiện tại các bảo tàng và bộ sưu tập tư nhân nước ngoài qua các biến động lịch sử.',
      'Những năm gần đây ghi nhận làn sóng tích cực khi Nhà nước cùng các nhà sưu tập tư nhân trong nước tham gia đấu giá quốc tế hoặc đàm phán ngoại giao để hồi hương thành công nhiều hiện vật vô giá (như ấn vàng "Hoàng đế chi bảo", mũ quan, áo bào triều Nguyễn).',
      'Bên cạnh hồi hương hiện vật gốc, việc trao đổi trưng bày lưu động và chia sẻ hồ sơ số giúp di sản tiếp cận rộng rãi tới thế hệ trẻ.',
    ],
    highlights: [
      'Gắn kết cộng đồng nghiên cứu di sản trong nước và quốc tế.',
      'Thúc đẩy ý thức bảo tồn và công khai hóa hồ sơ cổ vật.',
      'Nâng cao vị thế nghệ thuật cung đình và dân gian Việt Nam.',
    ],
    sourceLabel: 'Chuyên mục Cổ vật nước ngoài — covatvietnam.info',
    sourceUrl: 'http://www.covatvietnam.info/',
    tags: ['Hồi hương cổ vật', 'Giao lưu văn hóa', 'Triển lãm quốc tế'],
  },

  // 4. ĐẤU GIÁ CỔ VẬT (4)
  {
    id: 'cac-nha-dau-gia-quoc-te',
    categoryId: 'dau-gia-co-vat',
    title: 'Các Nhà đấu giá Cổ vật Danh tiếng Toàn cầu',
    subtitle: 'Christie’s, Sotheby’s, Bonhams, Phillips & China Guardian',
    period: 'Thị trường mỹ thuật & cổ vật quốc tế',
    material: 'Catalogue chuyên ngành · Phiên đấu giá mùa Xuân & mùa Thu',
    locationOrHouse: 'London · New York · Paris · Hong Kong · Bắc Kinh',
    image: '/images/covat/cac-nha-dau-gia-quoc-te.jpg',
    imageAlt: 'Không gian đấu giá mỹ thuật và cổ vật châu Á với búa gỗ và tủ trưng bày gốm sứ',
    summary:
      'Tổng hợp cơ chế vận hành, uy tín giám định và vai trò định chuẩn giá trị thị trường của các tập đoàn đấu giá nghệ thuật hàng đầu thế giới.',
    details: [
      'Chuyên mục Đấu giá Cổ vật giới thiệu lịch sử, quy trình thẩm định nghiêm ngặt và cách tổ chức phiên đấu giá trực tiếp/trực tuyến tại Christie’s, Sotheby’s, Bonhams, Phillips hay các sàn lớn châu Á như China Guardian.',
      'Mỗi lô đấu giá (lot) đều kèm hồ sơ xuất xứ (provenance), tình trạng bảo quản (condition report) và khung giá ước lượng (estimate), giúp nhà sưu tập đánh giá độ hiếm và tính xác thực.',
      'Thị trường Hong Kong và Paris thường xuyên là tâm điểm cho các phiên đấu giá cổ vật Đông Á và Đông Dương.',
    ],
    highlights: [
      'Minh bạch hóa hồ sơ xuất xứ (provenance) trước khi gõ búa.',
      'Tạo sân chơi giao dịch chính thống cho các tác phẩm bảo tàng cấp.',
      'Cung cấp dữ liệu giá tham chiếu cho giới sưu tầm cổ ngoạn.',
    ],
    sourceLabel: 'Chuyên mục Đấu giá Cổ vật — covatvietnam.info',
    sourceUrl: 'http://www.covatvietnam.info/',
    tags: ['Christie’s', 'Sotheby’s', 'Bonhams', 'Đấu giá'],
  },
  {
    id: 'co-vat-tau-dam-hoi-an-tren-san',
    categoryId: 'dau-gia-co-vat',
    title: 'Gốm Tàu đắm Hội An – Cù Lao Chàm trên Sàn Quốc tế',
    subtitle: 'Phiên đấu giá lịch sử đưa gốm hoa lam Việt thế kỷ XV ra toàn cầu',
    period: 'Thế kỷ XV (Khai quật 1997–1999 · Đấu giá năm 2000)',
    material: 'Gốm men trắng, gốm hoa lam, gốm men ngọc Chu Đậu',
    locationOrHouse: 'Sàn đấu giá Butterfields (San Francisco) & thị trường quốc tế',
    image: '/images/covat/co-vat-tau-dam-hoi-an-tren-san.jpg',
    imageAlt: 'Hiện vật gốm hoa lam và gốm nhiều màu Chu Đậu thế kỷ XV từ tàu cổ Hội An',
    summary:
      'Cột mốc đưa hàng trăm nghìn hiện vật gốm Việt vớt từ tàu đắm Cù Lao Chàm bước lên sàn đấu giá quốc tế, khẳng định giá trị thương hiệu gốm cổ Việt Nam.',
    details: [
      'Sau cuộc khai quật khảo cổ dưới nước quy mô lớn tại vùng biển Cù Lao Chàm (Hội An), phần hiện vật phân chia theo hợp đồng trục vớt đã được đưa ra đấu giá công khai quốc tế.',
      'Nhờ có hồ sơ khai quật khảo cổ học rõ ràng, mỗi hiện vật đều mang tem chứng nhận xuất xứ từ xác tàu đắm thế kỷ XV, khiến mức độ quan tâm từ bảo tàng và giới sưu tập tăng vọt.',
      'Sự kiện này mở ra làn sóng nghiên cứu mới về vai trò của thương cảng Hội An và gốm Chu Đậu trong mạng lưới hàng hải cổ.',
    ],
    highlights: [
      'Hơn 240.000 hiện vật nguyên vẹn được trục vớt trong chiến dịch khảo cổ.',
      'Mỗi lô gốm kèm chứng thư xuất xứ rõ ràng, tạo niềm tin thị trường.',
      'Góp phần đưa tên tuổi gốm Chu Đậu ngang hàng các dòng gốm Á Đông lớn.',
    ],
    sourceLabel: 'Chuyên mục Đấu giá Cổ vật — covatvietnam.info',
    sourceUrl: 'http://www.covatvietnam.info/',
    tags: ['Tàu đắm Hội An', 'Cù Lao Chàm', 'Đấu giá gốm'],
  },
  {
    id: 'dau-gia-co-vat-trieu-nguyen-hoi-huong',
    categoryId: 'dau-gia-co-vat',
    title: 'Cổ vật Triều Nguyễn & Những Thương vụ Hồi hương Gây Chú ý',
    subtitle: 'Từ sàn đấu giá châu Âu trở về không gian trưng bày di sản Việt Nam',
    period: 'Triều Nguyễn (1802–1945) & Các phiên đấu giá cận đại',
    material: 'Vàng, ngọc, gấm thêu, đồ sứ ký kiểu và sắc phong',
    locationOrHouse: 'Paris · Nice (Pháp) · Huế · Bắc Ninh',
    image: '/images/covat/dau-gia-co-vat-trieu-nguyen-hoi-huong.jpg',
    imageAlt: 'Ấn vàng và bình gốm rồng cung đình triều Nguyễn trong tủ trưng bày bảo tàng',
    summary:
      'Theo dõi các phiên đấu giá cổ vật cung đình triều Nguyễn tại châu Âu — nơi ghi dấu sự tham gia quyết liệt của Việt Nam nhằm đưa kim bảo, mũ áo và ngự dụng hồi hương.',
    details: [
      'Chuyên mục phân tích sức hút đặc biệt của các hiện vật cung đình triều Nguyễn trên thị trường đấu giá quốc tế như ấn vàng, kiếm bạc, kim sách, mũ quan và đồ sứ ký kiểu thời Minh Mạng, Thiệu Trị, Tự Đức.',
      'Điển hình là quá trình đàm phán đưa ấn vàng "Hoàng đế chi bảo" về nước sau khi được rao đấu giá tại Paris, nhận được sự đồng hành của cơ quan văn hóa và doanh nghiệp yêu di sản.',
      'Các phiên đấu giá thành công đã giúp bổ sung nhiều hiện vật gốc quý báu cho bảo tàng công lập và tư nhân trong nước.',
    ],
    highlights: [
      'Khẳng định giá trị lịch sử – mỹ thuật cao của cổ vật cung đình Huế.',
      'Nâng cao nhận thức pháp lý về xác minh nguồn gốc khi đấu giá.',
      'Nhiều hiện vật hồi hương đã được mở cửa cho công chúng chiêm ngưỡng.',
    ],
    sourceLabel: 'Chuyên mục Đấu giá Cổ vật — covatvietnam.info',
    sourceUrl: 'http://www.covatvietnam.info/',
    tags: ['Triều Nguyễn', 'Ấn vàng', 'Hồi hương', 'Đấu giá Pháp'],
  },
  {
    id: 'cam-nang-doc-catalogue-dinh-gia',
    categoryId: 'dau-gia-co-vat',
    title: 'Cẩm nang Đọc Catalogue & Kinh nghiệm Định giá Cổ ngoạn',
    subtitle: 'Cách khai thác tư liệu hãng đấu giá để nghiên cứu và tránh rủi ro',
    period: 'Kinh nghiệm sưu tầm thực tế',
    material: 'Catalogue ảnh chụp chi tiết · Bảng kết quả gõ búa (Hammer Price)',
    locationOrHouse: 'Kho tư liệu covatvietnam.info & Cộng đồng sưu tầm',
    image: '/images/covat/cam-nang-doc-catalogue-dinh-gia.jpg',
    imageAlt: 'Kính lúp giám định và bàn nghiên cứu cổ vật truyền thống',
    summary:
      'Hướng dẫn người mới đọc thông số lô đấu giá (estimate, provenance, condition), cách dùng kết quả các phiên trước làm thước đo tham chiếu giá trị nghệ thuật và kinh tế.',
    details: [
      'Theo chia sẻ từ các nhà sưu tập lâu năm trên covatvietnam.info, catalogue của các hãng đấu giá lớn (như Christie’s, Sotheby’s) là kho tài liệu hình ảnh chuẩn xác bậc nhất để học cách soi men, nét vẽ, vết nứt cũ và hiệu đề.',
      'Khi đánh giá một món cổ vật, cần phân biệt giá ước lượng ban đầu (Estimate), giá gõ búa (Hammer Price) và tổng giá sau phí sàn (Buyer’s Premium), đồng thời xem xét kỹ báo cáo tình trạng phục chế (UV test, TL test).',
      'Thái độ thận trọng, tra cứu chéo và tôn trọng đạo đức sưu tầm là nền tảng giúp người yêu cổ ngoạn gắn bó bền vững.',
    ],
    highlights: [
      'Kiểm tra xuất xứ (provenance) và tình trạng tu bổ trước khi tham gia.',
      'Dùng thư viện kết quả đấu giá cũ để đối chiếu giá trị thực tế.',
      'Tránh tâm lý chạy theo tin đồn, ưu tiên kiến thức giám định chuẩn mực.',
    ],
    sourceLabel: 'Chuyên mục Đấu giá Cổ vật — covatvietnam.info',
    sourceUrl: 'http://www.covatvietnam.info/',
    tags: ['Catalogue', 'Định giá', 'Kinh nghiệm sưu tầm', 'Giám định'],
  },
];
