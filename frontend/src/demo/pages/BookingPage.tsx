import { useVisitorLanguage, useVisitorText } from '../visitorLanguage';
import { useState } from 'react';
import { AlertCircle, CheckCircle2, Mail, Phone, QrCode, Ticket, Users } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { createTicketBooking } from '../ticketApi';
import { OFFICIAL_BOOKING_TIERS, OFFICIAL_TICKET_TIERS } from '../vmeData';
import { CancelTicketForm } from './CancelTicketForm';
import type { VisitorPageId } from './visitorTypes';

const SAMPLE_TICKET_CODE = 'VME-GUEST-0830-02';

interface BookingPageProps {
  onNavigate: (page: VisitorPageId) => void;
}

export function BookingPage({ onNavigate }: BookingPageProps) {
  const t = useVisitorText();
  const language = useVisitorLanguage();
  const [selectedTierId, setSelectedTierId] = useState<string>(OFFICIAL_BOOKING_TIERS[0].id);
  const [visitDate, setVisitDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [timeSlot, setTimeSlot] = useState('08:30 – 11:00');
  const [ticketQty, setTicketQty] = useState(2);
  const [visitorName, setVisitorName] = useState('Nguyễn Minh Anh');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [guideLang, setGuideLang] = useState<'none' | 'vi' | 'foreign'>('none');
  const [qrIssuedCode, setQrIssuedCode] = useState<string>(SAMPLE_TICKET_CODE);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [confirmedCode, setConfirmedCode] = useState<string | null>(null);

  const selectedTier =
    OFFICIAL_BOOKING_TIERS.find((t) => t.id === selectedTierId) ?? OFFICIAL_BOOKING_TIERS[0];
  const guideFee = guideLang === 'vi' ? 200000 : guideLang === 'foreign' ? 300000 : 0;
  const totalBookingVnd = selectedTier.unitPrice * ticketQty + guideFee;
  const totalLabel =
    language === 'EN'
      ? `₫${totalBookingVnd.toLocaleString('en-US')}`
      : `${totalBookingVnd.toLocaleString('vi-VN')} ₫`;

  const handleBookTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = visitorName.trim();
    if (!cleanName) {
      setBookingError('Vui lòng nhập họ tên hoặc tên đoàn khách trước khi đặt vé.');
      return;
    }

    setBookingError(null);
    setIsSubmitting(true);

    try {
      const created = await createTicketBooking({
        visitorName: cleanName,
        phone: phone.trim(),
        email: email.trim(),
        visitDate,
        timeSlot,
        tierLabel: selectedTier.label,
        quantity: ticketQty,
        totalAmountVnd: totalBookingVnd,
        guideLang,
        hasGuide: guideLang !== 'none',
      });
      setQrIssuedCode(created.code);
      setConfirmedCode(created.code);
    } catch (err) {
      setConfirmedCode(null);
      setBookingError((err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTicketCancelled = (code: string) => {
    if (code !== qrIssuedCode) return;
    setQrIssuedCode(SAMPLE_TICKET_CODE);
    setConfirmedCode(null);
  };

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
              {t("Trang chủ")}
            </button>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-[#09090B]">{t("Đặt vé")}</span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
            <div className="max-w-2xl space-y-2.5">
              <div className="font-mono text-xs uppercase tracking-widest text-[#78350F]">
                {t("Vé Tham quan Trực tuyến")}
              </div>
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#09090B]">
                {t("Đặt vé & Nhận Thẻ QR Vào cổng")}
              </h1>
              <p className="text-base text-[#475569] leading-relaxed">
                {t("Đăng ký vé cá nhân hoặc theo đoàn (tối đa 30 người/thuyết minh viên) theo đúng biểu giá niêm yết của Bảo tàng Dân tộc học Việt Nam.")}
              </p>
            </div>

            <span className="inline-flex items-center gap-2 rounded-xl border border-[#E4E4E7] bg-white px-4 py-2 text-xs font-medium text-[#27272A]">
              <Ticket className="w-4 h-4 text-[#78350F]" aria-hidden="true" />
              {t("Mở cửa 08:30 – 17:30 (Trừ Thứ Hai)")}
            </span>
          </div>
        </div>

        {/* Booking Form + Live QR Preview */}
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleBookTicket}
            className="lg:col-span-7 rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-8 space-y-5 shadow-xs"
          >
            <div className="border-b border-[#E4E4E7] pb-4">
              <div className="font-mono text-xs uppercase tracking-wider text-[#78350F]">
                {t("Biểu giá vé niêm yết")}
              </div>
              <h2 className="font-serif text-2xl font-semibold text-[#09090B] mt-1">
                {t("Thông tin Đăng ký Vé")}
              </h2>
            </div>

            {bookingError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-700"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{t(bookingError)}</span>
              </div>
            )}

            {confirmedCode && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900"
              >
                <CheckCircle2
                  className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="space-y-0.5">
                  <div className="font-semibold">
                    {t("Đặt vé thành công! Mã vé:")}{' '}
                    <span className="font-mono text-emerald-700">{confirmedCode}</span>
                  </div>
                  <div className="text-emerald-800">
                    {t("Đặt vé thành công! Thông tin đặt vé đã được gửi về Cổng Quản trị Bảo tàng.")}
                  </div>
                </div>
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="booking-name" className="block text-xs font-semibold text-[#09090B]">
                  {t("Họ tên / Tên đoàn khách")}
                </label>
                <input
                  id="booking-name"
                  type="text"
                  value={visitorName}
                  onChange={(e) => setVisitorName(e.target.value)}
                  className="w-full h-11 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-3.5 text-sm text-[#09090B] focus:border-[#18181B] focus:bg-white focus:outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="booking-date" className="block text-xs font-semibold text-[#09090B]">
                  {t("Ngày tham quan (Trừ Thứ Hai)")}
                </label>
                <input
                  id="booking-date"
                  type="date"
                  value={visitDate}
                  onChange={(e) => setVisitDate(e.target.value)}
                  className="w-full h-11 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-3.5 text-sm text-[#09090B] focus:border-[#18181B] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="booking-phone" className="block text-xs font-semibold text-[#09090B]">
                  {t("Số điện thoại liên hệ")}
                </label>
                <input
                  id="booking-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="09xx xxx xxx"
                  className="w-full h-11 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-3.5 text-sm text-[#09090B] placeholder:text-[#94A3B8] focus:border-[#18181B] focus:bg-white focus:outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="booking-email" className="block text-xs font-semibold text-[#09090B]">
                  {t("Email nhận vé")}
                </label>
                <input
                  id="booking-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tenban@email.com"
                  className="w-full h-11 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-3.5 text-sm text-[#09090B] placeholder:text-[#94A3B8] focus:border-[#18181B] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="booking-tier" className="block text-xs font-semibold text-[#09090B]">
                {t("Loại vé áp dụng")}
              </label>
              <select
                id="booking-tier"
                value={selectedTierId}
                onChange={(e) => setSelectedTierId(e.target.value)}
                className="w-full h-11 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-3.5 text-sm text-[#09090B] focus:border-[#18181B] focus:bg-white focus:outline-none cursor-pointer"
              >
                {OFFICIAL_BOOKING_TIERS.map((tier) => (
                  <option key={tier.id} value={tier.id}>
                    {t(tier.label)} — {t(tier.priceLabel)}
                  </option>
                ))}
              </select>
              <p className="text-xs text-[#475569]">{t(selectedTier.note)}</p>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <span className="block text-xs font-semibold text-[#09090B]">
                  {t("Khung giờ (08:30 – 17:30)")}
                </span>
                <div className="grid grid-cols-1 gap-2">
                  {['08:30 – 11:00', '11:00 – 14:00', '14:00 – 17:30'].map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setTimeSlot(slot)}
                      className={`rounded-xl border px-3.5 py-2 text-xs font-mono text-left transition-colors cursor-pointer ${
                        timeSlot === slot
                          ? 'border-[#18181B] bg-[#18181B] text-white font-semibold'
                          : 'border-[#E4E4E7] bg-[#FAFAFA] text-[#18181B] hover:border-[#18181B]/40'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <div className="space-y-2">
                  <label htmlFor="booking-qty" className="block text-xs font-semibold text-[#09090B]">
                    {t("Số lượng khách (Tối đa 30/đoàn)")}
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setTicketQty((q) => Math.max(1, q - 1))}
                      aria-label={t("Giảm số lượng vé")}
                      className="h-11 w-11 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] text-base font-semibold text-[#18181B] hover:bg-white cursor-pointer"
                    >
                      -
                    </button>
                    <input
                      id="booking-qty"
                      type="number"
                      min={1}
                      max={30}
                      value={ticketQty}
                      onChange={(e) =>
                        setTicketQty(Math.min(30, Math.max(1, Number(e.target.value) || 1)))
                      }
                      className="h-11 w-20 rounded-xl border border-[#E4E4E7] bg-white text-center font-mono text-sm font-semibold text-[#09090B]"
                    />
                    <button
                      type="button"
                      onClick={() => setTicketQty((q) => Math.min(30, q + 1))}
                      aria-label={t("Tăng số lượng vé")}
                      className="h-11 w-11 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] text-base font-semibold text-[#18181B] hover:bg-white cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="booking-guide" className="block text-xs font-semibold text-[#09090B]">
                    {t("Thuê thuyết minh viên theo đoàn")}
                  </label>
                  <select
                    id="booking-guide"
                    value={guideLang}
                    onChange={(e) => setGuideLang(e.target.value as 'none' | 'vi' | 'foreign')}
                    className="w-full h-11 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-3 text-xs text-[#09090B] cursor-pointer"
                  >
                    <option value="none">{t("Tự tham quan (0 ₫)")}</option>
                    <option value="vi">{t("Thuyết minh Tiếng Việt (+200.000 ₫)")}</option>
                    <option value="foreign">{t("Thuyết minh Ngoại ngữ (+300.000 ₫)")}</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#E4E4E7] flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs text-[#475569]">{t("Tổng tạm tính (Niêm yết VME)")}</div>
                <div className="font-serif text-2xl font-semibold text-[#09090B]">
                  {totalLabel}
                </div>
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 rounded-xl bg-[#18181B] px-5 py-3 text-xs font-semibold text-white hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <QrCode className="w-4 h-4 text-amber-300" aria-hidden="true" />
                {isSubmitting ? t("Đang xác nhận đặt vé...") : t("Tạo Vé QR")}
              </button>
            </div>
          </form>

          {/* QR Preview */}
          <div className="lg:col-span-5 rounded-2xl border border-[#E4E4E7] bg-[#18181B] text-white p-6 sm:p-8 space-y-5 shadow-sm">
            <div className="flex items-center justify-between border-b border-white/15 pb-4">
              <div>
                <span className="font-mono text-[11px] uppercase tracking-widest text-amber-300">
                  {t("Vé Tham quan Điện tử")}
                </span>
                <h2 className="font-serif text-xl font-semibold mt-1">
                  {visitorName || t("Khách tham quan VME")}
                </h2>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 font-mono text-[11px] text-amber-200">
                <Users className="w-3.5 h-3.5" aria-hidden="true" /> {ticketQty} {t("khách")}
              </span>
            </div>

            <div className="flex flex-col items-center justify-center rounded-2xl bg-white p-6 text-[#09090B] space-y-3">
              <QRCodeSVG value={qrIssuedCode} size={160} bgColor="#FFFFFF" fgColor="#18181B" />
              <div className="font-mono text-xs font-semibold tracking-wider text-[#18181B]">
                {qrIssuedCode}
              </div>
            </div>

            <div className="space-y-2 text-xs text-zinc-300">
              <div className="flex justify-between gap-2">
                <span>{t("Ngày & khung giờ:")}</span>
                <strong className="text-white font-mono">
                  {visitDate} · {timeSlot}
                </strong>
              </div>
              <div className="flex justify-between gap-2">
                <span>{t("Hạng vé:")}</span>
                <strong className="text-white text-right">{t(selectedTier.label)}</strong>
              </div>
              {phone.trim() && (
                <div className="flex justify-between gap-2 items-center">
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
                    {t("Số điện thoại:")}
                  </span>
                  <strong className="text-white font-mono">{phone.trim()}</strong>
                </div>
              )}
              {email.trim() && (
                <div className="flex justify-between gap-2 items-center">
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
                    {t("Email nhận vé:")}
                  </span>
                  <strong className="text-white font-mono truncate max-w-[190px]">
                    {email.trim()}
                  </strong>
                </div>
              )}
              <div className="flex justify-between gap-2 pt-1 border-t border-white/10">
                <span>{t("Tổng thanh toán dự kiến:")}</span>
                <strong className="text-amber-300 font-mono">
                  {totalLabel}
                </strong>
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-xl bg-white/10 p-3.5 text-xs text-zinc-200">
              <CheckCircle2 className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                {t("Quý khách vui lòng xuất trình mã QR này tại cổng soát vé khi đến tham quan Bảo tàng.")}
              </span>
            </div>
          </div>
        </div>

        <CancelTicketForm onCancelled={handleTicketCancelled} />

        {/* Official Pricing Reference Strip */}
        <section className="rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-8 space-y-4">
          <h2 className="font-serif text-xl font-semibold text-[#09090B]">
            {t("Bảng Giá vé Niêm yết Chính thức VME")}
          </h2>
          <div className="divide-y divide-[#E4E4E7]">
            {OFFICIAL_TICKET_TIERS.map((tier) => (
              <div
                key={tier.label}
                className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1"
              >
                <div>
                  <div className="text-sm font-semibold text-[#09090B]">{t(tier.label)}</div>
                  <div className="text-xs text-[#475569]">{t(tier.note)}</div>
                </div>
                <div className="font-mono text-sm font-semibold text-[#78350F]">{t(tier.price)}</div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
