// Kiểm thử luồng vé trên SQLite thật: node ticket_api_check.mjs <worker đã đóng gói .cjs> <file kết quả .json>
import { createRequire } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const worker = createRequire(import.meta.url)(path.resolve(process.argv[2])).default;
const db = new DatabaseSync(':memory:');
const DB = {
  prepare(sql) {
    let args = [];
    const api = {
      bind: (...v) => ((args = v), api),
      run: async () => db.prepare(sql).run(...args),
      first: async () => db.prepare(sql).get(...args) ?? null,
      all: async () => ({ results: db.prepare(sql).all(...args) }),
    };
    return api;
  },
};
const password = randomUUID();
const env = { DB, AI: {}, ADMIN_EMAIL: 'staff@example.test', ADMIN_PASSWORD: password, ADMIN_SESSION_SECRET: randomUUID() };
const call = async (method, url, body, token, e = env) => {
  const r = await worker.fetch(new Request(`http://localhost${url}`, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body && JSON.stringify(body) }), e);
  return { status: r.status, data: await r.json() };
};
const results = [];
const check = (name, ok, note = '') => {
  results.push({ kiem_tra: name, dat: Boolean(ok), ghi_chu: String(note) });
  console.log(ok ? 'ĐẠT ' : 'LỖI ', name, note);
};
const day = (offset) => new Date(Date.now() + 7 * 3600e3 + offset * 864e5).toISOString().slice(0, 10);
const isMonday = (d) => new Date(`${d}T00:00:00Z`).getUTCDay() === 1;
const nextOpen = [1, 2].map(day).find((d) => !isMonday(d));
const nextMonday = [1, 2, 3, 4, 5, 6, 7].map(day).find(isMonday);
const book = (o = {}) => call('POST', '/api/tickets', { visitorName: 'Khách thử', visitDate: nextOpen, timeSlot: '08:30 – 11:00', tierLabel: 'Người lớn (Giá niêm yết)', quantity: 2, ...o });

let r = await book({ totalAmountVnd: 1 });
check('Máy chủ tự tính tiền, bỏ qua số trình duyệt gửi', r.data.ticket?.totalAmountVnd === 80000, `gửi 1 ₫, lưu ${r.data.ticket?.totalAmountVnd} ₫`);
r = await book({ tierLabel: 'Sinh viên (Có thẻ hợp lệ)', quantity: 3, guideLang: 'foreign' });
check('Cộng phí thuyết minh ngoại ngữ', r.data.ticket?.totalAmountVnd === 360000, `3 × 20.000 + 300.000 = ${r.data.ticket?.totalAmountVnd} ₫`);
r = await book({ code: 'VME-GIA-MAO' });
check('Không nhận mã vé do trình duyệt tự đặt', r.data.ticket?.code.startsWith('VME-2') && r.data.ticket.code !== 'VME-GIA-MAO');
check('Từ chối loại vé không có trong biểu giá', (await book({ tierLabel: 'Vé 1 đồng' })).status === 400);
check('Từ chối ngày đã qua', (await book({ visitDate: day(-1) })).data.code === 'invalid_date');
check('Từ chối thứ Hai', (await book({ visitDate: nextMonday })).data.code === 'closed_monday');
check('Chưa đăng nhập thì không xem được danh sách đơn', (await call('GET', '/api/tickets')).status === 401);
check('Chưa đăng nhập thì không soát được vé', (await call('POST', '/api/tickets/checkin', { code: 'X' })).status === 401);
check('Chưa đăng nhập thì không sửa được đơn', (await call('PATCH', '/api/tickets/X', { status: 'Đã hủy' })).status === 401);
check('Sai mật khẩu bị từ chối', (await call('POST', '/api/admin/login', { email: env.ADMIN_EMAIL, password: 'sai' })).status === 401);
const { token } = (await call('POST', '/api/admin/login', { email: env.ADMIN_EMAIL, password })).data;
check('Đúng mật khẩu thì xem được danh sách', (await call('GET', '/api/tickets', null, token)).data.tickets?.length === 3);
const [exp, mac] = token.split('.');
check('Phiên bị sửa hạn dùng thì không có hiệu lực', (await call('GET', '/api/tickets', null, `${Number(exp) + 1}.${mac}`)).status === 401);
check('Chưa cài tài khoản quản trị thì khóa danh sách', (await call('GET', '/api/tickets', null, token, { DB, AI: {} })).status === 503);

const make = (code, date, status = 'Chờ check-in') =>
  db.prepare("INSERT INTO ticket_bookings (code, visitor_name, visit_date, time_slot, tier_label, quantity, total_amount_vnd, status, created_at) VALUES (?, 'Khách thử', ?, '08:30 – 11:00', 'Học sinh phổ thông', 1, 10000, ?, ?)").run(code, date, status, new Date().toISOString());
make('VME-A', day(0));
make('VME-B', day(1));
make('VME-C', day(0), 'Đã hủy');
make('VME-D', day(0));
const gate = (code) => call('POST', '/api/tickets/checkin', { code }, token);
check('Vé đúng ngày được vào cổng', (await gate('VME-A')).data.result === 'admitted');
check('Quét lại vé đã dùng bị chặn', (await gate('VME-A')).data.result === 'already_used');
check('Vé sai ngày bị chặn', (await gate('VME-B')).data.result === 'wrong_date');
check('Vé đã hủy bị chặn', (await gate('VME-C')).data.result === 'cancelled');
check('Mã lạ bị chặn', (await gate('VME-KHONG-CO')).data.result === 'not_found');
const race = (await Promise.all(Array.from({ length: 20 }, () => gate('VME-D')))).filter((x) => x.data.result === 'admitted').length;
check('20 lượt quét cùng lúc chỉ cho vào một lần', race === 1, `${race} lượt được vào`);

const cancel = (code) => call('POST', '/api/tickets/cancel', { code });
make('VME-E', day(1));
make('VME-F', day(-1));
make('VME-G', day(0));
r = await cancel(' vme-e ');
check('Khách hủy được vé bằng mã, không cần đăng nhập', r.data.result === 'cancelled');
check('Phản hồi hủy vé không lộ thông tin khách', Object.keys(r.data).join() === 'result');
check('Trang quản trị thấy vé đã hủy', (await call('GET', '/api/tickets', null, token)).data.tickets.find((x) => x.code === 'VME-E')?.status === 'Đã hủy');
check('Hủy lại vé đã hủy bị chặn', (await cancel('VME-E')).data.result === 'already_cancelled');
check('Vé đã vào cổng không hủy được', (await cancel('VME-A')).data.result === 'already_used');
check('Vé đã qua ngày không hủy được', (await cancel('VME-F')).data.result === 'expired');
check('Hủy mã lạ bị từ chối', (await cancel('VME-KHONG-CO')).data.result === 'not_found');
check('Hủy khi thiếu mã bị từ chối', (await cancel('  ')).status === 400);
await cancel('VME-G');
check('Vé khách vừa hủy không vào cổng được', (await gate('VME-G')).data.result === 'cancelled');

const passed = results.filter((x) => x.dat).length;
console.log(`${passed}/${results.length} đạt`);
if (process.argv[3]) fs.writeFileSync(process.argv[3], JSON.stringify(results, null, 2));
process.exitCode = passed === results.length ? 0 : 1;
