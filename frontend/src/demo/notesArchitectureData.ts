export const NOTES_SOURCE_URL = 'https://notes.vn/article/bao-tang-dan-toc-hoc-viet-nam/';

export type BronzeDrumPhotoCategory =
  | 'kien-truc'
  | 'so-do'
  | 'cau-thang-khong-gian'
  | 'chuyen-gia-phap'
  | 'trung-bay-hien-nay';

export interface NotesPhotoItem {
  id: string;
  sectionId: BronzeDrumPhotoCategory;
  title: string;
  caption: string;
  credit: string;
  image: string;
  imageAlt: string;
}

export interface GardenPhotoItem {
  id: string;
  groupId: 'nha-dai-nha-rong' | 'nha-cham' | 'khong-gian-vuon';
  title: string;
  caption: string;
  credit: string;
  image: string;
  imageAlt: string;
}

export const BRONZE_DRUM_CATEGORIES: Array<{
  id: BronzeDrumPhotoCategory;
  label: string;
}> = [
  { id: 'kien-truc', label: 'Kiến trúc & Mặt tiền' },
  { id: 'so-do', label: 'Sơ đồ 2 tầng' },
  { id: 'cau-thang-khong-gian', label: 'Cầu thang & Thông tầng' },
  { id: 'chuyen-gia-phap', label: 'Chuyên gia Pháp (Mục nhỏ)' },
  { id: 'trung-bay-hien-nay', label: 'Trưng bày hiện nay' },
];

