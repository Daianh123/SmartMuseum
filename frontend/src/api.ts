import type {
  AnalyticsRealtime,
  Artifact,
  Booking,
  GraphRagResponse,
  KGEdge,
  KGNode,
  OverviewData,
  SlotsResponse,
  VisionAnalysisResponse,
} from './types';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    let msg = `Lỗi máy chủ (${res.status})`;
    try {
      const err = await res.json();
      if (err.detail) msg = err.detail;
    } catch {
      // ignore json parse failure
    }
    throw new Error(msg);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getOverview: () => request<OverviewData>('/api/overview'),
  getArtifacts: () => request<Artifact[]>('/api/artifacts'),
  getGraph: () => request<{ nodes: KGNode[]; edges: KGEdge[] }>('/api/graph'),
  queryGraphRag: (payload: { question: string; artifact_id?: string | null; api_key?: string | null }) =>
    request<GraphRagResponse>('/api/graphrag/query', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getSlots: (visitorType: string, interest: string) =>
    request<SlotsResponse>(
      `/api/ticketing/slots?visitor_type=${encodeURIComponent(visitorType)}&interest=${encodeURIComponent(interest)}`
    ),
  getBookings: () => request<Booking[]>('/api/ticketing/bookings'),
  createBooking: (payload: {
    visitor_name: string;
    email: string;
    visit_date: string;
    slot_id: string;
    visitor_type: string;
    quantity: number;
    interest: string;
  }) =>
    request<Booking>('/api/ticketing/book', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  checkinTicket: (ticketCode: string) =>
    request<{
      status: string;
      message: string;
      booking: Booking;
      live_main_hall_occupancy: number;
    }>('/api/ticketing/checkin', {
      method: 'POST',
      body: JSON.stringify({ ticket_code: ticketCode }),
    }),
  getAnalyticsRealtime: () => request<AnalyticsRealtime>('/api/analytics/realtime'),
  analyzeVision: (payload: {
    mode: string;
    scene_id?: string;
    image_name?: string;
    image_base64?: string;
  }) =>
    request<VisionAnalysisResponse>('/api/vision/analyze', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
