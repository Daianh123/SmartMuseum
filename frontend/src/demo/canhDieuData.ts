export type KiteThemeId =
  | 'ton-giao'
  | 'nghe-thuat-bieu-dien'
  | 'doi-song-xa-hoi'
  | 'doi-song-hang-ngay'
  | 'do-vai'
  | 'kien-truc-khong-gian';

export interface KiteThemeMeta {
  id: KiteThemeId;
  label: string;
  shortCode: string;
  description: string;
}

export interface KiteArtifactItem {
  id: string;
  catalogCode: string;
  themeId: KiteThemeId;
  country: string;
  title: string;
  originalCaption: string;
  location: string;
  material: string;
  summary: string;
  details: string[];
  highlights: string[];
  image: string;
  imageAlt: string;
  photoCredit: string;
  sourceUrl: string;
  tags: string[];
}

export const KITE_SOURCE_URL =
  'https://petrotimes.vn/kham-pha-van-hoa-dong-nam-a-giua-long-thu-do-147705.html';

export const KITE_BUILDING_OVERVIEW = {
  title: 'Hiện vật Tòa Cánh Diều — Bảo tàng Đông Nam Á',
  subtitle: 'Khám phá văn hóa Đông Nam Á giữa lòng Thủ đô',
  sourceName: 'PetroTimes (Nguyễn Hoan)',
  sourceUrl: KITE_SOURCE_URL,
  heroImage: '/images/canh-dieu/01-toa-nha-canh-dieu.jpg',
  heroImageAlt: 'Tòa nhà "Cánh diều" Bảo tàng Đông Nam Á trong khuôn viên Bảo tàng Dân tộc học',
  stats: [
    { value: 'Gần 400', label: 'Hiện vật trưng bày' },
    { value: '130', label: 'Ảnh tư liệu chọn lọc' },
    { value: '~500 m²', label: 'Không gian Tầng 1 / 4 tầng' },
    { value: '5 chủ đề', label: 'Văn hóa Đông Nam Á' },
  ],
  introParagraphs: [
    'Nằm trong khuôn viên Bảo tàng Dân tộc học Việt Nam (Hà Nội), tòa nhà Bảo tàng Đông Nam Á mang tên “Cánh diều” được hoàn thành sau 6 năm xây dựng. Đây là công trình kiến trúc hiện đại do các chuyên gia Việt Nam và Pháp cùng góp sức, đồng thời là bảo tàng đầu tiên trong khu vực tiếp cận Đông Nam Á như một vùng địa - văn hóa thống nhất.',
    'Trên diện tích gần 500 m² tại tầng 1 của tòa nhà 4 tầng, trưng bày “Văn hóa các dân tộc Đông Nam Á” giới thiệu gần 400 hiện vật và 130 ảnh tư liệu cùng bản đồ, chú thích, bài viết và phim video theo phong cách khoa học, mỹ thuật cao.',
    'Thông qua 5 chủ đề chính — Đồ vải, Đời sống hàng ngày, Đời sống xã hội, Nghệ thuật biểu diễn và Tôn giáo — không gian trưng bày mở ra góc nhìn gần gũi về sự đa dạng nhưng gắn kết giữa văn hóa Việt Nam và các quốc gia láng giềng ASEAN.',
  ],
  quote: {
    text: 'Trưng bày Văn hóa các dân tộc Đông Nam Á là một trưng bày thường xuyên, lâu dài, giúp công chúng kết nối văn hóa Việt Nam với văn hóa của những cư dân láng giềng Đông Nam Á, nhận biết sự đa dạng cùng nét tương đồng tạo nên bản sắc chung cho khu vực.',
    author: 'PGS.TS. Nguyễn Duy Thiệu',
    role: 'Phó Giám đốc Bảo tàng Dân tộc học Việt Nam',
  },
};

