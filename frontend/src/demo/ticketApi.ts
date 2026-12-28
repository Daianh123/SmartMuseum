import { API_BASE_URL } from './apiConfig';
import type { TicketOrderRecord } from './admin/adminMockData';

export const LIVE_TICKETS_STORAGE_KEY = 'vme_live_ticket_bookings';

export interface CreateTicketPayload {
  visitorName: string;
  phone?: string;
  email?: string;
  visitDate: string;
  timeSlot: string;
  tierLabel: string;
  quantity: number;
  totalAmountVnd: number;
  guideLang?: 'none' | 'vi' | 'foreign';
  hasGuide?: boolean;
}

function readLocalBookings(): TicketOrderRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LIVE_TICKETS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TicketOrderRecord[]) : [];
  } catch {
    return [];
  }
}

function writeLocalBookings(records: TicketOrderRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LIVE_TICKETS_STORAGE_KEY, JSON.stringify(records.slice(0, 100)));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

function upsertLocalBooking(record: TicketOrderRecord): void {
  const existing = readLocalBookings().filter((r) => r.code !== record.code);
  writeLocalBookings([record, ...existing]);
}

const ADMIN_TOKEN_KEY = 'vme_admin_token';

export function adminHeaders(): Record<string, string> {
  try {
    const token = window.sessionStorage.getItem(ADMIN_TOKEN_KEY);
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

/** 'unavailable' means the server has no admin account set up or cannot be reached. */
export async function signInAdmin(email: string, password: string): Promise<'ok' | 'rejected' | 'unavailable'> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (res.status === 401) return 'rejected';
    const data = res.ok ? ((await res.json()) as { token?: string }) : null;
    if (!data?.token) return 'unavailable';
    window.sessionStorage.setItem(ADMIN_TOKEN_KEY, data.token);
    return 'ok';
  } catch {
    return 'unavailable';
  }
}

export function signOutAdmin(): void {
  try {
    window.sessionStorage.removeItem(ADMIN_TOKEN_KEY);
  } catch {
    // Storage is blocked, so no session was saved either
  }
}

const BOOKING_ERRORS: Record<string, string> = {
  closed_monday: 'Bảo tàng đóng cửa vào thứ Hai. Vui lòng chọn ngày khác.',
  invalid_date: 'Ngày tham quan không hợp lệ hoặc đã qua. Vui lòng chọn lại.',
};

/** Throws with a message for the visitor when no ticket was issued. */
export async function createTicketBooking(payload: CreateTicketPayload): Promise<TicketOrderRecord> {
  let data: { ticket?: TicketOrderRecord; code?: string } | null = null;
  try {
    const res = await fetch(`${API_BASE_URL}/api/tickets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    data = (await res.json()) as { ticket?: TicketOrderRecord; code?: string };
  } catch {
    // Reported below: a ticket the gate does not know about must not look valid
  }
  if (!data?.ticket) {
    throw new Error(BOOKING_ERRORS[data?.code ?? ''] ?? 'Chưa đặt được vé. Vui lòng kiểm tra kết nối và thử lại.');
  }
  const synced: TicketOrderRecord = { ...data.ticket, isLive: true };
  upsertLocalBooking(synced);
  return synced;
}

export type CancelResult = 'cancelled' | 'already_cancelled' | 'already_used' | 'expired' | 'not_found' | 'error';

export const CANCEL_MESSAGES: Record<CancelResult, string> = {
  cancelled: 'Đã hủy vé. Mã QR này không còn dùng được để vào cổng.',
  already_cancelled: 'Vé này đã được hủy trước đó.',
  already_used: 'Vé này đã được dùng để vào cổng nên không thể hủy.',
  expired: 'Vé này đã qua ngày tham quan nên không thể hủy.',
  not_found: 'Không tìm thấy mã vé. Vui lòng kiểm tra lại mã.',
  error: 'Chưa hủy được vé. Vui lòng kiểm tra kết nối và thử lại.',
};

export async function cancelTicketBooking(code: string): Promise<CancelResult> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/tickets/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
    });
    const { result } = (await res.json()) as { result?: CancelResult };
    if (!result || !Object.hasOwn(CANCEL_MESSAGES, result)) return 'error';
    if (result === 'cancelled') {
      writeLocalBookings(readLocalBookings().map((r) => (r.code === code ? { ...r, status: 'Đã hủy' } : r)));
    }
    return result;
  } catch {
    return 'error';
  }
}

export type CheckinResult = 'admitted' | 'already_used' | 'cancelled' | 'wrong_date' | 'not_found' | 'signed_out' | 'error';

export const CHECKIN_MESSAGES: Record<CheckinResult, string> = {
  admitted: 'Vé hợp lệ, mời khách vào cổng',
  already_used: 'Vé này đã được dùng',
  cancelled: 'Vé đã bị hủy',
  wrong_date: 'Vé không dùng cho hôm nay',
  not_found: 'Không tìm thấy mã vé',
  signed_out: 'Cần đăng nhập bằng tài khoản quản trị của máy chủ để soát vé',
  error: 'Không kết nối được máy chủ, vui lòng quét lại',
};

export async function checkInTicket(code: string): Promise<{ result: CheckinResult; ticket?: TicketOrderRecord }> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/tickets/checkin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...adminHeaders() },
      body: JSON.stringify({ code }),
    });
    if (res.status === 401 || res.status === 503) return { result: 'signed_out' };
    const data = (await res.json()) as { result?: CheckinResult; ticket?: TicketOrderRecord };
    return { result: data.result ?? 'error', ticket: data.ticket };
  } catch {
    return { result: 'error' };
  }
}

export async function fetchLiveTicketBookings(): Promise<{
  tickets: TicketOrderRecord[];
  unreadCount: number;
}> {
  const localRecords = readLocalBookings().map((r) => ({ ...r, isLive: true }));

  try {
    const res = await fetch(`${API_BASE_URL}/api/tickets`, {
      method: 'GET',
      cache: 'no-store',
      headers: adminHeaders(),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        tickets?: TicketOrderRecord[];
        unread_count?: number;
      };
      if (Array.isArray(data?.tickets)) {
        const remote = data.tickets.map((t) => ({ ...t, isLive: true }));
        writeLocalBookings(remote);
        return {
          tickets: remote,
          unreadCount:
            typeof data.unread_count === 'number'
              ? data.unread_count
              : remote.filter((t) => !t.isRead).length,
        };
      }
    }
  } catch {
    // Use localStorage fallback when API cannot be reached
  }

  return {
    tickets: localRecords,
    unreadCount: localRecords.filter((t) => !t.isRead).length,
  };
}

export async function markTicketBookingsRead(code?: string): Promise<void> {
  const updated = readLocalBookings().map((r) =>
    !code || r.code === code ? { ...r, isRead: true } : r
  );
  writeLocalBookings(updated);

  try {
    await fetch(`${API_BASE_URL}/api/tickets/mark-read`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...adminHeaders() },
      body: JSON.stringify(code ? { code } : {}),
    });
  } catch {
    // Local read state already updated
  }
}
