import { ArrowRight, Clock, MapPin, Phone, ShieldAlert, Ticket } from 'lucide-react';
import { CONSERVATION_RULES, OFFICIAL_TICKET_TIERS, VME_INFO } from '../vmeData';
import type { VisitorPageId } from './visitorTypes';

interface VisitInfoPageProps {
  onNavigate: (page: VisitorPageId) => void;
}

export function VisitInfoPage({ onNavigate }: VisitInfoPageProps) {
  return (
    <div className="py-10 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Breadcrumb & Header */}
        <div className="space-y-4">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[#475569]">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="hover:text-[#09090B] cursor-pointer"
            >
              Trang chủ
            </button>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-[#09090B]">Thông tin Tham quan</span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
            <div className="max-w-2xl space-y-2.5">
              <div className="font-mono text-xs uppercase tracking-widest text-[#78350F]">
                Hướng dẫn Du khách Thực tế
              </div>
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#09090B]">
                Giờ Mở cửa, Biểu giá Vé &amp; Nội quy Bảo tồn
              </h1>
              <p className="text-base text-[#475569] leading-relaxed">
                Thông tin niêm yết chính thức hỗ trợ du khách lên kế hoạch tham quan Bảo tàng Dân tộc học Việt Nam thuận tiện nhất.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('dat-ve')}
              className="inline-flex items-center gap-2 rounded-xl bg-[#18181B] px-5 py-3 text-xs font-semibold text-white hover:opacity-90 cursor-pointer shrink-0"
            >
              <Ticket className="w-4 h-4 text-amber-300" aria-hidden="true" />
              Đặt vé Tham quan ngay
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-8">
          {/* Ticket Table */}
          <div className="lg:col-span-7 rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-8 space-y-5 shadow-xs">
            <div className="flex items-center justify-between gap-4 border-b border-[#E4E4E7] pb-4">
              <div className="flex items-center gap-2.5">
                <Ticket className="w-5 h-5 text-[#78350F]" aria-hidden="true" />
                <h2 className="font-serif text-xl font-semibold text-[#09090B]">
                  Bảng giá vé &amp; đối tượng ưu đãi
                </h2>
              </div>
              <span className="font-mono text-xs text-[#475569]">VNĐ / lượt</span>
            </div>

            <div className="divide-y divide-[#E4E4E7]">
              {OFFICIAL_TICKET_TIERS.map((tier) => (
                <div
                  key={tier.label}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5"
                >
                  <div>
                    <div className="text-sm font-semibold text-[#09090B]">{tier.label}</div>
                    <div className="text-xs text-[#475569]">{tier.note}</div>
                  </div>
                  <div className="font-mono text-sm font-semibold text-[#78350F] shrink-0">
                    {tier.price}
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 text-xs text-[#3F3F46] space-y-1.5">
              <div className="font-semibold text-[#09090B]">
                Dịch vụ Thuyết minh &amp; Hoạt động cuối tuần
              </div>
              <p>
                • Phí thuyết minh theo đoàn (tối đa 30 người): <strong>200.000 ₫</strong> (Tiếng Việt) / <strong>300.000 ₫</strong> (Tiếng nước ngoài). Có ứng dụng thuyết minh tự động (Audioguide).
              </p>
              <p>
                • Múa rối nước dân gian biểu diễn vào Thứ Bảy &amp; Chủ nhật tại khu vực trước Nhà Việt trong Vườn Kiến trúc.
              </p>
            </div>
          </div>

          {/* Hours, Address & Conservation Rules */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-2xl border border-[#E4E4E7] bg-[#18181B] text-white p-6 sm:p-7 space-y-4">
              <div className="flex items-center gap-2.5">
                <Clock className="w-5 h-5 text-amber-300" aria-hidden="true" />
                <h2 className="font-serif text-xl font-semibold">Thời gian đón khách</h2>
              </div>
              <div className="space-y-2 text-sm text-zinc-200">
                <p className="text-lg font-semibold text-white">{VME_INFO.hours}</p>
                <p>{VME_INFO.closedNote}</p>
                <p className="pt-2 border-t border-white/15 text-xs text-zinc-300 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                  {VME_INFO.address}
                </p>
                <p className="text-xs text-zinc-300 flex items-center gap-2">
                  <Phone className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                  {VME_INFO.phone} · {VME_INFO.email}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-7 space-y-4 shadow-xs">
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="w-5 h-5 text-[#78350F]" aria-hidden="true" />
                <h2 className="font-serif text-xl font-semibold text-[#09090B]">
                  Nội quy Bảo vệ Hiện vật
                </h2>
              </div>
              <ul className="space-y-2.5 text-xs sm:text-sm text-[#3F3F46]">
                {CONSERVATION_RULES.map((rule) => (
                  <li key={rule} className="flex items-start gap-2.5">
                    <span
                      className="mt-2 h-1.5 w-1.5 rounded-full bg-[#18181B] shrink-0"
                      aria-hidden="true"
                    />
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