export const BRONZE_DRUM_DATA = {
  overview: {
    code: 'KHU A · KIẾN TRÚC & KHÔNG GIAN TRƯNG BÀY',
    title: 'Tòa Trống Đồng — Kiến trúc & Không gian 54 Dân tộc',
    subtitle: 'Công trình khởi nguồn của Bảo tàng Dân tộc học Việt Nam (khai trương 12/11/1997)',
    heroImage: '/images/toa-trong-dong/01-mat-tien-cong.jpg',
    heroAlt: 'Bậc rộng dẫn tới lối vào lùi dưới mặt tiền cong của Tòa Trống Đồng',
    heroCredit: 'Ảnh: Rungbachduong / Wikimedia Commons, CC BY-SA 3.0 (via NOTES)',
    stats: [
      { value: '12/11/1997', label: 'Ngày khai trương chính thức' },
      { value: '~2.000 m²', label: 'Diện tích trưng bày 2 tầng' },
      { value: '12 phần', label: 'Không gian thường xuyên theo ngữ hệ' },
      { value: '25.000 → 30.000', label: 'Hiện vật từ mở cửa đến 2015' },
    ],
    introParagraphs: [
      'Tòa Trống Đồng là khối nhà cong màu trắng ở mặt tiền khuôn viên rộng khoảng 4,5 ha trên đường Nguyễn Văn Huyên. Kiến trúc sư Hà Đức Lịnh — người Tày tại Công ty Xây dựng nhà ở và công trình công cộng thuộc Bộ Xây dựng — lấy hình trống đồng Đông Sơn làm gốc cho khối nhà hai tầng này.',
      'Ý tưởng về một bảo tàng dân tộc học riêng có từ đầu thập niên 1970 khi nhà dân tộc học Pháp Georges Condominas cùng Musée de l’Homme đưa ra phác thảo đầu tiên. Từ năm 1981, ông Nguyễn Văn Huy bắt tay chuẩn bị, trực tiếp đi sưu tầm hiện vật ở vùng sâu từ năm 1983. Cuối năm 1987 dự án được phê duyệt, lấy góp ý của chuyên gia Mỹ, Pháp, Nhật, Hà Lan trước khi khởi công giai đoạn 1989–1990.',
      'Đứng từ sân nhìn lên là bậc thang rộng dẫn vào khoảng lùi dưới mảng tường cong, nổi bật dải kính ngang sát mái vươn cùng hai cụm ô kính đứng kẹp hai bên cửa — công trình mở đầu hoàn chỉnh nhất cho diện mạo Bảo tàng Dân tộc học Việt Nam.',
    ],
  },
  floorPlanSection: {
    title: 'Mặt bằng hình rẻ quạt & Sơ đồ tham quan 2 tầng',
    paragraphs: [
      'Mặt bằng tòa nhà có hình rẻ quạt ôm quanh một khoảng sân trong. Ở chuôi quạt là sảnh tròn đặt quầy thông tin và chỗ gửi đồ; ngay phía trên là khoảng thông tầng tròn để đứng dưới sảnh có thể nhìn thấy tầng hai, hai cầu thang xoắn đặt trong hai khối trụ nhỏ bám hai bên.',
      'Theo sơ đồ tham quan hiện nay, từ sảnh tầng một khách rẽ trái đi dọc vành cung qua không gian Người Việt (Kinh) rồi Mường – Thổ – Chứt và trở lại sảnh ở phía phải. Lên tầng hai bằng cầu thang bên phải, khách đi ngược chiều qua Thái – Kađai, Hmông – Dao, Hán – Tạng, Môn – Khơ-me đến Chăm – Hoa – Khơ-me trước khi xuống bằng cầu thang bên trái.',
    ],
    diagrams: [
      {
        title: 'Sơ đồ tham quan Tầng 1',
        image: '/images/toa-trong-dong/03-so-do-tang-1.jpg',
        caption: 'Sơ đồ tham quan tầng 1 — hình rẻ quạt từ sảnh rẽ trái qua người Việt, Mường – Thổ – Chứt.',
        credit: 'Nguồn: Bảo tàng Dân tộc học Việt Nam (via NOTES)',
      },
      {
        title: 'Sơ đồ tham quan Tầng 2',
        image: '/images/toa-trong-dong/04-so-do-tang-2.jpg',
        caption: 'Sơ đồ tham quan tầng 2 — hành trình vòng cung qua các ngữ hệ và không gian giao lưu.',
        credit: 'Nguồn: Bảo tàng Dân tộc học Việt Nam (via NOTES)',
      },
    ],
  },
  interiorSection: {
    title: 'Hai cầu thang xoắn, Sân trong & Giải pháp ánh sáng',
    paragraphs: [
      'Hai cầu thang xoắn dẫn lên tầng hai nằm trong khối trụ gần như toàn kính, chia nhịp bằng những lá tường trắng đứng sát nhau mở tầm nhìn ra vườn cọ và mặt hồ. Bản thang bê tông trát trắng uốn cong, bậc lát đá mài đỏ nâu nẹp đồng cùng tay vịn gỗ dày chạy liền theo đường xoắn gợi dáng cầu thang nhà sàn truyền thống.',
      'Trong quá trình thi công, phương án ban đầu dự kiến mở tám, chín cửa ra vào và hai, ba chục cửa sổ theo kiểu “dải quạt” đã được ông Nguyễn Văn Huy điều chỉnh: đóng bớt cửa sổ nắng gắt để gom khách về một lối chung và bảo vệ hiện vật. Ánh sáng tự nhiên dịu nhẹ được đưa vào qua dải cửa sổ cao sát trần, còn không gian tủ trưng bày sử dụng đèn rọi chuyên dụng.',
    ],
    stats: [
      { label: 'Diện tích trưng bày', value: '~2.000 m²' },
      { label: 'Kho lưu giữ hiện vật', value: '~700 m²' },
      { label: 'Thư viện & kỹ thuật', value: 'Tiền thân từ 1979' },
    ],
  },
  frenchCooperationSubsection: {
    badge: 'MỤC NHỎ · HỢP TÁC VIỆT – PHÁP',
    title: 'Trưng bày cùng các chuyên gia Pháp',
    subtitle: 'Một mục nhỏ quan trọng trong quá trình dựng trưng bày Tòa Trống Đồng từ năm 1992',
    paragraphs: [
      'Từ năm 1992, phía Việt Nam hợp tác cùng Trung tâm Nghiên cứu Khoa học Quốc gia Pháp (CNRS). Nhà dân tộc học Christine Hemmet (phòng Châu Á của Musée de l’Homme) được Bộ Ngoại giao Pháp cử sang phối hợp, còn kiến trúc sư Véronique Dollfus đảm nhận thiết kế trưng bày thường xuyên. Tổng kinh phí xây dựng khoảng 3 triệu USD, trong đó khoảng một phần ba do các cơ quan và quỹ của Pháp hỗ trợ, kèm chương trình đào tạo cán bộ Việt Nam về bảo quản, dân tộc học, dân tộc âm nhạc học và phục chế.',
      'Khi mới mở cửa, bảo tàng quy tụ khoảng 25.000 hiện vật sắp xếp theo ngữ hệ, chú thích ba ngôn ngữ Việt – Pháp – Anh cùng ảnh và âm nhạc điền dã. Nhóm chuyên gia Pháp – Việt đặc biệt chú trọng kể câu chuyện đời sống thường ngày qua bối cảnh sử dụng thực tế — tiêu biểu như chiếc xe đạp chở đó đan của ông Phạm Đăng Úy, không gian tái hiện lễ Lẩu then của người Tày hay hệ thống tủ kính âm tường chia nhịp theo đường cong vành quạt.',
    ],
    highlights: [
      'Đối tác chính: CNRS & Musée de l’Homme (Christine Hemmet), KTS trưng bày Véronique Dollfus',
      'Kinh phí ~3 triệu USD (~1/3 từ Pháp) kèm đào tạo bảo quản & phục chế',
      'Trình bày ba ngôn ngữ Việt – Pháp – Anh với bối cảnh đời sống chân thực',
    ],
    photoIds: ['td-10', 'td-11', 'td-12'],
  },
  todaySection: {
    title: 'Tòa Trống Đồng hôm nay',
    paragraphs: [
      'Trong Tòa Trống Đồng hiện nay, trưng bày thường xuyên gồm 12 phần nối tiếp từ “Giới thiệu chung” đến “Giao lưu văn hóa” (nhóm Nam Đảo được tách riêng) bên cạnh hai không gian dành cho các chuyên đề trưng bày nhất thời như trưng bày kết hợp với Bảo tàng Dân gian Quốc gia Hàn Quốc.',
      'Tường trắng, sàn đá mài đỏ nâu cùng bục và bàn tủ kính sơn cam, đỏ tạo nên bảng màu ấm. Ngay lối vào phần Giới thiệu chung là hai cột vàng đất và bức tường đỏ in lời chào đa ngôn ngữ cùng chân dung cư dân các dân tộc, dẫn khách vào hành trình vòng cung qua 54 dân tộc trước khi quay lại sảnh trung tâm.',
    ],
    photoIds: ['td-13', 'td-14', 'td-15'],
  },
  photos: [
    {
      id: 'td-01',
      sectionId: 'kien-truc',
      title: 'Bậc thềm & Mặt tiền cong Tòa Trống Đồng',
      caption: 'Bậc rộng dẫn tới lối vào lùi dưới mặt tiền cong của Tòa Trống Đồng (chụp ngày 18/6/2006).',
      credit: 'Ảnh: Rungbachduong / Wikimedia Commons, CC BY-SA 3.0',
      image: '/images/toa-trong-dong/01-mat-tien-cong.jpg',
      imageAlt: 'Bậc rộng dẫn tới lối vào lùi dưới mặt tiền cong của Tòa Trống Đồng',
    },
    {
      id: 'td-02',
      sectionId: 'kien-truc',
      title: 'Tòa Trống Đồng nhìn từ sân (2008)',
      caption: 'Tòa Trống Đồng nhìn từ sân bảo tàng với dải kính ngang sát mái vươn (chụp ngày 24/12/2008).',
      credit: 'Ảnh: Nam Hy Hoàng Phong / Wikimedia Commons, CC BY 3.0',
      image: '/images/toa-trong-dong/02-nhin-tu-san.jpg',
      imageAlt: 'Tòa Trống Đồng nhìn từ sân, ngày 24/12/2008',
    },
    {
      id: 'td-03',
      sectionId: 'so-do',
      title: 'Sơ đồ tham quan Tầng 1',
      caption: 'Sơ đồ tham quan tầng 1 — bố cục hình rẻ quạt với 12 không gian và lối rẽ trái từ sảnh tròn.',
      credit: 'Nguồn: Bảo tàng Dân tộc học Việt Nam',
      image: '/images/toa-trong-dong/03-so-do-tang-1.jpg',
      imageAlt: 'Sơ đồ tham quan tầng 1 Tòa Trống Đồng',
    },
    {
      id: 'td-04',
      sectionId: 'so-do',
      title: 'Sơ đồ tham quan Tầng 2',
      caption: 'Sơ đồ tham quan tầng 2 — tuyến tham quan ngược chiều vòng cung qua các ngữ hệ miền núi và Nam Bộ.',
      credit: 'Nguồn: Bảo tàng Dân tộc học Việt Nam',
      image: '/images/toa-trong-dong/04-so-do-tang-2.jpg',
      imageAlt: 'Sơ đồ tham quan tầng 2 Tòa Trống Đồng',
    },
    {
      id: 'td-05',
      sectionId: 'cau-thang-khong-gian',
      title: 'Chiếu nghỉ cầu thang với mặt kính chia lá tường trắng',
      caption: 'Chiếu nghỉ cầu thang, mặt kính cong chia bằng những lá tường trắng nhìn ra khuôn viên xanh.',
      credit: 'Ảnh: Anh Nguyên (NOTES)',
      image: '/images/toa-trong-dong/05-chieu-nghi-cau-thang.jpg',
      imageAlt: 'Chiếu nghỉ cầu thang, mặt kính cong chia bằng những lá tường trắng',
    },
    {
      id: 'td-06',
      sectionId: 'cau-thang-khong-gian',
      title: 'Cầu thang xoắn đá mài đỏ nâu & tay vịn gỗ',
      caption: 'Cầu thang xoắn với bậc đá mài đỏ nâu, mép bậc nẹp đồng và tay vịn gỗ dày gợi dáng nhà sàn.',
      credit: 'Ảnh: Anh Nguyên (NOTES)',
      image: '/images/toa-trong-dong/06-cau-thang-xoan.jpg',
      imageAlt: 'Cầu thang xoắn với bậc đá mài đỏ nâu, mép bậc nẹp đồng và tay vịn gỗ',
    },
    {
      id: 'td-07',
      sectionId: 'cau-thang-khong-gian',
      title: 'Lòng thang xoắn hướng ra vườn cọ và mặt hồ',
      caption: 'Nhìn xuống lòng thang xoắn; qua khung kính là vườn cây và mặt hồ trong khuôn viên.',
      credit: 'Ảnh: Anh Nguyên (NOTES)',
      image: '/images/toa-trong-dong/07-long-thang-xoan.jpg',
      imageAlt: 'Nhìn xuống lòng thang xoắn, ngoài kính là vườn và mặt hồ',
    },
    {
      id: 'td-08',
      sectionId: 'cau-thang-khong-gian',
      title: 'Cầu thang bên trong Tòa Trống Đồng',
      caption: 'Không gian cầu thang kết nối sảnh tròn tầng trệt với hành lang tầng hai.',
      credit: 'Ảnh: Triệu Chiến (NOTES)',
      image: '/images/toa-trong-dong/08-cau-thang-ben-trong.jpg',
      imageAlt: 'Cầu thang bên trong Tòa Trống Đồng',
    },
    {
      id: 'td-09',
      sectionId: 'cau-thang-khong-gian',
      title: 'Hành lang vòng quanh khoảng thông tầng tròn',
      caption: 'Hành lang vòng tầng trên quanh khoảng thông tầng; phía bên kia là ngôi nhà mái tranh dựng trong gian trưng bày.',
      credit: 'Ảnh: Anh Nguyên (NOTES)',
      image: '/images/toa-trong-dong/09-hanh-lang-thong-tang.jpg',
      imageAlt: 'Hành lang vòng tầng trên quanh khoảng thông tầng Tòa Trống Đồng',
    },
    {
      id: 'td-10',
      sectionId: 'chuyen-gia-phap',
      title: 'Xe đạp chở đó và đồ đan của ông Phạm Đăng Úy',
      caption: 'Xe đạp chở đó và đồ đan trong trưng bày thường xuyên — câu chuyện nghề thủ công vùng đồng bằng sông Hồng.',
      credit: 'Ảnh: Daderot / Wikimedia Commons, CC0 1.0',
      image: '/images/toa-trong-dong/10-xe-dap-cho-do.jpg',
      imageAlt: 'Xe đạp chở đó và đồ đan trong trưng bày thường xuyên',
    },
    {
      id: 'td-11',
      sectionId: 'chuyen-gia-phap',
      title: 'Không gian tái hiện lễ Lẩu then của người Tày',
      caption: 'Cảnh lễ Lẩu then của người Tày dựng trên bục lót phên, kèm bảng chú thích ba thứ tiếng Việt – Pháp – Anh.',
      credit: 'Ảnh: Anh Nguyên (NOTES)',
      image: '/images/toa-trong-dong/11-le-lau-then-tay.jpg',
      imageAlt: 'Cảnh lễ lẩu then của người Tày trên bục lót phên',
    },
    {
      id: 'td-12',
      sectionId: 'chuyen-gia-phap',
      title: 'Tủ kính âm tường thiết kế theo vành cung',
      caption: 'Tủ kính âm tường, khung gỗ sẫm với đèn rọi bố trí ngay bên trong tủ bảo vệ hiện vật.',
      credit: 'Ảnh: Anh Nguyên (NOTES)',
      image: '/images/toa-trong-dong/12-tu-kinh-am-tuong.jpg',
      imageAlt: 'Tủ kính âm tường, khung gỗ sẫm, đèn đặt ngay trong tủ',
    },
    {
      id: 'td-13',
      sectionId: 'trung-bay-hien-nay',
      title: 'Không gian trưng bày nhất thời',
      caption: 'Một chuyên đề trưng bày nhất thời (tư liệu hợp tác cùng Bảo tàng Dân gian Quốc gia Hàn Quốc).',
      credit: 'Ảnh: Anh Nguyên (NOTES)',
      image: '/images/toa-trong-dong/13-trung-bay-nhat-thoi.jpg',
      imageAlt: 'Không gian trưng bày nhất thời tại Tòa Trống Đồng',
    },
    {
      id: 'td-14',
      sectionId: 'trung-bay-hien-nay',
      title: 'Lối vào phần Giới thiệu chung',
      caption: 'Lối từ sảnh vào phần Giới thiệu chung với hai cột vàng đất và bức tường đỏ in lời chào đa ngôn ngữ.',
      credit: 'Ảnh: Anh Nguyên (NOTES)',
      image: '/images/toa-trong-dong/14-loi-vao-gioi-thieu-chung.jpg',
      imageAlt: 'Lối từ sảnh vào phần giới thiệu chung Tòa Trống Đồng',
    },
    {
      id: 'td-15',
      sectionId: 'trung-bay-hien-nay',
      title: 'Bàn tủ kính sơn đỏ & hiện vật gắn tường trắng',
      caption: 'Hệ thống bàn tủ kính sơn đỏ trưng bày tư liệu giấy cùng hiện vật gắn trên tường trắng.',
      credit: 'Ảnh: Anh Nguyên (NOTES)',
      image: '/images/toa-trong-dong/15-ban-tu-kinh-son-do.jpg',
      imageAlt: 'Bàn tủ kính sơn đỏ và hiện vật gắn trên tường trắng',
    },
  ] as NotesPhotoItem[],
};

