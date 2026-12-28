import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { API_BASE_URL } from '../apiConfig';
import { adminHeaders } from '../ticketApi';

interface QuestionStats {
  days: number;
  by_topic: { topic: string; count: number }[];
  by_day: { day: string; count: number }[];
  by_language: { language: string; count: number }[];
  top: { question: string; count: number }[];
  unanswered: { question: string; count: number; last_at: string }[];
}

type LoadState = { status: 'loading' | 'signed_out' | 'error' } | { status: 'ready'; stats: QuestionStats };

const TOPIC_LABELS: Record<string, string> = {
  visit: 'Giờ mở cửa, giá vé, tham quan',
  artifact: 'Hiện vật',
  ethnic: 'Dân tộc và ngữ hệ',
  photo: 'Gửi ảnh để nhận diện',
  website: 'Cách dùng website',
  history: 'Lịch sử và bảo tàng khác',
  greeting: 'Chào hỏi',
  blocked: 'Câu hỏi bị chặn',
  unanswered: 'Chưa trả lời được',
};
const LANGUAGE_LABELS: Record<string, string> = { VI: 'Tiếng Việt', EN: 'Tiếng Anh', FR: 'Tiếng Pháp' };
const PERIODS = [7, 30, 90];
const DAY_MS = 24 * 60 * 60 * 1000;
const CARD = 'rounded-2xl border border-[#334155] bg-[#1B2336]';