export const KITE_THEMES: KiteThemeMeta[] = [
  {
    id: 'ton-giao',
    label: 'Tôn giáo',
    shortCode: 'CHỦ ĐỀ · TÔN GIÁO',
    description:
      'Phản ánh đời sống tâm linh đa dạng tại Đông Nam Á qua Phật giáo, Công giáo, Hồi giáo và hệ thống kinh sách cổ truyền trên lá cọ.',
  },
  {
    id: 'nghe-thuat-bieu-dien',
    label: 'Nghệ thuật biểu diễn',
    shortCode: 'CHỦ ĐỀ · BIỂU DIỄN',
    description:
      'Giới thiệu nhạc cụ dân gian tiêu biểu của các nền văn hóa Đông Nam Á gắn với nghi lễ cung đình, lễ hội cộng đồng và sân khấu truyền thống.',
  },
  {
    id: 'doi-song-xa-hoi',
    label: 'Đời sống xã hội',
    shortCode: 'CHỦ ĐỀ · XÃ HỘI',
    description:
      'Thể hiện địa vị, tín ngưỡng bản địa và tập quán ứng xử xã hội qua các vật phẩm biểu trưng như dao hộ thân truyền thống.',
  },
  {
    id: 'doi-song-hang-ngay',
    label: 'Đời sống hàng ngày',
    shortCode: 'CHỦ ĐỀ · SINH HOẠT',
    description:
      'Tái hiện tập quán giao tiếp và sinh hoạt phổ biến khắp Đông Nam Á như phong tục ăn trầu tiếp khách tại Thái Lan và Malaysia.',
  },
  {
    id: 'do-vai',
    label: 'Đồ vải & Trang phục',
    shortCode: 'CHỦ ĐỀ · ĐỒ VẢI',
    description:
      'Tập hợp những bộ trang phục, vải thổ cẩm và nông cụ xe sợi truyền thống được đánh giá là nhóm hiện vật đặc sắc bậc nhất tại Tòa Cánh Diều.',
  },
  {
    id: 'kien-truc-khong-gian',
    label: 'Kiến trúc & Không gian',
    shortCode: 'KHÔNG GIAN TÒA CÁNH DIỀU',
    description:
      'Ghi lại diện mạo kiến trúc Tòa nhà “Cánh diều”, cách bài trí tủ trưng bày 500 m² tầng 1 và trải nghiệm tham quan của công chúng.',
  },
];