export const ARCHITECTURE_GARDEN_GROUPS: Array<{
  id: GardenPhotoItem['groupId'];
  label: string;
}> = [
  { id: 'nha-dai-nha-rong', label: 'Nhà dài & Nhà rông' },
  { id: 'nha-cham', label: 'Kiến trúc Nhà người Chăm' },
  { id: 'khong-gian-vuon', label: 'Không gian Vườn' },
];

export const ARCHITECTURE_GARDEN_DATA = {
  overview: {
    code: 'KHU C · KHÔNG GIAN TRƯNG BÀY NGOÀI TRỜI',
    title: 'Vườn Kiến trúc Dân gian — 10 Ngôi nhà Truyền thống',
    subtitle: 'Khu vườn rộng khoảng 2 ha tái hiện kiến trúc bản địa của 10 dân tộc Việt Nam',
    heroImage: '/images/vuon-kien-truc/01-nha-dai-ede.jpg',
    heroAlt: 'Nhà dài Ê Đê trong khu trưng bày ngoài trời Bảo tàng Dân tộc học Việt Nam',
    heroCredit: 'Ảnh: Rungbachduong / Wikimedia Commons, CC BY-SA 3.0 (via NOTES)',
    stats: [
      { value: '~2 ha', label: 'Diện tích khu vườn' },
      { value: '1998 – 2006', label: 'Giai đoạn hình thành' },
      { value: '10 công trình', label: 'Của 10 dân tộc Việt Nam' },
      { value: '42,5 m × 6 m', label: 'Kích thước Nhà dài Ê Đê' },
    ],
    introParagraphs: [
      'Ngay từ đầu thập niên 1980, những người xây dựng Bảo tàng Dân tộc học Việt Nam đã ấp ủ một không gian trưng bày ngoài trời. Khu vườn rộng khoảng 2 ha được hình thành dần từ năm 1998 đến năm 2006 với mười công trình kiến trúc dân gian của mười dân tộc, vừa mang nội dung trưng bày riêng, vừa là không gian dạo chơi và sinh hoạt cộng đồng.',
      'Khác với tuyến tham quan theo vành cung và mũi tên bên trong Tòa Trống Đồng, khi bước theo những lối dạo từ sảnh ra vườn, du khách hoàn toàn tự do lựa chọn điểm dừng chân và nhịp độ khám phá theo sở thích.',
    ],
  },
  featuredHouses: [
    {
      id: 'nha-dai-ede',
      title: 'Nhà dài của người Ê Đê',
      subtitle: 'Dựng năm 2000 · Dài 42,5 m · Rộng 6 m · Sàn cao 1,1 m',
      summary:
        'Công trình được dựng theo nguyên mẫu ngôi nhà năm 1967 của gia đình bà H’Đách Êban ở buôn Ky (Buôn Ma Thuột), thể hiện trọn vẹn cấu trúc không gian sinh hoạt mẫu hệ đặc trưng của đồng bào Ê Đê ở Tây Nguyên.',
      image: '/images/vuon-kien-truc/01-nha-dai-ede.jpg',
      imageAlt: 'Nhà dài Ê Đê trong khu trưng bày ngoài trời, chụp ngày 18/6/2006',
    },
    {
      id: 'nha-rong-bana',
      title: 'Nhà rông của người Ba Na',
      subtitle: 'Dựng năm 2003 · Nguyên mẫu làng Kon Rbàng (xã Ngọk Bay, Quảng Ngãi)',
      summary:
        'Dựng ba năm sau Nhà dài Ê Đê theo nguyên mẫu nhà rông làng Kon Rbàng do chính nghệ nhân và người dân làng Kon Rbàng thực hiện. Nguyên phó giám đốc bảo tàng Lưu Hùng từng nhấn mạnh giá trị độc bản của mái nhà rông cao vút này.',
      image: '/images/vuon-kien-truc/02-nha-rong-bana.jpg',
      imageAlt: 'Nhà rông Ba Na trong khu nhà truyền thống',
    },
  ],
  chamShowcase: {
    title: 'Kiến trúc Nhà ở truyền thống người Chăm (6 góc khảo sát chi tiết)',
    description:
      'Mỗi công trình trong vườn mang theo đúng vật liệu và kỹ thuật dựng từ chính địa phương xuất xứ. Ngôi nhà người Chăm gây ấn tượng với hệ tường trát đất dày đặt trên khung gỗ kê trên những khối đá tảng, hàng hiên chạy dọc thân nhà che bằng song gỗ đứng cùng phần trần phên dưới mái ngói.',
  },
  otherHousesNote: {
    title: 'Không gian mở & 10 ngôi nhà dân gian trong vườn',
    description:
      'Ngoài Nhà dài Ê Đê, Nhà rông Ba Na và Nhà người Chăm, khuôn viên 2 ha còn quy tụ nhà mồ Gia Rai với cụm tượng gỗ dân gian, cùng kiến trúc truyền thống của người Dao, Hmông, Khơ-me, Tày, Giáy, Cơ-tu và Hà Nhì — tạo thành điểm hẹn nghiên cứu, ký họa và trải nghiệm văn hóa giữa lòng Thủ đô.',
    items: [
      'Nhà dài Ê Đê (Tây Nguyên)',
      'Nhà rông Ba Na (Kon Rbàng)',
      'Nhà người Chăm (Tường đất kê đá)',
      'Nhà mồ Gia Rai (Tượng gỗ)',
      'Nhà người Dao & Hmông',
      'Nhà người Khơ-me & Cơ-tu',
      'Nhà người Tày & Giáy',
      'Nhà trình tường Hà Nhì',
    ],
  },
  photos: [
    {
      id: 'vk-01',
      groupId: 'nha-dai-nha-rong',
      title: 'Nhà dài Ê Đê trong khuôn viên ngoài trời',
      caption: 'Nhà dài Ê Đê dựng năm 2000 theo nguyên mẫu buôn Ky (chụp ngày 18/6/2006).',
      credit: 'Ảnh: Rungbachduong / Wikimedia Commons, CC BY-SA 3.0',
      image: '/images/vuon-kien-truc/01-nha-dai-ede.jpg',
      imageAlt: 'Nhà dài Ê Đê trong khu trưng bày ngoài trời',
    },
    {
      id: 'vk-02',
      groupId: 'nha-dai-nha-rong',
      title: 'Nhà rông Ba Na cao vút giữa khu vườn',
      caption: 'Nhà rông Ba Na trong khu nhà truyền thống (dựng năm 2003 theo nguyên mẫu làng Kon Rbàng).',
      credit: 'Ảnh: Anh Nguyên (NOTES)',
      image: '/images/vuon-kien-truc/02-nha-rong-bana.jpg',
      imageAlt: 'Nhà rông Ba Na trong khu nhà truyền thống',
    },
    {
      id: 'vk-03',
      groupId: 'nha-cham',
      title: 'Toàn cảnh Nhà người Chăm',
      caption: 'Nhà người Chăm ở khu trưng bày kiến trúc nhà ở truyền thống các dân tộc.',
      credit: 'Ảnh: Triệu Chiến (NOTES)',
      image: '/images/vuon-kien-truc/03-nha-cham-tong-the.jpg',
      imageAlt: 'Nhà người Chăm trong Vườn Kiến trúc Bảo tàng Dân tộc học',
    },
    {
      id: 'vk-04',
      groupId: 'nha-cham',
      title: 'Hiên chạy dọc Nhà người Chăm',
      caption: 'Hiên chạy dọc thân nhà Chăm, che chắn bằng hàng song gỗ đứng đều đặn.',
      credit: 'Ảnh: Triệu Chiến (NOTES)',
      image: '/images/vuon-kien-truc/04-hien-nha-cham.jpg',
      imageAlt: 'Hiên nhà Chăm tại Bảo tàng Dân tộc học',
    },
    {
      id: 'vk-05',
      groupId: 'nha-cham',
      title: 'Tường đất và hệ mái Nhà người Chăm',
      caption: 'Tường trát đất dày kết hợp hệ mái ngói tạo độ thoáng mát đặc trưng.',
      credit: 'Ảnh: Triệu Chiến (NOTES)',
      image: '/images/vuon-kien-truc/05-tuong-dat-mai-nha-cham.jpg',
      imageAlt: 'Tường đất và mái nhà Chăm',
    },
    {
      id: 'vk-06',
      groupId: 'nha-cham',
      title: 'Lan can gỗ và móng đá Nhà người Chăm',
      caption: 'Chi tiết lan can gỗ và kết cấu móng đá kê đỡ phần hiên nhà Chăm.',
      credit: 'Ảnh: Triệu Chiến (NOTES)',
      image: '/images/vuon-kien-truc/06-lan-can-mong-da-cham.jpg',
      imageAlt: 'Lan can gỗ và móng đá nhà Chăm',
    },
    {
      id: 'vk-07',
      groupId: 'nha-cham',
      title: 'Chân tường đất kê trên đá tảng',
      caption: 'Chân tường đất và hệ khung gỗ kê trên những khối đá tảng tránh ẩm mốc.',
      credit: 'Ảnh: Triệu Chiến (NOTES)',
      image: '/images/vuon-kien-truc/07-chan-tuong-ke-da-cham.jpg',
      imageAlt: 'Chân tường đất nhà Chăm kê trên đá',
    },
    {
      id: 'vk-08',
      groupId: 'nha-cham',
      title: 'Kết cấu kèo & trần phên mái Nhà người Chăm',
      caption: 'Cận cảnh kết cấu khung kèo gỗ và lớp trần phên nằm dưới mái ngói.',
      credit: 'Ảnh: Triệu Chiến (NOTES)',
      image: '/images/vuon-kien-truc/08-ket-cau-mai-cham.jpg',
      imageAlt: 'Kết cấu mái nhà Chăm',
    },
    {
      id: 'vk-09',
      groupId: 'khong-gian-vuon',
      title: 'Không gian học tập & ký họa ngoài vườn',
      caption: 'Sinh viên vẽ ký họa trước một ngôi nhà sàn trong khu nhà truyền thống.',
      credit: 'Ảnh: Anh Nguyên (NOTES)',
      image: '/images/vuon-kien-truc/09-sinh-vien-ky-hoa-vuon.jpg',
      imageAlt: 'Sinh viên vẽ ký họa trước một ngôi nhà sàn trong khu nhà truyền thống',
    },
  ] as GardenPhotoItem[],
};