async function loadStats(days: number): Promise<LoadState> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/admin/questions?days=${days}`, {
      cache: 'no-store',
      headers: adminHeaders(),
    });
    if (res.status === 401 || res.status === 503) return { status: 'signed_out' };
    if (!res.ok) return { status: 'error' };
    return { status: 'ready', stats: (await res.json()) as QuestionStats };
  } catch {
    return { status: 'error' };
  }
}

/** One entry per museum day (UTC+7), so days without questions show as zero. */
function fillDays({ days, by_day }: QuestionStats) {
  const counts = new Map(by_day.map((d) => [d.day, d.count]));
  const today = Date.now() + 7 * 60 * 60 * 1000;
  return Array.from({ length: days }, (_, i) => {
    const day = new Date(today - (days - 1 - i) * DAY_MS).toISOString().slice(0, 10);
    return { day: `${day.slice(8)}/${day.slice(5, 7)}`, count: counts.get(day) ?? 0 };
  });
}

function QuestionList({ title, note, empty, rows }: { title: string; note: string; empty: string; rows: { question: string; count: number }[] }) {
  return (
    <section className={`${CARD} p-5 space-y-4`}>
      <div>
        <h2 className="text-sm sm:text-base font-semibold text-[#F8FAFC]">{title}</h2>
        <p className="text-xs text-[#94A3B8]">{note}</p>
      </div>
      {rows.length === 0 ? (
        <p className="text-xs text-[#94A3B8]">{empty}</p>
      ) : (
        <ol className="divide-y divide-[#334155]/70 text-xs">
          {rows.map((row) => (
            <li key={row.question} className="flex items-start justify-between gap-3 py-2.5">
              <span className="min-w-0 break-words text-[#F8FAFC]">{row.question}</span>
              <span className="shrink-0 font-mono text-[#CBD5E1]">{row.count} lượt</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export function VisitorQuestionsTab() {
  const [days, setDays] = useState(PERIODS[0]);
  const [state, setState] = useState<LoadState>({ status: 'loading' });

  useEffect(() => {
    let current = true;
    void loadStats(days).then((next) => {
      if (current) setState(next);
    });
    return () => {
      current = false;
    };
  }, [days]);

  if (state.status !== 'ready') {
    const message = {
      loading: 'Đang tải thống kê...',
      signed_out: 'Cần đăng nhập bằng tài khoản quản trị của máy chủ để xem câu hỏi của khách.',
      error: 'Không tải được thống kê. Vui lòng kiểm tra kết nối rồi mở lại mục này.',
    }[state.status];
    return (
      <p role="status" className={`${CARD} p-5 text-sm text-[#CBD5E1]`}>
        {message}
      </p>
    );
  }

  const { stats } = state;
  const total = stats.by_topic.reduce((sum, t) => sum + t.count, 0);
  const unanswered = stats.by_topic.find((t) => t.topic === 'unanswered')?.count ?? 0;
  const percent = (count: number) => (total === 0 ? 0 : Math.round((count / total) * 100));
  const topTopic = stats.by_topic.find((t) => !['greeting', 'blocked', 'unanswered'].includes(t.topic));

  const kpis = [
    { label: 'Tổng câu hỏi', value: total.toLocaleString('vi-VN'), note: `${stats.days} ngày gần nhất` },
    { label: 'Chưa trả lời được', value: unanswered.toLocaleString('vi-VN'), note: `${percent(unanswered)}% tổng câu hỏi` },
    {
      label: 'Chủ đề được hỏi nhiều nhất',
      value: topTopic ? TOPIC_LABELS[topTopic.topic] : '—',
      note: topTopic ? `${topTopic.count} câu hỏi` : 'Chưa có dữ liệu',
    },
    {
      label: 'Ngôn ngữ',
      value: stats.by_language.map((l) => `${l.language} ${percent(l.count)}%`).join(' · ') || '—',
      note: stats.by_language.map((l) => LANGUAGE_LABELS[l.language] ?? l.language).join(', ') || 'Chưa có dữ liệu',
    },
  ];

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#94A3B8]">
          Câu hỏi khách gửi cho Trợ lý Bảo tàng. Không lưu danh tính người hỏi, tự xóa sau 90 ngày.
        </p>
        <div role="group" aria-label="Khoảng thời gian" className="flex gap-1.5">
          {PERIODS.map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={days === p}
              onClick={() => setDays(p)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                days === p
                  ? 'bg-[#22C55E] text-[#0F172A] font-semibold'
                  : 'border border-[#334155] bg-[#0F172A] text-[#CBD5E1] hover:border-[#475569]'
              }`}
            >
              {p} ngày
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className={`${CARD} p-4 space-y-1`}>
            <div className="text-xs text-[#94A3B8]">{kpi.label}</div>
            <div className="text-lg font-semibold text-[#F8FAFC]">{kpi.value}</div>
            <div className="text-[11px] text-[#94A3B8]">{kpi.note}</div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <section className={`${CARD} p-5 space-y-4`}>
          <h2 className="text-sm sm:text-base font-semibold text-[#F8FAFC]">Số câu hỏi theo ngày</h2>
          <div className="h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={fillDays(stats)} margin={{ left: -16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                <XAxis dataKey="day" stroke="#94A3B8" fontSize={11} />
                <YAxis allowDecimals={false} stroke="#94A3B8" fontSize={11} />
                <Tooltip
                  cursor={{ fill: '#334155', opacity: 0.4 }}
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#475569',
                    borderRadius: '8px',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" name="Câu hỏi" fill="#38BDF8" radius={[4, 4, 0, 0]} maxBarSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className={`${CARD} p-5 space-y-4`}>
          <h2 className="text-sm sm:text-base font-semibold text-[#F8FAFC]">Câu hỏi theo chủ đề</h2>
          {total === 0 && <p className="text-xs text-[#94A3B8]">Chưa có câu hỏi nào trong khoảng thời gian này.</p>}
          <ul className="space-y-3 text-xs">
            {stats.by_topic.map((t) => (
              <li key={t.topic} className="space-y-1">
                <div className="flex justify-between gap-3">
                  <span className="text-[#F8FAFC]">{TOPIC_LABELS[t.topic] ?? t.topic}</span>
                  <span className="font-mono text-[#CBD5E1]">
                    {t.count} ({percent(t.count)}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#0F172A]">
                  <div
                    className={`h-2 rounded-full ${t.topic === 'unanswered' ? 'bg-amber-400' : 'bg-[#38BDF8]'}`}
                    style={{ width: `${(t.count / total) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <QuestionList
          title="Câu hỏi được hỏi nhiều nhất"
          note="Các câu chỉ khác hoa thường, dấu câu hoặc dấu tiếng Việt được gộp chung"
          empty="Chưa có câu hỏi nào."
          rows={stats.top}
        />
        <QuestionList
          title="Câu hỏi chưa trả lời được"
          note="Câu mà trợ lý xác định là ngoài phạm vi hoặc không có dữ liệu, mới nhất ở trên"
          empty="Không có câu nào chưa trả lời được."
          rows={stats.unanswered}
        />
      </div>
    </>
  );
}
