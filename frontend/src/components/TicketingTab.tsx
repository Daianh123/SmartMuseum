import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  QrCode,
  Sparkles,
  Ticket,
  Users,
} from 'lucide-react';
import { api } from '../api';
import type { Booking, SlotsResponse } from '../types';

interface TicketingTabProps {
  onCheckinSuccess: () => void;
}

const VISITOR_TYPES = [
  { id: 'adult', label: 'Người lớn' },
  { id: 'student', label: 'Sinh viên / Học sinh (-35%)' },
  { id: 'child', label: 'Trẻ em < 12 tuổi (-55%)' },
  { id: 'vip', label: 'VIP + Kính AR/Audio' },
];

const INTERESTS = [
  'Tất cả',
  'Cổ đại & Đông Sơn',
  'Triều đại Phong kiến',
  'Nghệ thuật & Gốm sứ',
];

export const TicketingTab: React.FC<TicketingTabProps> = ({ onCheckinSuccess }) => {
  const [visitorType, setVisitorType] = useState('adult');
  const [interest, setInterest] = useState('Tất cả');
  const [visitDate, setVisitDate] = useState('2026-12-05');
  const [quantity, setQuantity] = useState(2);
  const [visitorName, setVisitorName] = useState('Lê Hoàng Minh');
  const [email, setEmail] = useState('hoangminh@museum.vn');

  const [slotsData, setSlotsData] = useState<SlotsResponse | null>(null);
  const [selectedSlotId, setSelectedSlotId] = useState<string>('');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [latestBooking, setLatestBooking] = useState<Booking | null>(null);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);

  const [checkinCode, setCheckinCode] = useState('');
  const [checkinMsg, setCheckinMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const loadSlotsAndBookings = async () => {
    const [s, b] = await Promise.all([
      api.getSlots(visitorType, interest),
      api.getBookings(),
    ]);
    setSlotsData(s);
    setBookings(b);
    if (!selectedSlotId || !s.slots.some((x) => x.id === selectedSlotId)) {
      const rec = s.slots.find((x) => x.ai_recommended) || s.slots[0];
      if (rec) setSelectedSlotId(rec.id);
    }
  };

  useEffect(() => {
    loadSlotsAndBookings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visitorType, interest]);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlotId) return;
    setBookingError(null);
    setBookingLoading(true);
    try {
      const res = await api.createBooking({
        visitor_name: visitorName,
        email,
        visit_date: visitDate,
        slot_id: selectedSlotId,
        visitor_type: visitorType,
        quantity,
        interest,
      });
      setLatestBooking(res);
      setCheckinCode(res.ticket_code);
      await loadSlotsAndBookings();
    } catch (err) {
      setBookingError(err instanceof Error ? err.message : 'Đặt vé thất bại');
    } finally {
      setBookingLoading(false);
    }
  };

  const handleCheckin = async (codeOverride?: string) => {
    const code = (codeOverride ?? checkinCode).trim();
    if (!code) return;
    try {
      const res = await api.checkinTicket(code);
      setCheckinMsg({ ok: true, text: res.message });
      await loadSlotsAndBookings();
      onCheckinSuccess();
    } catch (err) {
      setCheckinMsg({
        ok: false,
        text: err instanceof Error ? err.message : 'Không thể check-in',
      });
    }
  };

  const formatVnd = (n: number) => `${n.toLocaleString('vi-VN')} đ`;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-800 bg-[#11161F] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <Ticket className="w-5 h-5 text-emerald-400" />
            Hệ thống Đặt vé Thông minh — Định giá Động & Điều tiết Luồng khách
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            AI tính toán mức độ đông đúc theo từng khung giờ để điều chỉnh giá (±15%), dự báo thời gian chờ và thiết kế lộ trình cá nhân hóa.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1.5 rounded-full">
          <Sparkles className="w-3.5 h-3.5" />
          Chống ùn tắc giờ cao điểm tự động
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left: Config & Smart Slots */}
        <div className="xl:col-span-7 space-y-5">
          <div className="rounded-2xl border border-slate-800 bg-[#11161F] p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Ngày tham quan</label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                  <input
                    type="date"
                    value={visitDate}
                    onChange={(e) => setVisitDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-[#0B0F16] pl-9 pr-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Đối tượng vé</label>
                <select
                  value={visitorType}
                  onChange={(e) => setVisitorType(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-[#0B0F16] px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                >
                  {VISITOR_TYPES.map((vt) => (
                    <option key={vt.id} value={vt.id}>
                      {vt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1.5">
                Chủ đề quan tâm (AI tự thiết kế lộ trình ít đông nhất)
              </label>
              <div className="flex flex-wrap gap-2">
                {INTERESTS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setInterest(item)}
                    className={`px-3 py-1.5 rounded-xl text-xs border transition cursor-pointer ${
                      interest === item
                        ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                        : 'bg-[#0B0F16] text-slate-300 border-slate-700 hover:border-slate-500'
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Slot Cards */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-400" />
              Chọn Khung giờ Thông minh
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(slotsData?.slots || []).map((slot) => {
                const selected = selectedSlotId === slot.id;
                const barColor =
                  slot.occupancy_pct >= 80
                    ? 'bg-rose-500'
                    : slot.occupancy_pct >= 50
                    ? 'bg-amber-400'
                    : 'bg-emerald-400';
                return (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => setSelectedSlotId(slot.id)}
                    className={`text-left rounded-2xl border p-4 transition cursor-pointer relative ${
                      selected
                        ? 'border-amber-400 bg-amber-500/10 shadow-lg shadow-amber-500/10'
                        : 'border-slate-800 bg-[#11161F] hover:border-slate-700'
                    }`}
                  >
                    {slot.ai_recommended && (
                      <span className="absolute -top-2.5 right-3 rounded-full bg-emerald-500 px-2.5 py-0.5 text-[10px] font-bold text-slate-950 shadow">
                        AI KHUYÊN DÙNG
                      </span>
                    )}
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-white">{slot.label}</div>
                        <div className="text-[11px] text-slate-400">{slot.period}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-bold text-amber-300">
                          {formatVnd(slot.unit_price)}
                        </div>
                        <div
                          className={`text-[10px] font-medium ${
                            slot.dynamic_factor < 1
                              ? 'text-emerald-400'
                              : slot.dynamic_factor > 1
                              ? 'text-rose-400'
                              : 'text-slate-400'
                          }`}
                        >
                          {slot.pricing_tag}
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 space-y-1.5">
                      <div className="flex justify-between text-[11px] text-slate-400">
                        <span>Mật độ: {slot.occupancy_pct}% ({slot.crowd_level})</span>
                        <span>Còn {slot.remaining} vé</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${barColor}`}
                          style={{ width: `${slot.occupancy_pct}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[11px] pt-1 text-slate-300">
                        <span>Chờ dự kiến: ~{slot.wait_minutes} phút</span>
                        <span className="text-emerald-400">Thoải mái: {slot.comfort_score}/100</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Recommended Route Preview */}
          <div className="rounded-2xl border border-slate-800 bg-[#11161F] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-300 mb-2.5">
              <Compass className="w-4 h-4" />
              Lộ trình Tham quan Tối ưu theo Chủ đề "{interest}"
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {(slotsData?.recommended_route || []).map((step, i) => (
                <div
                  key={step}
                  className="flex items-center gap-2 rounded-xl border border-slate-800 bg-[#0B0F16] px-3 py-1.5 text-xs text-slate-200"
                >
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-amber-500/20 text-[10px] font-bold text-amber-300">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Booking Form, QR Result & Check-in Gate */}
        <div className="xl:col-span-5 space-y-5">
          <form
            onSubmit={handleBook}
            className="rounded-2xl border border-slate-800 bg-[#11161F] p-5 space-y-4"
          >
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-amber-400" />
              Thông tin Đặt vé Điện tử
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Họ tên khách</label>
                <input
                  type="text"
                  required
                  value={visitorName}
                  onChange={(e) => setVisitorName(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-[#0B0F16] px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Số lượng vé</label>
                <input
                  type="number"
                  min={1}
                  max={15}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                  className="w-full rounded-xl border border-slate-700 bg-[#0B0F16] px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Email nhận vé QR</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-[#0B0F16] px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            {bookingError && (
              <div className="rounded-xl bg-rose-950/50 border border-rose-500/40 px-3 py-2 text-xs text-rose-200">
                {bookingError}
              </div>
            )}

            <button
              type="submit"
              disabled={bookingLoading}
              className="w-full rounded-xl bg-amber-500 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-400 transition cursor-pointer disabled:opacity-60"
            >
              {bookingLoading ? 'Đang xuất vé QR...' : 'Xác nhận Đặt vé & Sinh mã QR'}
            </button>
          </form>

          {/* Latest QR Ticket */}
          {latestBooking && (
            <div className="rounded-2xl border border-amber-500/40 bg-gradient-to-br from-[#161D29] to-[#11161F] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-emerald-400 font-semibold">
                    Vé điện tử đã phát hành
                  </span>
                  <h4 className="text-base font-bold text-white mt-0.5">
                    {latestBooking.ticket_code}
                  </h4>
                </div>
                <span className="rounded-lg bg-amber-500/15 border border-amber-400/30 px-2.5 py-1 text-xs font-bold text-amber-300">
                  {formatVnd(latestBooking.total_price)}
                </span>
              </div>

              <div className="flex items-center gap-4">
                <div className="rounded-xl bg-white p-2.5 shrink-0">
                  <QRCodeSVG value={latestBooking.qr_payload} size={104} />
                </div>
                <div className="text-xs space-y-1 text-slate-300">
                  <div>
                    <span className="text-slate-400">Khách:</span> {latestBooking.visitor_name}
                  </div>
                  <div>
                    <span className="text-slate-400">Khung giờ:</span> {latestBooking.slot_label} ({latestBooking.visit_date})
                  </div>
                  <div>
                    <span className="text-slate-400">Số lượng:</span> {latestBooking.quantity} ({latestBooking.visitor_type_label})
                  </div>
                  <div className="text-emerald-400">{latestBooking.pricing_tag}</div>
                </div>
              </div>
            </div>
          )}

          {/* Smart QR Check-in Gate */}
          <div className="rounded-2xl border border-slate-800 bg-[#11161F] p-5 space-y-3">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <QrCode className="w-4 h-4 text-sky-400" />
              Mô phỏng Cổng Check-in QR Tự động
            </h3>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Nhập mã vé (vd: MUS-2026-9052)"
                value={checkinCode}
                onChange={(e) => setCheckinCode(e.target.value)}
                className="flex-1 rounded-xl border border-slate-700 bg-[#0B0F16] px-3 py-2 text-xs text-white focus:border-sky-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => handleCheckin()}
                className="rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition cursor-pointer"
              >
                Quét Check-in
              </button>
            </div>

            {checkinMsg && (
              <div
                className={`rounded-xl border px-3 py-2 text-xs flex items-center gap-2 ${
                  checkinMsg.ok
                    ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200'
                    : 'border-rose-500/40 bg-rose-950/40 text-rose-200'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{checkinMsg.text}</span>
              </div>
            )}

            <div className="pt-2 border-t border-slate-800 space-y-1.5">
              <div className="text-[11px] text-slate-400">Danh sách vé gần đây (nhấn để check-in nhanh):</div>
              <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                {bookings.slice(0, 6).map((b) => (
                  <div
                    key={b.ticket_code}
                    className="flex items-center justify-between rounded-lg bg-[#0B0F16] border border-slate-800 px-3 py-1.5 text-xs"
                  >
                    <div>
                      <span className="font-mono font-semibold text-amber-300">{b.ticket_code}</span>
                      <span className="text-slate-400 ml-2">{b.visitor_name} ({b.quantity})</span>
                    </div>
                    {b.checked_in ? (
                      <span className="text-[10px] text-emerald-400 font-semibold">Đã vào cổng</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleCheckin(b.ticket_code)}
                        className="text-[11px] text-sky-400 hover:underline cursor-pointer"
                      >
                        Check-in ngay
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
