export type VisitorPageId =
  | 'home'
  | 'trung-bay'
  | 'toa-trong-dong'
  | 'vuon-kien-truc'
  | 'suu-tap'
  | 'co-vat'
  | 'hien-vat-toa-canh-dieu'
  | 'hien-vat'
  | 'tra-cuu-co-vat'
  | 'knowledge-graph'
  | 'dat-ve'
  | 'tham-quan';

export interface VisitorRouteMeta {
  id: VisitorPageId;
  hash: string;
  label: string;
  pageTitle: string;
}

export const VISITOR_ROUTES: VisitorRouteMeta[] = [
  { id: 'home', hash: '#/', label: 'Trang chủ', pageTitle: 'Trang chủ' },
  { id: 'trung-bay', hash: '#/trung-bay', label: 'Trưng bày', pageTitle: 'Không gian Trưng bày' },
  {
    id: 'toa-trong-dong',
    hash: '#/toa-trong-dong',
    label: 'Tòa Trống Đồng',
    pageTitle: 'Kiến trúc Tòa Trống Đồng',
  },
  {
    id: 'vuon-kien-truc',
    hash: '#/vuon-kien-truc',
    label: 'Vườn Kiến trúc',
    pageTitle: 'Vườn Kiến trúc Dân gian',
  },
  { id: 'suu-tap', hash: '#/suu-tap', label: 'Sưu tập', pageTitle: 'Sưu tập Hiện vật' },
  { id: 'co-vat', hash: '#/co-vat', label: 'Cổ vật', pageTitle: 'Cổ vật & Bảo vật' },
  {
    id: 'hien-vat-toa-canh-dieu',
    hash: '#/hien-vat-toa-canh-dieu',
    label: 'Hiện vật Tòa Cánh Diều',
    pageTitle: 'Hiện vật Tòa Cánh Diều',
  },
  {
    id: 'tra-cuu-co-vat',
    hash: '#/tra-cuu-co-vat',
    label: 'Tra cứu Cổ vật',
    pageTitle: 'Tra cứu Cổ vật qua Ảnh',
  },
  {
    id: 'knowledge-graph',
    hash: '#/knowledge-graph',
    label: 'Đồ thị Tri thức',
    pageTitle: 'Đồ thị Tri thức',
  },
  { id: 'dat-ve', hash: '#/dat-ve', label: 'Đặt vé', pageTitle: 'Đặt vé Tham quan' },
  { id: 'tham-quan', hash: '#/tham-quan', label: 'Tham quan', pageTitle: 'Thông tin Tham quan' },
];
