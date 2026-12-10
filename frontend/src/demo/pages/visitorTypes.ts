export type VisitorPageId =
  | 'home'
  | 'trung-bay'
  | 'suu-tap'
  | 'co-vat'
  | 'hien-vat-toa-canh-dieu'
  | 'hien-vat'
  | 'tra-cuu-co-vat'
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
  { id: 'dat-ve', hash: '#/dat-ve', label: 'Đặt vé', pageTitle: 'Đặt vé Tham quan' },
  { id: 'tham-quan', hash: '#/tham-quan', label: 'Tham quan', pageTitle: 'Thông tin Tham quan' },
];