export const KITE_BUILDING_ARTIFACTS: KiteArtifactItem[] = [
  {
    id: 'cd-01-toa-nha-canh-dieu',
    catalogCode: 'VME-CD-01',
    themeId: 'kien-truc-khong-gian',
    country: 'Việt Nam – Pháp',
    title: 'Tòa nhà "Cánh diều" — Bảo tàng Đông Nam Á',
    originalCaption: 'Tòa nhà "Cánh diều" Bảo tàng Đông Nam Á trong khuôn viên Bảo tàng Dân tộc học',
    location: 'Khu B · Khuôn viên Bảo tàng Dân tộc học Việt Nam, Hà Nội',
    material: 'Công trình kiến trúc hiện đại (4 tầng, hợp tác Việt Nam – Pháp)',
    summary:
      'Tòa nhà mang dáng dấp cánh diều hoàn thành sau 6 năm xây dựng, là bảo tàng đầu tiên trong khu vực Đông Nam Á giới thiệu văn hóa ASEAN như một vùng địa - văn hóa thống nhất.',
    details: [
      'Công trình là kết quả hợp tác thiết kế và thi công giữa các chuyên gia Việt Nam và Pháp, tọa lạc nổi bật trong khuôn viên Bảo tàng Dân tộc học Việt Nam.',
      'Đây là điểm hội tụ, kết nối văn hóa Việt Nam với văn hóa các nước láng giềng ASEAN thông qua không gian trưng bày thường xuyên quy mô lớn và các hoạt động giao lưu quốc tế.',
    ],
    highlights: [
      'Hoàn thành sau 6 năm xây dựng với quy mô 4 tầng',
      'Tầng 1 dành gần 500 m² trưng bày văn hóa các dân tộc Đông Nam Á',
      'Biểu tượng kiến trúc mang dáng dấp cánh diều thanh thoát',
    ],
    image: '/images/canh-dieu/01-toa-nha-canh-dieu.jpg',
    imageAlt: 'Tòa nhà "Cánh diều" Bảo tàng Đông Nam Á trong khuôn viên Bảo tàng Dân tộc học',
    photoCredit: 'Ảnh: Nguyễn Hoan (PetroTimes)',
    sourceUrl: KITE_SOURCE_URL,
    tags: ['tòa cánh diều', 'bảo tàng đông nam á', 'kiến trúc', 'khai trương', 'việt nam pháp'],
  },
  {
    id: 'cd-02-tuong-phat-myanmar',
    catalogCode: 'VME-CD-02',
    themeId: 'ton-giao',
    country: 'Myanmar',
    title: 'Tượng Phật của người Myanmar',
    originalCaption: 'Tượng Phật của người Myanmar',
    location: 'Tầng 1 · Chủ đề Tôn giáo — Tòa Cánh Diều',
    material: 'Tượng điêu khắc phủ sơn son thếp vàng truyền thống',
    summary:
      'Hiện vật tiêu biểu cho truyền thống Phật giáo Nam tông sâu đậm tại Myanmar, thể hiện tạo hình trang nghiêm và kỹ thuật chạm khắc, thếp vàng đặc trưng của nghệ nhân bản địa.',
    details: [
      'Tại không gian chủ đề Tôn giáo trong Bảo tàng Đông Nam Á, tượng Phật của người Myanmar cho thấy vai trò trung tâm của Phật giáo Theravada trong đời sống tinh thần và nghệ thuật tạo hình của cư dân vùng lưu vực sông Irrawaddy.',
      'Đường nét khuôn mặt thanh tú, dáng tọa thiền cân đối và lớp ánh vàng ấm áp phản ánh mỹ cảm tôn giáo đặc trưng của Đông Nam Á lục địa.',
    ],
    highlights: [
      'Đại diện cho truyền thống Phật giáo tại Myanmar',
      'Tạo hình thanh thoát với kỹ thuật sơn thếp đặc trưng',
      'Trưng bày trong tủ chuyên đề Tôn giáo tại Tòa Cánh Diều',
    ],
    image: '/images/canh-dieu/02-tuong-phat-myanmar.jpg',
    imageAlt: 'Tượng Phật của người Myanmar trưng bày tại Tòa Cánh Diều',
    photoCredit: 'Ảnh: Nguyễn Hoan (PetroTimes)',
    sourceUrl: KITE_SOURCE_URL,
    tags: ['tượng phật', 'myanmar', 'tôn giáo', 'phật giáo', 'điêu khắc'],
  },
  {
    id: 'cd-03-tuong-chua-hai-dong-philippines',
    catalogCode: 'VME-CD-03',
    themeId: 'ton-giao',
    country: 'Philippines',
    title: 'Tượng Chúa Hài Đồng của người Philippines',
    originalCaption: 'Tượng Chúa Hài Đồng của người Philippines',
    location: 'Tầng 1 · Chủ đề Tôn giáo — Tòa Cánh Diều',
    material: 'Tượng điêu khắc, áo choàng thêu kim tuyến và mão vương miện',
    summary:
      'Tác phẩm thể hiện bản sắc Công giáo đặc sắc tại Philippines — quốc gia có tỷ lệ tín đồ Thiên Chúa giáo lớn nhất khu vực Đông Nam Á.',
    details: [
      'Tượng Chúa Hài Đồng (Santo Niño) là một trong những biểu tượng tín ngưỡng được tôn kính rộng rãi nhất trong đời sống văn hóa và lễ hội tại Philippines.',
      'Khi đặt cạnh tượng Phật Myanmar và kinh Koran Singapore trong cùng chuyên đề Tôn giáo, hiện vật làm nổi bật sự giao thoa và chung sống hài hòa giữa nhiều tôn giáo lớn tại Đông Nam Á.',
    ],
    highlights: [
      'Biểu tượng tín ngưỡng Công giáo phổ biến tại Philippines',
      'Trang phục lễ phục lộng lẫy kết hợp nghệ thuật bản địa Đông Nam Á hải đảo',
      'Minh họa bức tranh đa tôn giáo của khu vực ASEAN',
    ],
    image: '/images/canh-dieu/03-tuong-chua-hai-dong-philippines.jpg',
    imageAlt: 'Tượng Chúa Hài Đồng của người Philippines trưng bày tại Tòa Cánh Diều',
    photoCredit: 'Ảnh: Nguyễn Hoan (PetroTimes)',
    sourceUrl: KITE_SOURCE_URL,
    tags: ['tượng chúa hài đồng', 'philippines', 'santo nino', 'công giáo', 'tôn giáo'],
  },
  {
    id: 'cd-04-sach-kinh-koran-singapore',
    catalogCode: 'VME-CD-04',
    themeId: 'ton-giao',
    country: 'Singapore',
    title: 'Sách kinh Koran của tín đồ đạo Hồi tại Singapore',
    originalCaption: 'Sách kinh Koran của tín đồ đạo Hồi tại Singapore',
    location: 'Tầng 1 · Chủ đề Tôn giáo — Tòa Cánh Diều',
    material: 'Kinh sách in chữ Ả Rập đóng gáy truyền thống trên giá gỗ',
    summary:
      'Ấn bản kinh Koran của cộng đồng Hồi giáo tại Singapore, phản ánh đời sống tín ngưỡng đa văn hóa của đảo quốc Đông Nam Á.',
    details: [
      'Trong xã hội đa sắc tộc tại Singapore, cộng đồng người Mã Lai và tín đồ đạo Hồi giữ gìn bền bỉ các nghi lễ tôn giáo và truyền thống đọc kinh Koran.',
      'Hiện vật được trưng bày mở trang kèm chú thích song ngữ, giúp du khách hiểu rõ sự hiện diện lâu đời của Hồi giáo tại các đô thị thương cảng Đông Nam Á.',
    ],
    highlights: [
      'Tư liệu tôn giáo của cộng đồng tín đồ đạo Hồi tại Singapore',
      'Thể hiện văn tự Ả Rập và cách bảo quản, đặt kinh trang trọng',
      'Góp phần hoàn thiện bức tranh Phật giáo – Công giáo – Hồi giáo tại khu vực',
    ],
    image: '/images/canh-dieu/04-sach-kinh-koran-singapore.jpg',
    imageAlt: 'Sách kinh Koran của tín đồ đạo Hồi tại Singapore',
    photoCredit: 'Ảnh: Nguyễn Hoan (PetroTimes)',
    sourceUrl: KITE_SOURCE_URL,
    tags: ['kinh koran', 'singapore', 'đạo hồi', 'hồi giáo', 'tôn giáo', 'sách kinh'],
  },
  {
    id: 'cd-05-sach-la-co-lao',
    catalogCode: 'VME-CD-05',
    themeId: 'ton-giao',
    country: 'Lào',
    title: 'Sách lá cọ của người Lào',
    originalCaption: 'Sách lá cọ của người Lào',
    location: 'Tầng 1 · Chủ đề Tôn giáo — Tòa Cánh Diều',
    material: 'Lá cọ phơi khô khắc chữ cổ, xâu dây và bọc vải bảo quản',
    summary:
      'Bộ sách cổ chép kinh điển Phật giáo và tri thức dân gian trên lá cọ của người Lào — di sản thư tịch có nét tương đồng gần gũi với sách lá buông ở Nam Bộ Việt Nam.',
    details: [
      'Các bản lá cọ được tuyển chọn, xử lý phẳng, khắc chữ bằng bút sắt và phủ muội đèn để nổi rõ từng dòng văn tự cổ trước khi xâu dây thành tập.',
      'Sách lá cọ thường được lưu giữ cẩn thận trong các ngôi chùa Lào, bọc trong lớp vải thêu trang trọng và dùng để truyền dạy giáo lý cũng như lịch sử địa phương.',
    ],
    highlights: [
      'Kỹ thuật chế tác thư tịch cổ trên chất liệu lá tự nhiên của người Lào',
      'Gợi mở nét tương đồng văn hóa viết kinh trên lá của cư dân Đông Nam Á',
      'Trưng bày kèm vải bọc và dây buộc nguyên bản',
    ],
    image: '/images/canh-dieu/05-sach-la-co-lao.jpg',
    imageAlt: 'Sách lá cọ của người Lào tại Bảo tàng Đông Nam Á',
    photoCredit: 'Ảnh: Nguyễn Hoan (PetroTimes)',
    sourceUrl: KITE_SOURCE_URL,
    tags: ['sách lá cọ', 'lào', 'thư tịch cổ', 'phật giáo', 'tôn giáo'],
  },
  {
    id: 'cd-06-dan-thanh-go-campuchia',
    catalogCode: 'VME-CD-06',
    themeId: 'nghe-thuat-bieu-dien',
    country: 'Campuchia',
    title: 'Dàn thanh gõ của các nhạc công người Campuchia',
    originalCaption: 'Dàn thanh gõ của các nhạc công người Campuchia.',
    location: 'Tầng 1 · Chủ đề Nghệ thuật biểu diễn — Tòa Cánh Diều',
    material: 'Hộp cộng hưởng bằng gỗ chạm khắc sơn thếp và các thanh gõ định âm',
    summary:
      'Nhạc cụ gõ truyền thống (thuộc dòng roneat trong dàn nhạc Pinpeat) của Campuchia, giữ vai trò dẫn dắt giai điệu trong nghi lễ chùa chiền và múa cung đình Khmer.',
    details: [
      'Thân đàn uốn cong thanh thoát hình thuyền với hoa văn chạm trổ công phu, phía trên treo dãy thanh gõ xếp theo cao độ âm giai truyền thống Campuchia.',
      'Nhạc cụ này cho thấy sự gắn bó chặt chẽ giữa âm nhạc bộ gõ, sân khấu múa truyền thống và đời sống lễ hội tại Đông Nam Á lục địa.',
    ],
    highlights: [
      'Nhạc cụ tiêu biểu thuộc chủ đề Nghệ thuật biểu diễn tại Tòa Cánh Diều',
      'Chế tác tinh xảo từ gỗ cứng với phần đế uốn cong đặc trưng',
      'Đại diện cho âm nhạc truyền thống của người Campuchia',
    ],
    image: '/images/canh-dieu/06-dan-thanh-go-campuchia.jpg',
    imageAlt: 'Dàn thanh gõ của các nhạc công người Campuchia',
    photoCredit: 'Ảnh: Nguyễn Hoan (PetroTimes)',
    sourceUrl: KITE_SOURCE_URL,
    tags: ['dàn thanh gõ', 'campuchia', 'nhạc cụ', 'nghệ thuật biểu diễn', 'roneat'],
  },
  {
    id: 'cd-07-dao-ho-than-indonesia',
    catalogCode: 'VME-CD-07',
    themeId: 'doi-song-xa-hoi',
    country: 'Indonesia',
    title: 'Dao hộ thân của đàn ông Indonesia',
    originalCaption: 'Dao hộ thân của đàn ông Indonesia.',
    location: 'Tầng 1 · Chủ đề Đời sống xã hội — Tòa Cánh Diều',
    material: 'Lưỡi thép rèn uốn lượn, chuôi gỗ chạm và bao dao bọc kim loại',
    summary:
      'Vật phẩm hộ thân truyền thống (dòng dao keris/kris) mang ý nghĩa bảo vệ tinh thần, biểu trưng cho phẩm giá và địa vị xã hội của người đàn ông Indonesia.',
    details: [
      'Tại Indonesia, dao hộ thân không chỉ là vũ khí mà còn là báu vật gia truyền gắn với niềm tin tâm linh, nghệ thuật rèn kim loại và nghi thức trưởng thành của nam giới.',
      'Lưỡi dao rèn công phu kết hợp cùng vỏ bao trang trí cầu kỳ phản ánh đỉnh cao nghề thủ công truyền thống vùng quần đảo Nusantara.',
    ],
    highlights: [
      'Hiện vật tiêu biểu trong chuyên đề Đời sống xã hội',
      'Biểu trưng cho vị thế, danh dự và niềm tin hộ mệnh của nam giới Indonesia',
      'Kỹ thuật rèn và chạm khắc vỏ dao tinh xảo',
    ],
    image: '/images/canh-dieu/07-dao-ho-than-indonesia.jpg',
    imageAlt: 'Dao hộ thân của đàn ông Indonesia trưng bày tại Tòa Cánh Diều',
    photoCredit: 'Ảnh: Nguyễn Hoan (PetroTimes)',
    sourceUrl: KITE_SOURCE_URL,
    tags: ['dao hộ thân', 'indonesia', 'keris', 'đời sống xã hội', 'kim loại'],
  },
  {
    id: 'cd-08-bo-do-an-trau-thai-lan',
    catalogCode: 'VME-CD-08',
    themeId: 'doi-song-hang-ngay',
    country: 'Thái Lan',
    title: 'Bộ đồ ăn trầu của người Thái Lan',
    originalCaption: 'Bộ đồ ăn trầu của người Thái Lan.',
    location: 'Tầng 1 · Chủ đề Đời sống hàng ngày — Tòa Cánh Diều',
    material: 'Khay, âu đựng vôi, ống ngoáy trầu bằng kim loại và gốm sơn mài',
    summary:
      'Bộ dụng cụ ăn trầu truyền thống của người Thái Lan gồm khay tròn và các hộp nhỏ đồng bộ, minh họa nét văn hóa chung đặc trưng khắp Đông Nam Á.',
    details: [
      'Tục ăn trầu là một mẫu số văn hóa chung của nhiều dân tộc Đông Nam Á, từ Việt Nam đến Thái Lan, Malaysia, Indonesia, Campuchia và Myanmar.',
      'Bộ đồ ăn trầu của người Thái Lan được chế tác tỉ mỉ để đựng lá trầu, cau, vôi tôi và thuốc lào, thường dùng để tiếp khách quý hoặc trong nghi lễ gia đình.',
    ],
    highlights: [
      'Minh chứng cho tập quán ăn trầu chung của cư dân Đông Nam Á',
      'Gồm nhiều hộp nhỏ và khay đựng phối hợp hài hòa',
      'Giúp du khách đối chiếu trực tiếp với văn hóa trầu cau của Việt Nam',
    ],
    image: '/images/canh-dieu/08-bo-do-an-trau-thai-lan.jpg',
    imageAlt: 'Bộ đồ ăn trầu của người Thái Lan',
    photoCredit: 'Ảnh: Nguyễn Hoan (PetroTimes)',
    sourceUrl: KITE_SOURCE_URL,
    tags: ['bộ đồ ăn trầu', 'thái lan', 'đời sống hàng ngày', 'trầu cau'],
  },
  {
    id: 'cd-09-bo-do-an-trau-malaysia',
    catalogCode: 'VME-CD-09',
    themeId: 'doi-song-hang-ngay',
    country: 'Malaysia',
    title: 'Bộ đồ ăn trầu của người Malaysia',
    originalCaption: 'Bộ đồ ăn trầu của người Malaysia.',
    location: 'Tầng 1 · Chủ đề Đời sống hàng ngày — Tòa Cánh Diều',
    material: 'Khay đồng thau chạm trổ hoa văn và bộ hộp nắp đồng bộ (Tepak Sirih)',
    summary:
      'Bộ đồ ăn trầu (Tepak Sirih) bằng kim loại sáng bóng của người Malaysia, gắn liền với nghi thức hiếu khách, lễ cưới và các dịp trọng đại.',
    details: [
      'Đặt cạnh bộ đồ ăn trầu của Thái Lan, bộ hiện vật từ Malaysia cho thấy sự đa dạng về chất liệu và tạo hình nhưng cùng chung một tập quán bản địa Đông Nam Á.',
      'Trong văn hóa Malaysia, việc mời trầu từ bộ khay đồng chạm hoa văn tinh tế là cử chỉ mở đầu câu chuyện thân tình và tôn trọng giữa chủ nhà và khách.',
    ],
    highlights: [
      'Chế tác bằng hợp kim đồng chạm nổi tinh xảo',
      'Gồm khay lớn, các cốc nhỏ đựng thành phần trầu cau và dao bổ cau',
      'Thể hiện sự tương đồng văn hóa giữa Malaysia, Thái Lan và Việt Nam',
    ],
    image: '/images/canh-dieu/09-bo-do-an-trau-malaysia.jpg',
    imageAlt: 'Bộ đồ ăn trầu của người Malaysia trưng bày tại Tòa Cánh Diều',
    photoCredit: 'Ảnh: Nguyễn Hoan (PetroTimes)',
    sourceUrl: KITE_SOURCE_URL,
    tags: ['bộ đồ ăn trầu', 'malaysia', 'tepak sirih', 'đồng', 'đời sống hàng ngày'],
  },
  {
    id: 'cd-10-vai-tho-cam-dong-nam-a',
    catalogCode: 'VME-CD-10',
    themeId: 'do-vai',
    country: 'Đông Nam Á',
    title: 'Vải thổ cẩm truyền thống của một số dân tộc ở khu vực Đông Nam Á',
    originalCaption: 'Vải thổ cẩm truyền thống của một số dân tộc ở khu vực Đông Nam Á.',
    location: 'Tầng 1 · Chủ đề Đồ vải — Tòa Cánh Diều',
    material: 'Sợi bông, tơ tằm nhuộm màu tự nhiên và kỹ thuật dệt hoa văn thủ công',
    summary:
      'Tuyển tập các tấm vải dệt thổ cẩm giàu màu sắc và hoa văn hình học, thực vật từ nhiều cộng đồng cư dân Đông Nam Á.',
    details: [
      'Đồ vải là một trong năm chủ đề trọng tâm tạo nên sức hút riêng cho Bảo tàng Đông Nam Á nhờ bảng màu nhuộm tự nhiên rực rỡ và ký hiệu văn hóa gửi gắm trên từng nếp sợi.',
      'Cách sắp xếp song song nhiều mẫu vải từ các quốc gia cho thấy mối liên hệ gần gũi trong kỹ thuật ikat, dệt cài hoa văn và gu thẩm mỹ truyền thống khu vực.',
    ],
    highlights: [
      'Thuộc nhóm hiện vật Đồ vải chủ lực tại Tòa Cánh Diều',
      'Phối màu hài hòa từ thuốc nhuộm tự nhiên truyền thống',
      'Phản ánh kỹ nghệ dệt thủ công đặc sắc của phụ nữ Đông Nam Á',
    ],
    image: '/images/canh-dieu/10-vai-tho-cam-dong-nam-a.jpg',
    imageAlt: 'Vải thổ cẩm truyền thống của một số dân tộc ở khu vực Đông Nam Á',
    photoCredit: 'Ảnh: Nguyễn Hoan (PetroTimes)',
    sourceUrl: KITE_SOURCE_URL,
    tags: ['vải thổ cẩm', 'đồ vải', 'đông nam á', 'dệt thủ công', 'hoa văn'],
  },
  {
    id: 'cd-11-xa-xe-soi-lao',
    catalogCode: 'VME-CD-11',
    themeId: 'do-vai',
    country: 'Lào',
    title: 'Xa xe sợi của người Lào',
    originalCaption: 'Xa xe sợi của người Lào',
    location: 'Tầng 1 · Chủ đề Đồ vải — Tòa Cánh Diều',
    material: 'Gỗ tự nhiên tiện lắp ghép thủ công, dây truyền động và trục cuốn sợi',
    summary:
      'Dụng cụ quay tay dùng để kéo và xe sợi bông thành cuộn chỉ trước khi đưa lên khung cửi dệt vải truyền thống của phụ nữ Lào.',
    details: [
      'Cấu trúc xa xe sợi gồm bánh xe gỗ nan hoa nối truyền động qua dây curoa sợi đến suốt quấn, thể hiện kinh nghiệm cơ khí dân gian chuẩn xác.',
      'Việc trưng bày công cụ xe sợi ngay cạnh các mẫu thổ cẩm giúp người xem hình dung trọn vẹn quy trình tạo ra một tấm vải hoàn chỉnh.',
    ],
    highlights: [
      'Công cụ thiết yếu trong nghề dệt thủ công của người Lào',
      'Giúp khách tham quan hiểu quy trình từ sợi thô đến tấm vải dệt',
      'Thiết kế gọn, dễ thao tác với cấu trúc gỗ bền chắc',
    ],
    image: '/images/canh-dieu/11-xa-xe-soi-lao.jpg',
    imageAlt: 'Xa xe sợi của người Lào trưng bày tại Tòa Cánh Diều',
    photoCredit: 'Ảnh: Nguyễn Hoan (PetroTimes)',
    sourceUrl: KITE_SOURCE_URL,
    tags: ['xa xe sợi', 'lào', 'đồ vải', 'dệt vải', 'nông cụ'],
  },
  {
    id: 'cd-12-trang-phuc-vai-det-dong-nam-a',
    catalogCode: 'VME-CD-12',
    themeId: 'do-vai',
    country: 'Đông Nam Á',
    title: 'Các mẫu trang phục, vải dệt độc đáo Đông Nam Á',
    originalCaption:
      'Các mẫu trang phục, vải dệt được coi là một trong những vật trưng bày độc đáo nhất',
    location: 'Tầng 1 · Chủ đề Đồ vải — Tòa Cánh Diều',
    material: 'Trang phục lễ hội, váy quấn, áo chẽn thêu đính kim loại và tơ lụa',
    summary:
      'Hệ thống tủ kính trưng bày nguyên bộ các mẫu trang phục và vải dệt được đánh giá là nhóm hiện vật độc đáo nhất tại Bảo tàng Đông Nam Á.',
    details: [
      'Các bộ trang phục được bố trí theo dáng đứng tự nhiên dưới hệ thống chiếu sáng dịu nhẹ giúp bảo tồn chất liệu sợi cổ truyền mà vẫn làm nổi bật từng chi tiết thêu dệt.',
      'Đây là khu vực thu hút đông đảo khách tham quan chiêm ngưỡng sự phong phú trong trang phục nghi lễ và thường nhật của cư dân Đông Nam Á.',
    ],
    highlights: [
      'Được xem là nhóm vật trưng bày độc đáo bậc nhất của Tòa Cánh Diều',
      'Trình diễn nguyên bộ trang phục cùng phụ kiện đặc trưng',
      'Bảo quản trong tủ kính kiểm soát ánh sáng đạt chuẩn bảo tàng',
    ],
    image: '/images/canh-dieu/12-trang-phuc-vai-det-dong-nam-a.jpg',
    imageAlt: 'Các mẫu trang phục, vải dệt độc đáo tại Bảo tàng Đông Nam Á',
    photoCredit: 'Ảnh: Nguyễn Hoan (PetroTimes)',
    sourceUrl: KITE_SOURCE_URL,
    tags: ['trang phục', 'vải dệt', 'đồ vải', 'độc đáo', 'đông nam á'],
  },
  {
    id: 'cd-13-khong-gian-trung-bay-hien-dai',
    catalogCode: 'VME-CD-13',
    themeId: 'kien-truc-khong-gian',
    country: 'Đông Nam Á',
    title: 'Không gian trưng bày khoa học & mỹ thuật cao (Tầng 1)',
    originalCaption:
      'Các hiện vật được trưng bày, tổ chức theo phong cách hiện đại, mang tính khoa học và thẩm mỹ cao',
    location: 'Tầng 1 · Phòng Trưng bày gần 500 m² — Tòa Cánh Diều',
    material: 'Tủ kính không phản quang, hệ thống bản đồ, chú thích đa ngữ và màn hình phim',
    summary:
      'Toàn cảnh cách sắp đặt gần 400 hiện vật và 130 ảnh tư liệu trong không gian gần 500 m² tầng 1, kết hợp bản đồ, bài viết và phim video tương tác.',
    details: [
      'Không gian trưng bày được tổ chức mạch lạc theo 5 chủ đề, giúp du khách dễ dàng định hướng và đối sánh văn hóa giữa các quốc gia ASEAN.',
      'Ngoài hiện vật gốc, hệ thống chú thích, bản đồ địa - văn hóa và video điền dã hỗ trợ làm sáng rõ bối cảnh sử dụng ngoài đời thực của từng đồ vật.',
    ],
    highlights: [
      'Diện tích trưng bày gần 500 m² tại tầng 1 Tòa Cánh Diều',
      'Quy tụ gần 400 hiện vật và 130 ảnh tư liệu kèm bản đồ, video',
      'Thiết kế ánh sáng hiện đại, khoa học và giàu tính thẩm mỹ',
    ],
    image: '/images/canh-dieu/13-khong-gian-trung-bay-hien-dai.jpg',
    imageAlt: 'Các hiện vật được trưng bày theo phong cách hiện đại tại Tòa Cánh Diều',
    photoCredit: 'Ảnh: Nguyễn Hoan (PetroTimes)',
    sourceUrl: KITE_SOURCE_URL,
    tags: ['không gian trưng bày', 'tầng 1', '500 m2', 'tòa cánh diều', 'hiện đại'],
  },
  {
    id: 'cd-14-du-khach-tham-quan-bao-tang',
    catalogCode: 'VME-CD-14',
    themeId: 'kien-truc-khong-gian',
    country: 'Đông Nam Á',
    title: 'Du khách tham quan tại Bảo tàng Đông Nam Á',
    originalCaption: 'Du khách tham quan bảo tàng',
    location: 'Tầng 1 · Không gian trải nghiệm công chúng — Tòa Cánh Diều',
    material: 'Hoạt động tham quan, tìm hiểu thông tin và kết nối văn hóa khu vực',
    summary:
      'Hình ảnh công chúng trong nước và quốc tế trải nghiệm không gian mở của Bảo tàng Đông Nam Á ngay sau khi Tòa Cánh Diều đi vào hoạt động.',
    details: [
      'Việc đưa Bảo tàng Đông Nam Á vào phục vụ công chúng tạo điều kiện để du khách khám phá trực quan nét tương đồng và bản sắc chung của Cộng đồng ASEAN ngay giữa lòng Thủ đô Hà Nội.',
      'Thông qua các bảng thông tin, hiện vật gốc và không gian tương tác, người xem có thể kết nối câu chuyện văn hóa Việt Nam với các quốc gia láng giềng trong khu vực.',
    ],
    highlights: [
      'Không gian mở thân thiện cho khách tham quan mọi lứa tuổi',
      'Điểm kết nối văn hóa Việt Nam với các quốc gia Đông Nam Á',
      'Mở cửa phục vụ thường xuyên trong khuôn viên Bảo tàng Dân tộc học',
    ],
    image: '/images/canh-dieu/14-du-khach-tham-quan-bao-tang.jpg',
    imageAlt: 'Du khách tham quan tại Bảo tàng Đông Nam Á — Tòa Cánh Diều',
    photoCredit: 'Ảnh: Nguyễn Hoan (PetroTimes)',
    sourceUrl: KITE_SOURCE_URL,
    tags: ['du khách', 'tham quan', 'trải nghiệm', 'bảo tàng đông nam á', 'tòa cánh diều'],
  },
];
