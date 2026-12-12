import {
  ArrowRight,
  BookOpen,
  Camera,
  Clock,
  Globe2,
  MapPin,
  MessageSquare,
  Mic,
  Ticket,
} from 'lucide-react';
import { ARTIFACTS_COLLECTION, EXHIBITION_SPACES, VME_INFO, type MuseumArtifact } from '../vmeData';
import type { VisitorPageId } from './visitorTypes';

interface HomePageProps {
  onNavigate: (page: VisitorPageId) => void;
  onSelectArtifact: (artifact: MuseumArtifact) => void;
  onOpenChatbot: () => void;
}

export function HomePage({ onNavigate, onSelectArtifact, onOpenChatbot }: HomePageProps) {
  const featuredArtifacts = ARTIFACTS_COLLECTION.slice(0, 4);

  return (
    <div>
      {/* Hero Editorial Banner */}
      <section className="relative overflow-hidden bg-[#18181B] text-white">
        <div className="absolute inset-0">
          <img
            src="/images/hero-vme.jpg"
            alt="Toàn cảnh Tòa Trống Đồng Bảo tàng Dân tộc học Việt Nam bên hồ sen"
            className="h-full w-full object-cover object-center opacity-60"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/65 to-[#09090B]/35"
          />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20 sm:py-28">
          <div className="max-w-3xl space-y-6">
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-white/20 bg-black/40 backdrop-blur-sm px-3.5 py-1.5 text-xs font-mono uppercase tracking-widest text-amber-200">
              <Globe2 className="w-3.5 h-3.5" aria-hidden="true" />
              Bảo tàng Dân tộc học Việt Nam · Hà Nội
            </div>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight leading-[1.1] text-white">
              Ký ức Sống động của 54 Dân tộc &amp; Kiến trúc Dân gian
            </h1>

            <p className="text-base sm:text-lg text-zinc-200 leading-relaxed max-w-2xl">
              Khám phá không gian <strong>Tòa Trống Đồng</strong>, <strong>Tòa Cánh Diều</strong> và <strong>Vườn Kiến trúc</strong>, tra cứu cổ vật trực tiếp bằng hình ảnh, đặt vé QR và trò chuyện cùng Trợ lý Bảo tàng ở mọi trang.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('trung-bay')}
                className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-[#09090B] shadow-md hover:bg-zinc-100 transition-colors cursor-pointer"
              >
                Khám phá Trưng bày
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('tra-cuu-co-vat')}
                className="inline-flex items-center gap-2 rounded-lg border border-white/40 bg-black/40 backdrop-blur-sm px-5 py-3 text-sm font-semibold text-white hover:bg-white/15 transition-colors cursor-pointer"
              >
                <Camera className="w-4 h-4 text-amber-300" aria-hidden="true" />
                Tra cứu Cổ vật
              </button>
              <button
                type="button"
                onClick={() => onNavigate('dat-ve')}
                className="inline-flex items-center gap-2 rounded-lg border border-amber-300/60 bg-amber-400/15 px-5 py-3 text-sm font-semibold text-amber-200 hover:bg-amber-400/25 transition-colors cursor-pointer"
              >
                <Ticket className="w-4 h-4" aria-hidden="true" />
                Đặt vé Tham quan
              </button>
            </div>

            <div className="pt-6 border-t border-white/15 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs sm:text-sm text-zinc-200">
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                <span>{VME_INFO.hours} (Trừ Thứ Hai)</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Ticket className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                <span>Vé niêm yết: 40.000 ₫ / người lớn</span>
              </div>
              <div className="flex items-center gap-2.5">
                <MapPin className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                <span>{VME_INFO.address}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Heritage Stats Strip */}
      <section aria-label="Chỉ số di sản tiêu biểu" className="border-b border-[#E4E4E7] bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            {VME_INFO.stats.map((stat) => (
              <div key={stat.label} className="space-y-1">
                <div className="font-serif text-3xl sm:text-4xl font-semibold text-[#09090B]">
                  {stat.value}
                </div>
                <div className="text-xs sm:text-sm text-[#475569]">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Highlights: 3 Exhibition Spaces */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <div className="font-mono text-xs uppercase tracking-widest text-[#78350F]">
                Không gian Di sản
              </div>
              <h2 className="font-serif text-3xl font-semibold tracking-tight text-[#09090B]">
                Ba Phân khu Trưng bày Chính
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('trung-bay')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#18181B] hover:text-[#78350F] transition-colors cursor-pointer"
            >
              Xem chi tiết Trưng bày &amp; 5 Ngữ hệ
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {EXHIBITION_SPACES.map((space) => (
              <article
                key={space.id}
                className="group overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white flex flex-col justify-between shadow-xs hover:shadow-md transition-shadow"
              >
                <div>
                  <div className="aspect-[16/10] overflow-hidden bg-[#E8ECF0]">
                    <img
                      src={space.image}
                      alt={space.imageAlt}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-6 space-y-2">
                    <div className="font-mono text-[11px] uppercase tracking-wider text-[#78350F]">
                      {space.code}
                    </div>
                    <h3 className="font-serif text-xl font-semibold text-[#09090B]">{space.name}</h3>
                    <p className="text-xs font-medium text-[#475569]">{space.subtitle}</p>
                    <p className="text-sm text-[#3F3F46] line-clamp-3 leading-relaxed pt-1">
                      {space.summary}
                    </p>
                  </div>
                </div>
                <div className="px-6 pb-6">
                  <button
                    type="button"
                    onClick={() => {
                      const target: VisitorPageId =
                        space.id === 'trong-dong'
                          ? 'toa-trong-dong'
                          : space.id === 'canh-dieu'
                          ? 'hien-vat-toa-canh-dieu'
                          : 'vuon-kien-truc';
                      onNavigate(target);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#18181B] hover:text-[#78350F] cursor-pointer"
                  >
                    Khám phá phân khu
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Highlights: Featured Artifacts */}
      <section className="py-16 sm:py-20 border-t border-[#E4E4E7] bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <div className="font-mono text-xs uppercase tracking-widest text-[#78350F]">
                Hiện vật Tiêu biểu
              </div>
              <h2 className="font-serif text-3xl font-semibold tracking-tight text-[#09090B]">
                Hồ sơ Bộ Sưu tập Văn hóa
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('suu-tap')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#18181B] hover:text-[#78350F] transition-colors cursor-pointer"
            >
              Xem toàn bộ Sưu tập
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredArtifacts.map((item) => (
              <article
                key={item.id}
                className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E4E4E7] bg-[#FAFAFA] hover:shadow-md transition-shadow"
              >
                <div>
                  <div className="aspect-[4/3] overflow-hidden bg-[#F4F4F5] p-2 flex items-center justify-center relative">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="max-h-full max-w-full object-contain rounded"
                    />
                    <span className="absolute top-3 left-3 rounded bg-white/95 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#18181B] shadow-xs">
                      {item.catalogCode}
                    </span>
                  </div>
                  <div className="p-5 space-y-1.5">
                    <div className="font-mono text-[11px] uppercase tracking-wider text-[#78350F]">
                      Dân tộc {item.ethnicGroup}
                    </div>
                    <h3 className="font-serif text-lg font-semibold text-[#09090B]">{item.name}</h3>
                    <p className="text-xs text-[#475569] leading-relaxed line-clamp-2">
                      {item.shortNote}
                    </p>
                  </div>
                </div>
                <div className="px-5 pb-5">
                  <button
                    type="button"
                    onClick={() => onSelectArtifact(item)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#18181B] px-3 py-2 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                    Xem trang hiện vật
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Visitor Smart Services Hub Links */}
      <section className="py-16 sm:py-20 border-t border-[#E4E4E7] bg-[#F4F4F5]/75">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl space-y-2">
            <div className="font-mono text-xs uppercase tracking-widest text-[#78350F]">
              Tiện ích Tham quan
            </div>
            <h2 className="font-serif text-3xl font-semibold tracking-tight text-[#09090B]">
              Dịch vụ Hỗ trợ Du khách
            </h2>
            <p className="text-sm sm:text-base text-[#475569]">
              Tra cứu nhanh hiện vật, đặt vé trực tuyến và hỏi đáp thông tin trong suốt chuyến tham quan.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="rounded-2xl border border-[#E4E4E7] bg-white p-6 flex flex-col justify-between space-y-5 shadow-xs">
              <div className="space-y-3">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#18181B] text-amber-300">
                  <Camera className="w-5 h-5" aria-hidden="true" />
                </span>
                <h3 className="font-serif text-xl font-semibold text-[#09090B]">
                  Tra cứu Cổ vật qua Ảnh
                </h3>
                <p className="text-sm text-[#475569] leading-relaxed">
                  Chụp hoặc tải ảnh hiện vật trước tủ kính để tìm hiểu dân tộc, ngữ hệ và câu chuyện văn hóa.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('tra-cuu-co-vat')}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#18181B] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
              >
                Mở trang Tra cứu Cổ vật
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="rounded-2xl border border-[#E4E4E7] bg-white p-6 flex flex-col justify-between space-y-5 shadow-xs">
              <div className="space-y-3">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#18181B] text-amber-300">
                  <Ticket className="w-5 h-5" aria-hidden="true" />
                </span>
                <h3 className="font-serif text-xl font-semibold text-[#09090B]">
                  Đặt vé &amp; Thẻ QR Tham quan
                </h3>
                <p className="text-sm text-[#475569] leading-relaxed">
                  Chọn loại vé niêm yết (40.000 ₫ / 20.000 ₫ / 10.000 ₫), khung giờ tham quan và nhận thẻ QR nhanh.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('dat-ve')}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#18181B] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
              >
                Đi tới trang Đặt vé
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="rounded-2xl border border-[#E4E4E7] bg-white p-6 flex flex-col justify-between space-y-5 shadow-xs">
              <div className="space-y-3">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#78350F] text-white">
                  <MessageSquare className="w-5 h-5" aria-hidden="true" />
                </span>
                <h3 className="font-serif text-xl font-semibold text-[#09090B]">
                  Trợ lý Hỏi đáp &amp; Giọng nói
                </h3>
                <p className="text-sm text-[#475569] leading-relaxed">
                  Hỏi đáp bằng văn bản, giọng nói (Việt · Anh · Pháp) hoặc gửi ảnh hiện vật bất cứ lúc nào.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenChatbot}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#18181B] bg-white px-4 py-2.5 text-xs font-semibold text-[#18181B] hover:bg-[#F4F4F5] cursor-pointer"
              >
                <Mic className="w-3.5 h-3.5 text-[#78350F]" aria-hidden="true" />
                Mở Trợ lý Bảo tàng ngay
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
