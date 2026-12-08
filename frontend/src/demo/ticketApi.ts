import { API_BASE_URL } from './apiConfig';
import type { TicketCheckinStatus, TicketOrderRecord } from './admin/adminMockData';

export const LIVE_TICKETS_STORAGE_KEY = 'vme_live_ticket_bookings';

export interface CreateTicketPayload {
  code?: string;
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

export async function createTicketBooking(payload: CreateTicketPayload): Promise<TicketOrderRecord> {
  const cleanSlot = payload.timeSlot.slice(0, 5).replace(':', '') || '0830';
  const rand4 = Math.random().toString(36).slice(2, 6).toUpperCase();
  const fallbackCode =
    payload.code?.trim() ||
    `VME-${payload.visitDate.replaceAll('-', '')}-${cleanSlot}-${rand4}`;

  const fallbackRecord: TicketOrderRecord = {
    code: fallbackCode,
    visitorName: payload.visitorName.trim(),
    phone: payload.phone?.trim() ?? '',
    email: payload.email?.trim() ?? '',
    visitDate: payload.visitDate,
    timeSlot: payload.timeSlot,
    tierLabel: payload.tierLabel,
    quantity: payload.quantity,
    totalAmountVnd: payload.totalAmountVnd,
    guideLang: payload.guideLang ?? 'none',
    hasGuide: payload.hasGuide ?? (payload.guideLang !== undefined && payload.guideLang !== 'none'),
    status: 'Chờ check-in',
    isRead: false,
    createdAt: new Date().toISOString(),
    isLive: true,
  };

  try {
    const res = await fetch(`${API_BASE_URL}/api/tickets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, code: fallbackCode }),
    });
    if (res.ok) {
      const data = (await res.json()) as { ticket?: TicketOrderRecord };
      if (data?.ticket) {
        const synced: TicketOrderRecord = { ...data.ticket, isLive: true };
        upsertLocalBooking(synced);
        return synced;
      }
    }
  } catch {
    // Fallback to localStorage when offline or dev server has no D1 endpoint
  }

  upsertLocalBooking(fallbackRecord);
  return fallbackRecord;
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
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(code ? { code } : {}),
    });
  } catch {
    // Local read state already updated
  }
}

export async function updateTicketBookingStatus(
  code: string,
  status: TicketCheckinStatus
): Promise<void> {
  const updated = readLocalBookings().map((r) =>
    r.code === code ? { ...r, status, isRead: true } : r
  );
  writeLocalBookings(updated);

  try {
    await fetch(`${API_BASE_URL}/api/tickets/${encodeURIComponent(code)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, isRead: true }),
    });
  } catch {
    // Local status already updated
  }
}
