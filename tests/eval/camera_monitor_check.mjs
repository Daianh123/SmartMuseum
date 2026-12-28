// Kiểm thử điều kiện gọi LLM giám sát (AI giả lập, không tốn hạn mức):
// node camera_monitor_check.mjs <worker đã đóng gói .cjs>
import { createRequire } from 'node:module';
import path from 'node:path';

const worker = createRequire(import.meta.url)(path.resolve(process.argv[2])).default;
let calls = [];
let reply = () => ({ response: '' });
const AI = { run: async (model, input) => (calls.push({ model, input }), reply()) };
const cam = (n, pct, intrusions = 0) => ({
  camera_id: `CAM-0${n}`, zone_id: `z${n}`, zone_name: `Khu ${n}`, current_visitors: pct, capacity: 100,
  occupancy_pct: pct, active_guides: 1, avg_stay_minutes: 10, safe_zone_intrusions: intrusions, hotspots: [],
});
const run = async (cameras) => {
  calls = [];
  const r = await worker.fetch(new Request('http://localhost/api/admin/camera-monitor', {
    method: 'POST', body: JSON.stringify({ alert_threshold_pct: 75, time_slot: 'LIVE', cameras }),
  }), { AI });
  return { status: r.status, d: await r.json(), text: JSON.stringify(calls[0]?.input.messages ?? '') };
};
let failed = 0;
const check = (name, ok, note = '') => { if (!ok) failed++; console.log(ok ? 'ĐẠT ' : 'LỖI ', name, note); };
const report = (id, s = 'AI') => ({ camera_id: id, headline: `${s} ${id}`, analysis: `${s} phân tích`, action: `${s} hành động` });
const calm = [cam(1, 20), cam(2, 30), cam(3, 59), cam(4, 10), cam(5, 0)];
const withCam3 = (...a) => calm.map((c, i) => (i === 2 ? cam(3, ...a) : c));

let r = await run(calm);
check('Mọi camera bình thường (kể cả 59%): không gọi LLM', r.status === 200 && calls.length === 0 && r.d.overall_status === 'NORMAL' && r.d.camera_reports.length === 5, r.d.model);

reply = () => ({ response: JSON.stringify({ overall_status: 'NORMAL', overall_summary: 'AI tổng quan', camera_reports: [report('CAM-03'), report('CAM-01')] }) });
r = await run(withCam3(60));
check('Đúng 60% (WARNING): gọi LLM một lần', calls.length === 1 && r.d.overall_status === 'BUSY', `trạng thái ${r.d.overall_status}`);
check('Lời nhắc chỉ có camera có vấn đề', r.text.includes('CAM-03') && !/CAM-0[1245]/.test(r.text));
check('Vẫn trả đủ 5 camera; chỉ CAM-03 dùng lời AI', r.d.camera_reports.length === 5 && r.d.camera_reports.filter((x) => x.headline.startsWith('AI')).map((x) => x.camera_id).join() === 'CAM-03');
check('Tổng quan và tên mô hình lấy từ AI', r.d.overall_summary === 'AI tổng quan' && r.d.model.startsWith('Llama-3.3-70B'));

r = await run(withCam3(75));
check('Đúng 75% (CRITICAL): gọi LLM và báo động', calls.length === 1 && r.d.overall_status === 'CRITICAL' && r.d.urgent_alerts.length === 1);
r = await run(withCam3(10, 1));
check('Vắng khách nhưng chạm ROI: gọi LLM và báo động', calls.length === 1 && r.d.urgent_alerts[0]?.camera_id === 'CAM-03');

reply = () => { throw new Error('hết hạn mức'); };
r = await run(withCam3(80));
check('LLM lỗi: vẫn báo động bằng câu viết sẵn', r.status === 200 && r.d.urgent_alerts.length === 1 && r.d.model.includes('không phản hồi'), r.d.model);
reply = () => ({ response: '{"overall_summary": "bị cắt' });
r = await run(withCam3(80));
check('JSON bị cắt cụt: vẫn báo động', r.status === 200 && r.d.urgent_alerts.length === 1);

console.log(failed ? `${failed} kiểm tra LỖI` : 'Tất cả đều đạt');
process.exitCode = failed ? 1 : 0;
