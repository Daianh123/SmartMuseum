import catalogue from './visitorEnglish.json';

const english: Record<string, string> = catalogue;

/** Sentences that the app builds from data at runtime, with the variable parts captured. */
const templates: [RegExp, (parts: string[]) => string][] = [
  [/^(.+) ↔ (.+)$/, ([from, to]) => `${from} ↔ ${to}`],
  [/^Dân tộc (.+) · (.+)$/, ([group, family]) => `${group} · ${family}`],
  [/^Dân tộc (.+)$/, ([group]) => group],
  [/^(\S+) · (.+)$/, ([code, rest]) => `${code} · ${rest}`],
  [
    /^(.+) \((\S+)\) của dân tộc (.+) trưng bày tại (.+)\.$/,
    ([name, code, group, place]) => `${name} (${code}), ${group}, is displayed at: ${place}.`,
  ],
  [
    /^(.+) được trưng bày trong không gian 5 chủ đề tại tầng 1 Tòa Cánh Diều \(Bảo tàng Đông Nam Á\)\.$/,
    ([name]) => `${name}: displayed in the five-theme gallery on Floor 1 of the Kite Building (Southeast Asia Museum).`,
  ],
  [/^Xem ảnh (\d+) của (.+)$/, ([index, name]) => `View photo ${index} of ${name}`],
  [/^(.+) — góc (\d+)$/, ([name, index]) => `${name} — view ${index}`],
  [/^Hỏi về (.+)\.\.\.$/, ([name]) => `Ask about ${name}…`],
  [/^Hãy giới thiệu chi tiết về (.+)\.$/, ([name]) => `Please tell me about this object: ${name}.`],
  [/^Không tải được ảnh mẫu \((.+)\)$/, ([status]) => `The sample photo could not be loaded (${status})`],
  [/^Hiện vật trùng khớp với (.+) \((\S+)%\)\.$/, ([name, pct]) => `The object matches ${name} (${pct}%).`],
  [
    /^Mức độ tương đồng đạt (\S+)% với (.+)\. Mời quý khách tham khảo các hiện vật gần giống nhất bên dưới\.$/,
    ([pct, name]) => `${pct}% similar to ${name}. See the closest matches below.`,
  ],
  [
    /^(.+) Hiện vật chưa nằm trong danh mục đối chiếu cố định; quý khách có thể tham khảo thêm tại trang Sưu tập hoặc Cổ vật\.$/s,
    ([description]) => `${description} This object is not in our reference catalogue. You can explore the Collection or Antiquities pages.`,
  ],
  [/^(.+) được trưng bày tại (.+)\.$/, ([name, place]) => `${name} is displayed at: ${place}.`],
  [/^Lỗi phân tích ảnh mẫu: (.+)$/, ([message]) => `Sample photo analysis failed: ${message}`],
];

export function translate(value: string): string {
  const exact = english[value];
  if (exact !== undefined) return exact;
  for (const [pattern, build] of templates) {
    const match = pattern.exec(value);
    if (match) return build(match.slice(1).map(translate));
  }
  return value;
}

/** Case-insensitive search in both the Vietnamese original and its English translation. */
export function matchesQuery(value: string, lowerCaseQuery: string): boolean {
  return (
    value.toLowerCase().includes(lowerCaseQuery) ||
    translate(value).toLowerCase().includes(lowerCaseQuery)
  );
}
