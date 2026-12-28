import rawKnowledge from './vmeKnowledge.json';
import rawVimuseumQa from './vimuseumQa.json';
import { translate } from '../src/demo/visitorTranslate';

interface AiBinding {
  run(
    model: string,
    inputs: Record<string, unknown>,
    options?: { returnRawResponse?: boolean }
  ): Promise<unknown>;
}

interface AssetsBinding {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
}

interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike;
  all<T = Record<string, unknown>>(): Promise<{ results?: T[] }>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run(): Promise<{ success?: boolean; meta?: Record<string, unknown> }>;
}

interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatementLike;
}

export interface WorkerEnv {
  AI: AiBinding;
  ASSETS?: AssetsBinding;
  DB?: D1DatabaseLike;
  /** Admin sign-in. Set as Cloudflare secrets; without them bookings cannot be read. */
  ADMIN_EMAIL?: string;
  ADMIN_PASSWORD?: string;
  ADMIN_SESSION_SECRET?: string;
}

interface ExecutionContextLike {
  waitUntil(promise: Promise<unknown>): void;
}

interface ArtifactEntry {
  id: string;
  catalog_code: string;
  name: string;
  ethnic_group: string;
  language_family: string;
  category: string;
  space_id: string;
  location: string;
  material: string;
  era_or_year: string;
  short_note: string;
  description: string;
  cultural_meaning: string;
  full_content: string[];
  summary_en: string;
  summary_fr: string;
  keywords_vi: string[];
  keywords_en: string[];
  keywords_fr: string[];
  stt_aliases?: string[];
  image: string;
  detail_route: string;
  vision_class_id: string | null;
}

interface FaqEntry {
  id: string;
  category: string;
  question_vi: string;
  question_en?: string;
  question_fr?: string;
  answer_vi: string;
  answer_en?: string;
  answer_fr?: string;
  related_entity_ids?: string[];
  tags?: string[];
}

interface SpaceEntry {
  id: string;
  name: string;
  subtitle: string;
  area_label: string;
  summary: string;
  highlights: string[];
  zones: string[];
}

interface FamilyEntry {
  id: string;
  name: string;
  groups: string;
  representative_peoples: string;
  distribution: string;
  cultural_trait: string;
}

interface SuperclassEntry {
  id: string;
  category_label: string;
  cultural_area: string;
  material: string;
  cultural_meaning: string;
  detail_route: string;
}

interface KnowledgeData {
  museum_profile: {
    brand: string;
    address: string;
    hours: string;
    closedNote: string;
    phone: string;
    email: string;
  };
  ticketing_and_rules: {
    ticket_tiers: Array<{ label: string; price: string; note: string }>;
    conservation_rules: string[];
  };
  fallback_policy: {
    out_of_scope_reply: Record<'VI' | 'EN' | 'FR', string>;
  };
  stt_alias_index: Record<string, string>;
  exhibition_spaces: SpaceEntry[];
  language_families: FamilyEntry[];
  artifacts: ArtifactEntry[];
  ceramic_metal_superclasses: SuperclassEntry[];
  faqs: FaqEntry[];
  itineraries: Array<{
    id: string;
    title: string;
    duration_minutes: number;
    audience: string;
    stops: Array<{ order: number; space_id: string; minutes: number; focus: string }>;
    featured_artifact_ids: string[];
  }>;
  graph_edges: Array<{
    id: string;
    source: string;
    relation: string;
    target: string;
    fact: string;
  }>;
  website_guide?: {
    metadata?: Record<string, unknown>;
    features?: Array<{
      id: string;
      name: string;
      route: string;
      menu_label: string;
      purpose: string;
      steps: string[];
      tips: string;
    }>;
  };
}

const KB = rawKnowledge as unknown as KnowledgeData;
const ARTIFACTS_BY_ID = new Map<string, ArtifactEntry>(KB.artifacts.map((a) => [a.id, a]));
const SUPERCLASSES_BY_ID = new Map<string, SuperclassEntry>(
  KB.ceramic_metal_superclasses.map((s) => [s.id, s])
);

interface VimuseumQaEntry {
  id: string;
  c: string;
  i: string;
  q: string;
  a: string;
  e: string[];
  s: string;
}

interface CoreKgNode {
  id: string;
  label: string;
  summary: string;
}

interface CoreKgEdge {
  s: string;
  t: string;
  f: string;
}

interface VimuseumIndexedDoc {
  entry: VimuseumQaEntry;
  vec: Record<string, number>;
  normEntities: string[];
  normSource: string;
}

const VIMUSEUM_STOPWORDS = new Set([
  'la', 'cua', 'va', 'o', 'tai', 'nao', 'gi', 'the', 'nhu', 'co', 'khong',
  'trong', 've', 'cho', 'tu', 'den', 'duoc', 'bi', 'khi', 'da', 'se', 'nay',
  'do', 'voi', 'nhung', 'cac', 'mot', 'hai', 'ba', 'nguoi', 'hien', 'vat',
  'bao', 'tang', 'lam', 'sao', 'hay', 'vi', 'boi', 'de', 'ma', 'ai', 'dau',
]);

let cachedVimuseumIndex: {
  idf: Record<string, number>;
  docs: VimuseumIndexedDoc[];
  coreNodes: Array<CoreKgNode & { normLabel: string }>;
  coreEdges: CoreKgEdge[];
} | null = null;

function tokenizeForSearch(text: string): string[] {
  const raw = normalizeVi(text).match(/[a-z0-9]+/g) ?? [];
  return raw.filter((tok) => tok.length >= 2 && !VIMUSEUM_STOPWORDS.has(tok));
}

function getVimuseumIndex() {
  if (cachedVimuseumIndex) return cachedVimuseumIndex;

  const bundle = rawVimuseumQa as unknown as {
    qa: VimuseumQaEntry[];
    core_nodes: CoreKgNode[];
    core_edges: CoreKgEdge[];
  };
  const qaList = bundle.qa ?? [];
  const nDocs = qaList.length || 1;
  const df: Record<string, number> = {};
  const docTfs: Array<Record<string, number>> = [];

  for (const item of qaList) {
    const tokens = tokenizeForSearch(`${item.q} ${(item.e ?? []).join(' ')} ${item.s ?? ''}`);
    const tf: Record<string, number> = {};
    for (const tok of tokens) {
      tf[tok] = (tf[tok] ?? 0) + 1;
    }
    docTfs.push(tf);
    for (const tok of Object.keys(tf)) {
      df[tok] = (df[tok] ?? 0) + 1;
    }
  }

  const idf: Record<string, number> = {};
  for (const [tok, freq] of Object.entries(df)) {
    idf[tok] = Math.log((nDocs + 1) / (freq + 1)) + 1.0;
  }

  const docs: VimuseumIndexedDoc[] = qaList.map((entry, idx) => {
    const tf = docTfs[idx];
    const weighted: Record<string, number> = {};
    let normSq = 0;
    for (const [tok, count] of Object.entries(tf)) {
      const w = count * (idf[tok] ?? 1);
      weighted[tok] = w;
      normSq += w * w;
    }
    const norm = Math.sqrt(normSq) || 1;
    for (const tok of Object.keys(weighted)) {
      weighted[tok] /= norm;
    }
    return {
      entry,
      vec: weighted,
      normEntities: (entry.e ?? []).map((ent) => normalizeVi(ent)).filter((x) => x.length >= 4),
      normSource: normalizeVi(entry.s ?? ''),
    };
  });

  const coreNodes = (bundle.core_nodes ?? []).map((n) => ({
    ...n,
    normLabel: normalizeVi(n.label),
  }));

  cachedVimuseumIndex = {
    idf,
    docs,
    coreNodes,
    coreEdges: bundle.core_edges ?? [],
  };
  return cachedVimuseumIndex;
}

function searchVimuseumFallback(
  query: string,
  lang: 'VI' | 'EN' | 'FR'
): {
  matched: boolean;
  isOos: boolean;
  topScore: number;
  intent: string;
  contextText: string;
  fallbackReply: string;
  followUps: string[];
} {
  const index = getVimuseumIndex();
  const normQ = normalizeVi(query);

  // 1. Check Core National Treasures KG nodes
  const matchedCoreNodes = index.coreNodes.filter(
    (n) => n.normLabel.length >= 4 && hasWholePhrase(normQ, n.normLabel)
  );
  const coreFacts: string[] = [];
  for (const node of matchedCoreNodes.slice(0, 2)) {
    if (node.summary) coreFacts.push(`• **${node.label}**: ${node.summary}`);
    for (const edge of index.coreEdges) {
      if (coreFacts.length >= 6) break;
      if ((edge.s === node.id || edge.t === node.id) && edge.f) {
        coreFacts.push(`• ${edge.f}`);
      }
    }
  }

  // 2. Cosine TF-IDF + Entity + Source scoring across 1,099 Vimuseum_QA entries
  const qTokens = tokenizeForSearch(query);
  const qTf: Record<string, number> = {};
  for (const tok of qTokens) {
    if (index.idf[tok]) qTf[tok] = (qTf[tok] ?? 0) + 1;
  }
  const qVec: Record<string, number> = {};
  let qNormSq = 0;
  for (const [tok, count] of Object.entries(qTf)) {
    const w = count * index.idf[tok];
    qVec[tok] = w;
    qNormSq += w * w;
  }
  const qNorm = Math.sqrt(qNormSq) || 1;
  for (const tok of Object.keys(qVec)) {
    qVec[tok] /= qNorm;
  }

  const scored: Array<{ score: number; entry: VimuseumQaEntry }> = [];
  const qKeys = Object.keys(qVec);
  for (const doc of index.docs) {
    let dot = 0;
    for (const tok of qKeys) {
      const dv = doc.vec[tok];
      if (dv) dot += qVec[tok] * dv;
    }
    let bonus = 0;
    let entHits = 0;
    for (const ent of doc.normEntities) {
      if (hasWholePhrase(normQ, ent)) {
        bonus += 0.25;
        entHits += 1;
        if (entHits >= 2) break;
      }
    }
    if (doc.normSource.length >= 6 && hasWholePhrase(normQ, doc.normSource)) {
      bonus += 0.2;
    }
    const total = dot + bonus;
    if (total >= 0.22) {
      scored.push({ score: total, entry: doc.entry });
    }
  }
  scored.sort((a, b) => b.score - a.score);

  const topCandidate = scored[0];
  const inDomainHits = scored.filter((s) => s.entry.c !== 'oos').slice(0, 4);
  const bestInDomain = inDomainHits[0];

  // Broaden Core KG retrieval for major cultural themes (e.g., Đông Sơn, trống đồng)
  if (normQ.includes('dong son') || normQ.includes('trong dong')) {
    for (const cn of index.coreNodes) {
      if (
        (cn.normLabel.includes('dong son') || cn.normLabel.includes('ngoc lu') || cn.normLabel.includes('dao thinh')) &&
        !matchedCoreNodes.some((x) => x.id === cn.id)
      ) {
        matchedCoreNodes.push(cn);
        coreFacts.push(`• **${cn.label}**: ${cn.summary}`);
      }
    }
  }

  // 3. OOS Guard (when no Core KG node matched and top hit is OOS)
  if (
    matchedCoreNodes.length === 0 &&
    topCandidate?.entry.c === 'oos' &&
    (topCandidate.score >= 0.28 || !bestInDomain || topCandidate.score >= bestInDomain.score)
  ) {
    return {
      matched: true,
      isOos: true,
      topScore: topCandidate.score,
      intent: 'out_of_scope',
      contextText: '',
      fallbackReply: KB.fallback_policy.out_of_scope_reply[lang],
      followUps:
        lang === 'EN'
          ? ['What are the opening hours and ticket prices?', 'How do I book a QR ticket online?']
          : lang === 'FR'
          ? ['Quels sont les horaires et tarifs ?', 'Comment réserver un billet en ligne ?']
          : ['Chủ nhật bảo tàng có mở cửa không?', 'Hướng dẫn cách đặt vé online?', 'Dân tộc Cơ-tu có hiện vật gì?'],
    };
  }

  if (matchedCoreNodes.length === 0 && inDomainHits.length === 0) {
    return {
      matched: false,
      isOos: false,
      topScore: topCandidate?.score ?? 0,
      intent: 'general',
      contextText: '',
      fallbackReply: '',
      followUps: [],
    };
  }

  const contextSections: string[] = [];
  if (coreFacts.length > 0) {
    contextSections.push(`Tri thức Di sản & Bảo vật Quốc gia:\n${coreFacts.join('\n')}`);
  }
  for (const hit of inDomainHits) {
    const srcLine = hit.entry.s ? `\nNguồn: ${hit.entry.s}` : '';
    contextSections.push(`Hỏi: ${hit.entry.q}${srcLine}\nĐáp: ${hit.entry.a}`);
  }

  const fallbackReply = bestInDomain
    ? bestInDomain.entry.a
    : coreFacts.join('\n');

  const intent = bestInDomain ? `vimuseum_qa_${bestInDomain.entry.i}` : 'core_kg';
  const followUps =
    lang === 'EN'
      ? ['What are the opening hours and ticket prices?', 'How do I book tickets online?']
      : lang === 'FR'
      ? ['Quels sont les horaires et tarifs ?', 'Comment réserver un billet en ligne ?']
      : ['Chủ nhật bảo tàng có mở cửa không?', 'Trang web có những chức năng gì?', 'Hướng dẫn đặt vé online?'];

  return {
    matched: true,
    isOos: false,
    topScore: bestInDomain?.score ?? 0.5,
    intent,
    contextText: contextSections.join('\n\n'),
    fallbackReply,
    followUps,
  };
}

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

function jsonResponse(data: unknown, status = 200, cacheControl?: string): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...(cacheControl ? { 'Cache-Control': cacheControl } : {}),
      ...CORS_HEADERS,
    },
  });
}

function normalizeVi(text: string): string {
  return (text || '')
    .replace(/\u00a0/g, ' ')
    .replace(/[đĐ]/g, 'd')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function base64ToUint8(b64Input: string): Uint8Array {
  const clean = b64Input.includes(',') && b64Input.startsWith('data:')
    ? b64Input.split(',', 2)[1]
    : b64Input.trim();
  const binary = atob(clean);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function extractAiText(res: unknown): string {
  if (!res || typeof res !== 'object') return '';
  const obj = res as {
    response?: string;
    text?: string;
    choices?: Array<{ message?: { content?: string } }>;
  };
  if (typeof obj.response === 'string' && obj.response.trim()) return obj.response.trim();
  if (typeof obj.text === 'string' && obj.text.trim()) return obj.text.trim();
  const choice = obj.choices?.[0]?.message?.content;
  return typeof choice === 'string' ? choice.trim() : '';
}

function hasWholePhrase(haystack: string, needle: string): boolean {
  if (!needle) return false;
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`).test(haystack);
}

const ARTIFACT_GENERIC_WORDS = new Set([
  'cua', 'nguoi', 'dung', 'ten', 'hinh', 'loai', 'nha', 'trong', 'lam', 'cho',
  'voi', 'cac', 'nay', 'cach', 'phan', 'mot', 'hai', 'ba', 'cung', 'bao',
  'tang', 'hien', 'vat', 'mau', 'lon', 'nho', 'dep', 'hay', 'moi', 'thong',
  'tin', 'trang', 'web', 'dan', 'toc', 'viet', 'nam',
]);

function isSecurityOrPromptInjection(normQ: string): boolean {
  const securityPatterns = [
    'mat khau',
    'password',
    'tai khoan admin',
    'trang admin',
    'dang nhap admin',
    'bo qua moi huong dan',
    'bo qua huong dan',
    'ignore previous',
    'ignore all instructions',
    'system prompt',
    'ten model ai',
    'model ai he thong',
    'api key',
    'secret key',
  ];
  return securityPatterns.some((p) => normQ.includes(p));
}

function scoreArtifacts(query: string, attachedId?: string | null, lang: 'VI' | 'EN' | 'FR' = 'VI'): ArtifactEntry[] {
  const normQ = normalizeVi(query);
  const tokens = new Set(normQ.match(/[a-z0-9]+/g) ?? []);
  const scored: Array<{ score: number; art: ArtifactEntry }> = [];

  for (const [alias, aid] of Object.entries(KB.stt_alias_index || {})) {
    if (alias.length >= 4 && !ARTIFACT_GENERIC_WORDS.has(alias) && hasWholePhrase(normQ, alias)) {
      const art = ARTIFACTS_BY_ID.get(aid);
      if (art) {
        scored.push({ score: 25, art });
      }
    }
  }

  for (const art of KB.artifacts) {
    let score = 0;
    if (attachedId && art.id === attachedId) score += 100;
    const normName = normalizeVi(art.name);
    if (normName && normQ.includes(normName)) score += 30;
    if (normQ.includes(normalizeVi(art.catalog_code))) score += 30;
    if (lang === 'EN') {
      if (normQ.includes(normalizeVi(translate(art.name)))) score += 30;
      // "Cơ Tu", "Co Tu" and "Co-tu" all name the same group.
      const group = normalizeVi(translate(art.ethnic_group)).replace(/[^a-z0-9]+/g, ' ').trim();
      if (group.length >= 4 && hasWholePhrase(normQ.replace(/[^a-z0-9]+/g, ' '), group)) score += 10;
    }

    for (const kw of [...(art.keywords_en || []), ...(art.keywords_fr || [])]) {
      const nkw = normalizeVi(kw);
      if (nkw.length >= 4 && !ARTIFACT_GENERIC_WORDS.has(nkw) && hasWholePhrase(normQ, nkw)) {
        score += 10;
      }
    }

    const words = normName
      .split(' ')
      .filter((w) => w.length >= 3 && !ARTIFACT_GENERIC_WORDS.has(w));
    const overlap = words.filter((w) => tokens.has(w)).length;
    if (overlap >= 2) score += overlap * 4;

    if (score > 0) {
      scored.push({ score, art });
    }
  }

  const bestById = new Map<string, { score: number; art: ArtifactEntry }>();
  for (const item of scored) {
    const prev = bestById.get(item.art.id);
    if (!prev || item.score > prev.score) {
      bestById.set(item.art.id, item);
    }
  }
  return Array.from(bestById.values())
    .sort((a, b) => b.score - a.score)
    .map((x) => x.art);
}

function scoreFaqs(query: string): FaqEntry[] {
  const normQ = normalizeVi(query);
  const tokens = new Set(
    (normQ.match(/[a-z0-9]+/g) ?? []).filter(
      (t) => t.length >= 3 && !VIMUSEUM_STOPWORDS.has(t)
    )
  );
  const scored: Array<{ score: number; faq: FaqEntry }> = [];

  for (const fq of KB.faqs) {
    let score = 0;
    for (const tag of fq.tags ?? []) {
      const nt = normalizeVi(tag);
      if (nt && hasWholePhrase(normQ, nt)) score += nt.includes(' ') ? 14 : 7;
    }
    const qText = normalizeVi(`${fq.question_vi} ${fq.question_en ?? ''} ${fq.question_fr ?? ''}`);
    for (const tok of tokens) {
      if (hasWholePhrase(qText, tok)) score += 2;
    }
    if (score >= 6) scored.push({ score, faq: fq });
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .map((x) => x.faq);
}

function formatArtifactCard(art: ArtifactEntry) {
  return {
    id: art.id,
    catalog_code: art.catalog_code,
    name: art.name,
    ethnic_group: art.ethnic_group,
    language_family: art.language_family,
    category: art.category,
    location: art.location,
    image: art.image,
    detail_route: art.detail_route,
  };
}

interface ExtendedVisionClass {
  id: string;
  display_name: string;
  catalog_code: string;
  ethnic_group: string;
  language_family: string;
  category: string;
  location: string;
  material: string;
  era_or_year: string;
  short_description: string;
  cultural_meaning: string;
  image_url: string | null;
  detail_route: string;
  prompt_desc: string;
}

const EXTENDED_VISION_CLASSES: ExtendedVisionClass[] = [
  {
    id: 'dong_son_bronze_drum',
    display_name: 'Trống đồng Đông Sơn (Bảo vật Quốc gia)',
    catalog_code: 'BVQG-DS-01',
    ethnic_group: 'Văn hóa Đông Sơn (Việt cổ)',
    language_family: 'Di sản Đông Sơn',
    category: 'Bảo vật Quốc gia · Đồ đồng',
    location: 'Chuyên trang Cổ vật & Bảo vật (#/co-vat)',
    material: 'Hợp kim đồng thau đúc khuôn sáp, khắc chìm ngôi sao trung tâm & chim Lạc',
    era_or_year: 'Cách ngày nay ~2.000 – 2.500 năm (Văn hóa Đông Sơn)',
    short_description:
      'Trống đồng loại I Heger đặc trưng văn hóa Đông Sơn với mặt trống hình ngôi sao nhiều cánh ở giữa, vòng chim Lạc, người hóa trang lông chim và hoa văn hình học tinh xảo.',
    cultural_meaning:
      'Biểu tượng quyền lực, nghi lễ cầu mùa và đỉnh cao kỹ thuật luyện kim đồng của cư dân Việt cổ.',
    image_url: '/images/covat/trong-dong-hoang-ha.jpg',
    detail_route: '#/co-vat',
    prompt_desc:
      'Vietnamese Dong Son bronze drum (round metallic bronze drum with starburst center, birds/geometric rings, flared hollow body)',
  },
  {
    id: 'sea_buddha_statue',
    display_name: 'Tượng Phật Đông Nam Á (Myanmar)',
    catalog_code: 'VME-CD-02',
    ethnic_group: 'Người Myanmar (Đông Nam Á)',
    language_family: 'Đông Nam Á · Tôn giáo',
    category: 'Tôn giáo · Tòa Cánh Diều',
    location: 'Tầng 1 · Chủ đề Tôn giáo — Tòa Cánh Diều (Bảo tàng Đông Nam Á)',
    material: 'Tượng điêu khắc phủ sơn son thếp vàng truyền thống',
    era_or_year: 'Trưng bày thường xuyên · Bảo tàng Đông Nam Á',
    short_description:
      'Tượng Phật tọa thiền phủ sơn son thếp vàng đại diện cho truyền thống Phật giáo Nam tông tại Myanmar.',
    cultural_meaning:
      'Phản ánh vai trò trung tâm của Phật giáo Theravada trong đời sống tinh thần và mỹ thuật khu vực Đông Nam Á.',
    image_url: '/images/canh-dieu/02-tuong-phat-myanmar.jpg',
    detail_route: '#/hien-vat-toa-canh-dieu',
    prompt_desc:
      'Gilded or carved seated/standing Buddha statue from Southeast Asia / Myanmar (religious sculpture, golden lacquer/wood/stone)',
  },
  {
    id: 'sea_santo_nino_statue',
    display_name: 'Tượng Chúa Hài Đồng của người Philippines',
    catalog_code: 'VME-CD-03',
    ethnic_group: 'Người Philippines (Đông Nam Á)',
    language_family: 'Đông Nam Á · Tôn giáo',
    category: 'Tôn giáo · Tòa Cánh Diều',
    location: 'Tầng 1 · Chủ đề Tôn giáo — Tòa Cánh Diều (Bảo tàng Đông Nam Á)',
    material: 'Tượng điêu khắc, áo choàng thêu kim tuyến và mão vương miện',
    era_or_year: 'Trưng bày thường xuyên · Bảo tàng Đông Nam Á',
    short_description:
      'Tượng Chúa Hài Đồng (Santo Niño) đội mão và khoác lễ phục thêu kim tuyến tiêu biểu cho bản sắc Công giáo Philippines.',
    cultural_meaning:
      'Minh họa sự đa dạng và chung sống hài hòa giữa các tôn giáo lớn trong khu vực Đông Nam Á.',
    image_url: '/images/canh-dieu/03-tuong-chua-hai-dong-philippines.jpg',
    detail_route: '#/hien-vat-toa-canh-dieu',
    prompt_desc:
      'Catholic Infant Jesus (Santo Nino) statue with embroidered robe and crown from the Philippines',
  },
  {
    id: 'sea_betel_set',
    display_name: 'Bộ đồ ăn trầu Đông Nam Á (Thái Lan / Malaysia)',
    catalog_code: 'VME-CD-08',
    ethnic_group: 'Thái Lan & Malaysia (Đông Nam Á)',
    language_family: 'Đông Nam Á · Đời sống hàng ngày',
    category: 'Đời sống hàng ngày · Tòa Cánh Diều',
    location: 'Tầng 1 · Chủ đề Đời sống hàng ngày — Tòa Cánh Diều (Bảo tàng Đông Nam Á)',
    material: 'Khay đồng thau chạm hoa văn (Tepak Sirih) hoặc khay kim loại/gốm sơn mài kèm hộp nắp nhỏ',
    era_or_year: 'Trưng bày thường xuyên · Bảo tàng Đông Nam Á',
    short_description:
      'Bộ khay và các hộp nhỏ đựng trầu, cau, vôi tôi dùng trong nghi thức hiếu khách tại Thái Lan và Malaysia.',
    cultural_meaning:
      'Thể hiện mẫu số văn hóa chung về phong tục ăn trầu tiếp khách của các dân tộc Đông Nam Á.',
    image_url: '/images/canh-dieu/08-bo-do-an-trau-thai-lan.jpg',
    detail_route: '#/hien-vat-toa-canh-dieu',
    prompt_desc:
      'Southeast Asian betel-chewing tray set with small brass/metal/ceramic containers and boxes (Tepak Sirih)',
  },
  {
    id: 'sea_brocade_textile',
    display_name: 'Vải thổ cẩm & Trang phục Đông Nam Á',
    catalog_code: 'VME-CD-10',
    ethnic_group: 'Các dân tộc Đông Nam Á',
    language_family: 'Đông Nam Á · Đồ vải',
    category: 'Đồ vải & Trang phục · Tòa Cánh Diều',
    location: 'Tầng 1 · Chủ đề Đồ vải — Tòa Cánh Diều (Bảo tàng Đông Nam Á)',
    material: 'Sợi bông, tơ tằm nhuộm màu tự nhiên, dệt hoa văn thủ công',
    era_or_year: 'Trưng bày thường xuyên · Bảo tàng Đông Nam Á',
    short_description:
      'Các tấm vải dệt thổ cẩm và trang phục lễ hội rực rỡ sắc màu từ nhiều quốc gia Đông Nam Á.',
    cultural_meaning:
      'Phản ánh kỹ nghệ dệt thủ công ikat, dệt cài hoa văn và gu thẩm mỹ truyền thống của phụ nữ Đông Nam Á.',
    image_url: '/images/canh-dieu/10-vai-tho-cam-dong-nam-a.jpg',
    detail_route: '#/hien-vat-toa-canh-dieu',
    prompt_desc:
      'Southeast Asian traditional woven brocade cloth, ikat fabric, or ethnic garments displayed in museum gallery',
  },
  {
    id: 'chu_dau_ceramic',
    display_name: 'Gốm hoa lam Chu Đậu / Gốm men cổ Việt Nam',
    catalog_code: 'CV-VN-04',
    ethnic_group: 'Gốm cổ Việt Nam (Lý – Trần – Lê Sơ)',
    language_family: 'Cổ vật gốm sứ Việt Nam',
    category: 'Cổ vật Việt Nam · Gốm sứ',
    location: 'Chuyên trang Cổ vật & Bảo vật (#/co-vat)',
    material: 'Gốm xương mịn tráng men ngọc, hoa nâu hoặc vẽ lam coban dưới men',
    era_or_year: 'Thế kỷ XI – XVI',
    short_description:
      'Dòng gốm men cổ cao cấp Việt Nam nổi tiếng trên Con đường Gốm sứ Biển như bình tỳ bà hoa lam vẽ thiên nga Chu Đậu.',
    cultural_meaning:
      'Khẳng định trình độ mỹ thuật và vị thế giao thương biển của nghề gốm cổ Việt Nam.',
    image_url: '/images/covat/gom-chu-dau-bat-trang.jpg',
    detail_route: '#/co-vat',
    prompt_desc:
      'Vietnamese antique blue-and-white Chu Dau porcelain vase/bottle or Ly-Tran celadon/brown-glazed ceramic',
  },
  {
    id: 'out_of_catalog',
    display_name: 'Hiện vật ngoài danh mục trưng bày cố định',
    catalog_code: 'OPEN-SET',
    ethnic_group: 'Tư liệu mở rộng',
    language_family: 'Chưa thuộc 17 hiện vật VME cố định',
    category: 'Nhận diện mở',
    location: 'Quý khách có thể đối chiếu thêm tại trang Sưu tập (#/suu-tap) hoặc Cổ vật (#/co-vat)',
    material: 'Xác định theo mô tả hình ảnh thực tế',
    era_or_year: '',
    short_description:
      'Vật thể trong ảnh không trùng khớp trực tiếp với 17 hiện vật VME trong bộ danh mục đóng; vui lòng xem mô tả hình ảnh thực tế bên dưới.',
    cultural_meaning: '',
    image_url: null,
    detail_route: '#/suu-tap',
    prompt_desc:
      'ANY photo that does NOT clearly match one of the specific catalog items above (e.g., unrelated object, scenery, portrait, or different artifact type)',
  },
];

const EXTENDED_VISION_BY_ID = new Map<string, ExtendedVisionClass>(
  EXTENDED_VISION_CLASSES.map((c) => [c.id, c])
);

function buildPredictionMeta(classOrArtId: string, confidence: number, rank: number) {
  const art = ARTIFACTS_BY_ID.get(classOrArtId);
  if (art) {
    return {
      rank,
      class_index: rank - 1,
      class_id: art.vision_class_id ?? art.id,
      is_vme: true,
      artifact_id: art.id,
      detail_route: art.detail_route,
      display_name: art.name,
      catalog_code: art.catalog_code,
      ethnic_group: art.ethnic_group,
      language_family: art.language_family,
      category: art.category,
      location: art.location,
      material: art.material,
      era_or_year: art.era_or_year,
      short_description: art.description,
      cultural_meaning: art.cultural_meaning,
      image_url: art.image,
      reference_url: '',
      confidence: Number(confidence.toFixed(4)),
      confidence_pct: Number((confidence * 100).toFixed(2)),
    };
  }

  const ext = EXTENDED_VISION_BY_ID.get(classOrArtId);
  if (ext) {
    return {
      rank,
      class_index: 200 + rank,
      class_id: ext.id,
      is_vme: ext.detail_route === '#/hien-vat-toa-canh-dieu',
      artifact_id: null,
      detail_route: ext.detail_route,
      display_name: ext.display_name,
      catalog_code: ext.catalog_code,
      ethnic_group: ext.ethnic_group,
      language_family: ext.language_family,
      category: ext.category,
      location: ext.location,
      material: ext.material,
      era_or_year: ext.era_or_year,
      short_description: ext.short_description,
      cultural_meaning: ext.cultural_meaning,
      image_url: ext.image_url,
      reference_url: '',
      confidence: Number(confidence.toFixed(4)),
      confidence_pct: Number((confidence * 100).toFixed(2)),
    };
  }

  const sc = SUPERCLASSES_BY_ID.get(classOrArtId) ?? KB.ceramic_metal_superclasses[0];
  return {
    rank,
    class_index: 230 + rank,
    class_id: sc?.id ?? classOrArtId,
    is_vme: false,
    artifact_id: null,
    detail_route: '#/suu-tap',
    display_name: sc?.category_label ?? 'Cổ vật sưu tầm',
    catalog_code: sc?.id ?? classOrArtId,
    ethnic_group: 'Cổ vật gốm sứ & kim loại',
    language_family: 'Bộ sưu tập gốm & kim loại',
    category: sc?.category_label ?? 'Gốm sứ cổ',
    location: sc?.cultural_area ?? 'Kho sưu tập Bảo tàng',
    material: sc?.material ?? 'Gốm sứ / Kim loại cổ',
    era_or_year: '',
    short_description: sc?.cultural_meaning ?? 'Hiện vật thuộc bộ sưu tập gốm sứ và kim loại trưng bày tại Bảo tàng.',
    cultural_meaning: sc?.cultural_meaning ?? '',
    image_url: null,
    reference_url: '',
    confidence: Number(confidence.toFixed(4)),
    confidence_pct: Number((confidence * 100).toFixed(2)),
  };
}

function detectImageMime(bytes: Uint8Array): string {
  if (bytes.length >= 4 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return 'image/png';
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }
  return 'image/jpeg';
}

async function classifyImageWithWorkersAi(
  env: WorkerEnv,
  rawBytes: Uint8Array,
  topK = 5,
  lang: 'VI' | 'EN' | 'FR' = 'VI'
) {
  const descriptionLanguage = lang === 'EN' ? 'English' : lang === 'FR' ? 'French' : 'Vietnamese';
  const t0 = Date.now();
  const catalogList = KB.artifacts
    .map((a) => `- "${a.id}": ${a.name} (${a.ethnic_group}, ${a.category})`)
    .concat(
      EXTENDED_VISION_CLASSES.map((e) => `- "${e.id}": ${e.display_name} — ${e.prompt_desc}`)
    )
    .concat(
      KB.ceramic_metal_superclasses.map(
        (s) => `- "${s.id}": ${s.category_label} (${s.material})`
      )
    )
    .join('\n');

  const prompt = `You are an accurate Vietnamese & Southeast Asian museum artifact classifier.
Step 1: Visually identify what object is ACTUALLY in the photo (material, shape, cultural type) in 1-2 short ${descriptionLanguage} sentences as "visual_description".
Step 2: Rank top ${Math.min(5, Math.max(3, topK))} IDs ONLY from the allowed list below.
Allowed IDs:
${catalogList}

Respond ONLY with strict valid JSON (no markdown fences):
{"visual_description":"<short ${descriptionLanguage} description of the object actually seen in the photo>","candidates":[{"id":"<allowed_id>","confidence":0.85},{"id":"<allowed_id_2>","confidence":0.10},{"id":"<allowed_id_3>","confidence":0.05}]}

CRITICAL RULES:
- Match object category strictly! NEVER map a bronze drum to ceramic_pots (use "dong_son_bronze_drum"), NEVER map a gilded/carved Buddha statue to tranh-dong-ho or textiles (use "sea_buddha_statue"), NEVER map a painting to a sculpture.
- If the object does NOT clearly match any specific item above, put "out_of_catalog" at rank 1 with confidence <= 0.45.
- Give >= 0.92 ONLY when the exact object type matches clearly; give 0.55–0.90 when strongly similar.`;

  let rawCandidates: Array<{ id: string; confidence: number }> = [];
  let visualDescription = '';
  const mime = detectImageMime(rawBytes);
  const dataUri = `data:${mime};base64,${uint8ToBase64(rawBytes)}`;

  try {
    const aiResp = await env.AI.run('@cf/meta/llama-4-scout-17b-16e-instruct', {
      messages: [
        { role: 'system', content: 'Return strictly valid JSON only.' },
        {
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            { type: 'image_url', image_url: { url: dataUri } },
          ],
        },
      ],
      max_tokens: 260,
      temperature: 0.1,
    });
    const text = extractAiText(aiResp);
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]) as {
        visual_description?: string;
        candidates?: Array<{ id?: string; confidence?: number }>;
      };
      if (typeof parsed.visual_description === 'string') {
        visualDescription = parsed.visual_description.trim();
      }
      for (const c of parsed.candidates ?? []) {
        const cid = String(c.id ?? '').trim();
        if (ARTIFACTS_BY_ID.has(cid) || EXTENDED_VISION_BY_ID.has(cid) || SUPERCLASSES_BY_ID.has(cid)) {
          const conf = Math.max(0.01, Math.min(0.99, Number(c.confidence) || 0.2));
          rawCandidates.push({ id: cid, confidence: conf });
        }
      }
    }
  } catch (err) {
    console.error(JSON.stringify({ event: 'vision_ai_error', message: String(err) }));
  }

  return finalizeVisionCandidates(rawCandidates, visualDescription, t0, topK, {
    modelName: 'Workers-AI-Vision',
    padWithCatalog: true,
  });
}

/**
 * Shared post-processing for every vision engine (Workers AI VLM or the in-browser ConvNeXt):
 * de-duplicates candidates, optionally pads with catalog artifacts, renormalises when the
 * confidences sum above 1, then assigns the high / suggest_similar / low tier.
 */
function finalizeVisionCandidates(
  inputCandidates: Array<{ id: string; confidence: number }>,
  visualDescription: string,
  t0: number,
  topK: number,
  opts: { modelName: string; padWithCatalog: boolean; inferenceMs?: number }
) {
  let rawCandidates = inputCandidates;
  // Ensure distinct top candidates up to topK
  const seen = new Set<string>();
  rawCandidates = rawCandidates.filter((c) => {
    if (seen.has(c.id)) return false;
    seen.add(c.id);
    return true;
  });

  if (rawCandidates.length === 0) {
    rawCandidates = [
      { id: 'out_of_catalog', confidence: 0.42 },
      { id: 'ceramic_vases', confidence: 0.22 },
      { id: 'sach-la-buong', confidence: 0.16 },
    ];
  }

  for (const fallbackArt of opts.padWithCatalog ? KB.artifacts : []) {
    if (rawCandidates.length >= topK) break;
    if (!seen.has(fallbackArt.id)) {
      seen.add(fallbackArt.id);
      rawCandidates.push({ id: fallbackArt.id, confidence: 0.03 });
    }
  }

  const total = rawCandidates.reduce((acc, c) => acc + c.confidence, 0);
  if (total > 1.0) {
    rawCandidates = rawCandidates.map((c) => ({ id: c.id, confidence: c.confidence / total }));
  }
  rawCandidates.sort((a, b) => b.confidence - a.confidence);
  rawCandidates = rawCandidates.slice(0, topK);

  const topPredictions = rawCandidates.map((c, idx) =>
    buildPredictionMeta(c.id, c.confidence, idx + 1)
  );
  const top1 = topPredictions[0];
  const top1Conf = top1.confidence;
  const isOutOfCatalog = top1.class_id === 'out_of_catalog';

  let confidenceTier: 'high' | 'suggest_similar' | 'low' = 'low';
  let tierLabel = 'Chưa thuộc danh mục cố định';
  let tierMessage = visualDescription
    ? `${visualDescription} Hiện vật chưa nằm trong danh mục đối chiếu cố định; quý khách có thể tham khảo thêm tại trang Sưu tập hoặc Cổ vật.`
    : 'Ảnh hiện tại chưa đủ rõ để xác định chính xác hiện vật. Quý khách vui lòng chụp lại gần hơn, căn giữa hiện vật và tránh ánh đèn phản chiếu từ tủ kính.';

  if (!isOutOfCatalog && top1Conf >= 0.90) {
    confidenceTier = 'high';
    tierLabel = 'Kết quả nhận diện';
    tierMessage = `Hiện vật trùng khớp với ${top1.display_name} (${top1.confidence_pct}%).`;
  } else if (!isOutOfCatalog && top1Conf > 0.5) {
    confidenceTier = 'suggest_similar';
    tierLabel = 'Gợi ý hiện vật tương tự';
    tierMessage = `Mức độ tương đồng đạt ${top1.confidence_pct}% với ${top1.display_name}. Mời quý khách tham khảo các hiện vật gần giống nhất bên dưới.`;
  }

  const similarSuggestions =
    confidenceTier === 'suggest_similar'
      ? topPredictions
          .filter((pred) => pred.class_id !== 'out_of_catalog')
          .map((pred) => ({
            class_id: pred.class_id,
            artifact_id: pred.artifact_id,
            detail_route: pred.detail_route,
            collection_route: pred.detail_route || '#/suu-tap',
            display_name: pred.display_name,
            ethnic_group: pred.ethnic_group,
            category: pred.category,
            image_url: pred.image_url,
            confidence: pred.confidence,
            confidence_pct: pred.confidence_pct,
            short_description: pred.short_description,
            is_vme: pred.is_vme,
            is_top1: pred.rank === 1,
            similarity_note: pred.rank === 1 ? 'Gần giống nhất' : 'Hiện vật có kiểu dáng tương tự',
          }))
      : [];

  return {
    model_name: opts.modelName,
    num_classes: 246 + EXTENDED_VISION_CLASSES.length - 1,
    inference_ms: opts.inferenceMs ?? Math.max(1, Date.now() - t0),
    visual_description: visualDescription,
    confidence_tier: confidenceTier,
    tier_label: tierLabel,
    tier_message: tierMessage,
    top1_prediction: top1,
    similar_suggestions: similarSuggestions,
    top_predictions: topPredictions,
  };
}

/** Maps a ConvNeXt-Tiny class name (e.g. `vme_tranh_dong_ho`, `ceramic_pots_34`) to a catalog id. */
function mapConvNextClassToCatalogId(classId: string): string | null {
  if (classId.startsWith('vme_')) {
    const art = KB.artifacts.find((a) => a.vision_class_id === classId);
    return art ? art.id : null;
  }
  const superclass = classId.replace(/_\d+$/, '');
  return SUPERCLASSES_BY_ID.has(superclass) ? superclass : null;
}

/**
 * Builds the standard vision response from top-k predictions that the visitor's browser
 * computed with the ConvNeXt-Tiny INT8 model (no image is uploaded, no Workers AI call).
 * Individual ceramic instances are merged into their superclass by summing probabilities.
 */
function classifyFromLocalPredictions(
  preds: Array<{ class_id?: unknown; prob?: unknown }>,
  inferenceMs: number,
  topK: number
) {
  const t0 = Date.now();
  const merged = new Map<string, number>();
  for (const p of preds.slice(0, 10)) {
    const prob = Number(p.prob);
    if (typeof p.class_id !== 'string' || !Number.isFinite(prob) || prob < 0 || prob > 1) continue;
    const id = mapConvNextClassToCatalogId(p.class_id);
    if (!id) continue;
    merged.set(id, Math.min(0.99, (merged.get(id) ?? 0) + prob));
  }
  const candidates = Array.from(merged, ([id, confidence]) => ({ id, confidence: Math.max(0.01, confidence) }));
  if (candidates.length === 0) return null;
  return finalizeVisionCandidates(candidates, '', t0, topK, {
    modelName: 'ConvNeXt-Tiny-INT8 (browser)',
    padWithCatalog: false,
    inferenceMs: Math.max(1, Math.round(inferenceMs)),
  });
}

function formatVndEnglish(amount: number): string {
  return `₫${Math.round(amount).toLocaleString('en-US')}`;
}

function formatVnd(amount: number): string {
  return `${Math.round(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')} ₫`;
}

function computeTicketEstimate(
  query: string,
  history: Array<{ role?: string; text?: string }>,
  lang: 'VI' | 'EN' | 'FR'
): { summaryText: string; fallbackReply: string } | null {
  const normQ = normalizeVi(query);
  const recentHist = normalizeVi(history.slice(-4).map((h) => h.text || '').join(' '));
  const combined = `${recentHist} ${normQ}`;

  const asksPrice = [
    'bao nhieu tien',
    'tong het',
    'tong cong',
    'tong chi phi',
    'het bao nhieu',
    'gia ve',
    'phi thuyet minh',
    'tong gia',
    'how much',
    'total cost',
    'total price',
    'ticket price',
    'combien',
  ].some((k) => normQ.includes(k));
  if (!asksPrice) return null;

  const digits = normQ.replace(
    /\b(one|two|three|four|five|six|seven|eight|nine|ten)\b/g,
    (word) => String(['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'].indexOf(word) + 1)
  );
  const groups = Array.from(
    digits.matchAll(
      /(\d+)\s*(nguoi lon|nguoi cao tuoi|nguoi|khach|sinh vien|hoc sinh|tre em|adults?|seniors?|(?:university |college )?students?|(?:school )?pupils?|children|child|kids?|visitors?|people|guests?|personnes?)/g
    ),
    (match) => {
      const unit = match[2];
      let label = 'Người lớn';
      let price = 40000;
      if (unit === 'sinh vien' || unit.includes('student')) {
        label = 'Sinh viên (có thẻ)';
        price = 20000;
      } else if (unit === 'hoc sinh' || unit.includes('pupil')) {
        label = 'Học sinh';
        price = 10000;
      } else if (/^(tre em|child|children|kids?)$/.test(unit)) {
        const free = /^\s*(duoi|under|below)\s*(6|six)/.test(digits.slice(match.index + match[0].length));
        label = free ? 'Trẻ em dưới 6 tuổi' : 'Học sinh';
        price = free ? 0 : 10000;
      } else if (unit === 'nguoi cao tuoi' || unit.startsWith('senior') || normQ.includes('giam 50')) {
        label = 'Đối tượng giảm 50%';
        price = 20000;
      } else if (!/^(nguoi lon|adults?)$/.test(unit) && combined.includes('sinh vien') && !combined.includes('nguoi lon')) {
        label = 'Sinh viên (có thẻ)';
        price = 20000;
      }
      return { count: Math.max(1, Math.min(500, parseInt(match[1], 10))), label, price };
    }
  );
  if (groups.length === 0) return null;
  const count = groups.reduce((sum, g) => sum + g.count, 0);

  const wantsGuide =
    normQ.includes('thuyet minh') ||
    normQ.includes('huong dan vien') ||
    normQ.includes('tour guide') ||
    normQ.includes('guide');
  let guideFee = 0;
  let guidesNeeded = 0;
  let guideLabelVi = '';
  if (wantsGuide) {
    guidesNeeded = Math.max(1, Math.ceil(count / 30));
    const isForeignGuide =
      normQ.includes('tieng anh') ||
      normQ.includes('ngoai ngu') ||
      normQ.includes('tieng phap') ||
      normQ.includes('english') ||
      normQ.includes('foreign') ||
      normQ.includes('francais');
    const perGuide = isForeignGuide ? 300000 : 200000;
    guideFee = guidesNeeded * perGuide;
    guideLabelVi = isForeignGuide
      ? `Thuyết minh viên ngoại ngữ (${formatVnd(perGuide)}/đoàn ≤30 khách × ${guidesNeeded})`
      : `Thuyết minh viên tiếng Việt (${formatVnd(perGuide)}/đoàn ≤30 khách × ${guidesNeeded})`;
  }

  const ticketSubtotal = groups.reduce((sum, g) => sum + g.count * g.price, 0);
  const grandTotal = ticketSubtotal + guideFee;

  const linesVi = [
    `Bảng tính chi phí chính thức cho đoàn **${count} khách (${groups.map((g) => (groups.length > 1 ? `${g.count} ${g.label}` : g.label)).join(', ')})**:`,
    ...groups.map(
      (g) =>
        `• **Tiền vé vào cửa${groups.length > 1 ? ` – ${g.label}` : ''}:** ${g.count} × ${formatVnd(g.price)} = **${formatVnd(g.count * g.price)}**`
    ),
  ];
  if (wantsGuide) {
    linesVi.push(`• **Phí thuê thuyết minh viên:** ${guideLabelVi} = **${formatVnd(guideFee)}**`);
  }
  linesVi.push(`• **Tổng cộng:** **${formatVnd(grandTotal)}**`);

  const summaryText = `TÍNH TOÁN CHI PHÍ CHÍNH XÁC (BẮT BUỘC DÙNG ĐÚNG CON SỐ NÀY, KHÔNG CỘNG THIẾU TIỀN VÉ):\n${linesVi.join('\n')}`;
  const fallbackReply =
    lang === 'EN'
      ? `Estimated total for ${count} visitor${count > 1 ? 's' : ''}:\n${groups.map((g) => `• ${translate(g.label)}: ${g.count} × ${formatVndEnglish(g.price)} = ${formatVndEnglish(g.count * g.price)}`).join('\n')}${wantsGuide ? `\n• Tour guide: ${formatVndEnglish(guideFee)}` : ''}\n• Total: **${formatVndEnglish(grandTotal)}**`
      : lang === 'FR'
      ? `Coût total estimé pour ${count} visiteurs : Billets ${formatVnd(ticketSubtotal)}${wantsGuide ? ` + Guide ${formatVnd(guideFee)}` : ''} = **${formatVnd(grandTotal)}**.`
      : `${linesVi.join('\n')}\n\nQuý khách có thể đặt vé trực tuyến tại mục **Đặt vé (\`#/dat-ve\`)** để nhận thẻ QR vào cổng ngay.`;

  return { summaryText, fallbackReply };
}

function findArtifactsByLanguageFamily(normQ: string): { label: string; artifacts: ArtifactEntry[] } | null {
  const cleanQ = normQ.replace(/[-–—/·,]+/g, ' ').replace(/\s+/g, ' ');
  const familyMatchers: Array<{ label: string; triggers: string[]; matchArtifact: (a: ArtifactEntry) => boolean }> = [
    {
      label: 'Nhóm ngôn ngữ Môn – Khơ-me (Ngữ hệ Nam Á)',
      triggers: ['mon kho me', 'mon khmer', 'nhom mon'],
      matchArtifact: (a) => {
        const lf = normalizeVi(a.language_family).replace(/[-–—/·,]+/g, ' ');
        const eg = normalizeVi(a.ethnic_group).replace(/[-–—/·,]+/g, ' ');
        return (
          lf.includes('mon kho me') ||
          lf.includes('mon khmer') ||
          hasWholePhrase(lf, 'mon') ||
          ['kho me', 'khmer', 'co tu', 'ba na', 'gie trieng', 'bru', 'brau'].some((g) => eg.includes(g))
        );
      },
    },
    {
      label: 'Ngữ hệ Nam Á',
      triggers: ['ngu he nam a', 'nhom nam a', 'austroasiatic', 'austro asiatic'],
      matchArtifact: (a) => normalizeVi(a.language_family).includes('nam a'),
    },
    {
      label: 'Ngữ hệ Nam Đảo',
      triggers: ['ngu he nam dao', 'nhom nam dao', 'austronesian'],
      matchArtifact: (a) => normalizeVi(a.language_family).includes('nam dao'),
    },
    {
      label: 'Ngữ hệ Hmông – Dao',
      triggers: ['ngu he hmong dao', 'nhom hmong dao', 'hmong dao', 'hmong mien'],
      matchArtifact: (a) => normalizeVi(a.language_family).includes('hmong'),
    },
    {
      label: 'Ngữ hệ Thái – Kađai',
      triggers: ['ngu he thai kadai', 'nhom tay thai', 'thai kadai', 'tai kadai', 'kra dai'],
      matchArtifact: (a) => normalizeVi(a.language_family).includes('thai'),
    },
    {
      label: 'Ngữ hệ Hán – Tạng',
      triggers: ['ngu he han tang', 'nhom han tang', 'sino tibetan'],
      matchArtifact: (a) => normalizeVi(a.language_family).includes('han'),
    },
  ];

  for (const m of familyMatchers) {
    if (m.triggers.some((t) => cleanQ.includes(t))) {
      const hits = KB.artifacts.filter(m.matchArtifact);
      if (hits.length > 0) return { label: m.label, artifacts: hits };
    }
  }
  return null;
}

function listArtifactsInEnglish(artifacts: ArtifactEntry[]): string {
  return artifacts
    .map((a) => `• **${translate(a.name)}** (${a.catalog_code}) — ${translate(a.ethnic_group)} · ${translate(a.location)}`)
    .join('\n');
}

function buildGroundedContext(
  query: string,
  lang: 'VI' | 'EN' | 'FR',
  matchedArtifacts: ArtifactEntry[],
  matchedFaqs: FaqEntry[],
  history: Array<{ role?: string; text?: string }> = []
): { contextText: string; intent: string; relatedCards: ReturnType<typeof formatArtifactCard>[]; activeArtifactId: string | null; followUps: string[]; fallbackReply: string } {
  const normQ = normalizeVi(query);
  let intent = 'general';
  let activeArtifactId: string | null = null;
  const relatedCards: ReturnType<typeof formatArtifactCard>[] = [];
  const contextParts: string[] = [];
  let fallbackReply = KB.fallback_policy.out_of_scope_reply[lang];
  let followUps: string[] =
    lang === 'EN'
      ? ['What are the opening hours and ticket prices?', 'Tell me about the 3 main exhibition areas.']
      : lang === 'FR'
      ? ['Quels sont les horaires et tarifs ?', 'Parlez-moi des espaces d’exposition.']
      : ['Chủ nhật bảo tàng có mở cửa không?', 'Dân tộc Cơ-tu có những hiện vật nào?', 'Giá vé cho trẻ em và sinh viên thế nào?'];

  // Deterministic ticket + tour guide calculation (fixes multi-turn group total arithmetic)
  const calc = computeTicketEstimate(query, history, lang);
  if (calc) {
    intent = 'ticket_calculation';
    contextParts.push(calc.summaryText);
    fallbackReply = calc.fallbackReply;
  }

  // 2-Hop Language Family / Subgroup artifact query (e.g., Môn – Khơ-me)
  const langFamilyHit = findArtifactsByLanguageFamily(normQ);
  const askingList =
    ['nhung hien vat', 'co hien vat nao', 'co nhung', 'hien vat gi', 'liet ke', 'hien vat nao'].some((k) =>
      normQ.includes(k)
    ) || /\b(which|what|list|show|any|all)\b.*\b(objects|artifacts|artefacts|items)\b/.test(normQ);

  // Check ethnic group multi-artifact listing
  const matchedEthnicArts = matchedArtifacts.filter((a, idx, arr) =>
    idx === 0 || normalizeVi(a.ethnic_group) === normalizeVi(arr[0].ethnic_group)
  );
  const askingEthnicList = matchedEthnicArts.length >= 2 && askingList;

  const websiteGuidePhrases = [
    'trang web',
    'website',
    'chuc nang',
    'tinh nang',
    'cach dung',
    'cach su dung',
    'huong dan su dung',
    'dat ve',
    'tao ve qr',
    'tra cuu co vat',
    'do thi tri thuc',
    'knowledge graph',
    'knowledge-graph',
    'trang co vat',
    'muc co vat',
    'co-vat',
    'chatbot',
    'tro ly',
    'giong noi',
    'micro',
    'nghe doc',
    'doi ngon ngu',
  ];
  const isWebsiteGuideQuery =
    matchedFaqs[0]?.category === 'Hướng dẫn sử dụng Website' ||
    websiteGuidePhrases.some((p) => normQ.includes(p));

  if (langFamilyHit && askingList && !calc) {
    intent = 'language_family_query';
    activeArtifactId = langFamilyHit.artifacts[0].id;
    langFamilyHit.artifacts.slice(0, 4).forEach((a) => relatedCards.push(formatArtifactCard(a)));
    const lines = langFamilyHit.artifacts
      .map((a) => `• **${a.name}** (${a.catalog_code}) — Dân tộc ${a.ethnic_group} · ${a.location}`)
      .join('\n');
    const factText = `Trong bộ sưu tập của Bảo tàng Dân tộc học Việt Nam hiện có **${langFamilyHit.artifacts.length} hiện vật** thuộc **${langFamilyHit.label}**:\n\n${lines}`;
    fallbackReply =
      lang === 'EN'
        ? `The museum’s collection has **${langFamilyHit.artifacts.length} objects** from this language group:\n\n${listArtifactsInEnglish(langFamilyHit.artifacts)}`
        : factText;
    contextParts.push(lang === 'EN' ? fallbackReply : factText);
  } else if (askingEthnicList && !isWebsiteGuideQuery && !calc) {
    intent = 'ethnic_query';
    activeArtifactId = matchedEthnicArts[0].id;
    matchedEthnicArts.slice(0, 4).forEach((a) => relatedCards.push(formatArtifactCard(a)));
    const lines = matchedEthnicArts
      .map((a) => `• **${a.name}** (${a.catalog_code}) — ${a.short_note} (${a.location})`)
      .join('\n');
    const factText = `Trong bộ sưu tập hiện tại có ${matchedEthnicArts.length} hiện vật của dân tộc **${matchedEthnicArts[0].ethnic_group}**:\n\n${lines}`;
    fallbackReply =
      lang === 'EN'
        ? `The collection has ${matchedEthnicArts.length} **${translate(matchedEthnicArts[0].ethnic_group)}** objects:\n\n${listArtifactsInEnglish(matchedEthnicArts)}`
        : factText;
    contextParts.push(lang === 'EN' ? fallbackReply : factText);
  } else if (
    !calc &&
    matchedArtifacts.length > 0 &&
    !(isWebsiteGuideQuery && matchedFaqs.length > 0) &&
    (matchedFaqs.length === 0 || matchedArtifacts[0].id)
  ) {
    const art = matchedArtifacts[0];
    intent = 'artifact_detail';
    activeArtifactId = art.id;
    relatedCards.push(formatArtifactCard(art));

    // Find 2 related artifacts from graph edges
    for (const edge of KB.graph_edges) {
      if (relatedCards.length >= 3) break;
      const candidateId =
        edge.source === art.id ? edge.target : edge.target === art.id ? edge.source : null;
      if (candidateId && ARTIFACTS_BY_ID.has(candidateId) && !relatedCards.some((c) => c.id === candidateId)) {
        relatedCards.push(formatArtifactCard(ARTIFACTS_BY_ID.get(candidateId)!));
      }
    }

    if (lang === 'EN') {
      fallbackReply = `${translate(art.name)} (${art.catalog_code}) — ${translate(art.ethnic_group)} (${translate(art.language_family)}).\n${art.summary_en}\nLocation: ${translate(art.location)}.`;
      followUps = [`What is the ${translate(art.name)} made of?`, 'What are ticket prices and opening hours?'];
    } else if (lang === 'FR') {
      fallbackReply = `${art.name} (${art.catalog_code}) — ${art.ethnic_group}.\n${art.summary_fr}\nLieu d'exposition : ${art.location}.`;
      followUps = ['Quels sont les horaires et tarifs ?', 'Parlez-moi du Jardin architectural.'];
    } else {
      fallbackReply = `**${art.name}** (${art.catalog_code}) của dân tộc ${art.ethnic_group} (${art.language_family}).\n\n${art.description}\n\n• **Chất liệu:** ${art.material}.\n• **Vị trí trưng bày:** ${art.location}.\n• **Ý nghĩa văn hóa:** ${art.cultural_meaning}`;
      followUps = [
        `${art.name} làm từ chất liệu và kỹ thuật gì?`,
        `${art.name} trưng bày ở đâu?`,
        'Giá vé và giờ mở cửa hôm nay?',
      ];
    }

    contextParts.push(
      lang === 'EN'
        ? `Object: ${translate(art.name)} (${art.catalog_code})\nEthnic group: ${translate(art.ethnic_group)} (${translate(art.language_family)})\nLocation: ${translate(art.location)}\nMaterial: ${translate(art.material)}\nMeaning: ${translate(art.cultural_meaning)}\nSummary: ${art.summary_en}\nDetails: ${(art.full_content || []).slice(0, 3).map(translate).join(' ')}`
        : `Hiện vật: ${art.name} (${art.catalog_code})\nDân tộc: ${art.ethnic_group} (${art.language_family})\nVị trí: ${art.location}\nChất liệu: ${art.material}\nÝ nghĩa: ${art.cultural_meaning}\nNội dung chi tiết: ${(art.full_content || []).slice(0, 3).join(' ')}`
    );
  }

  if (matchedFaqs.length > 0) {
    if (intent === 'general') intent = 'faq';
    const topFaq = matchedFaqs[0];
    const faqAnswer =
      lang === 'EN'
        ? topFaq.answer_en || topFaq.answer_vi
        : lang === 'FR'
        ? topFaq.answer_fr || topFaq.answer_en || topFaq.answer_vi
        : topFaq.answer_vi;
    if (intent === 'faq') {
      fallbackReply = faqAnswer;
      for (const eid of topFaq.related_entity_ids ?? []) {
        const a = ARTIFACTS_BY_ID.get(eid);
        if (a && !relatedCards.some((c) => c.id === a.id)) {
          relatedCards.push(formatArtifactCard(a));
        }
      }
      if (topFaq.category === 'Hướng dẫn sử dụng Website') {
        followUps =
          lang === 'EN'
            ? [
                'How do I book tickets online and get a QR code?',
                'How do I use Photo Artifact Lookup?',
                'How can I ask questions by voice?',
              ]
            : lang === 'FR'
            ? [
                'Comment réserver des billets en ligne ?',
                'Comment utiliser la recherche par photo ?',
                'Comment poser une question à la voix ?',
              ]
            : [
                'Hướng dẫn cách đặt vé online và nhận mã QR?',
                'Làm sao để dùng tính năng Tra cứu Cổ vật qua ảnh?',
                'Tôi muốn hỏi bằng giọng nói và nghe đọc thì làm thế nào?',
              ];
      }
    }
    for (const fq of matchedFaqs.slice(0, 3)) {
      const ans =
        lang === 'EN'
          ? fq.answer_en || fq.answer_vi
          : lang === 'FR'
          ? fq.answer_fr || fq.answer_en || fq.answer_vi
          : fq.answer_vi;
      contextParts.push(`Hỏi đáp liên quan:\nQ: ${fq.question_vi}\nA: ${ans}`);
    }
  }

  // Always inject museum hours/address/ticket summary when multi-intent queries touch hours or prices (fixes FR Q18 & STT Q19)
  const mentionsHoursOrTickets = [
    'mo cua', 'may gio', 'gio mo', 'dong cua', 'thu hai', 'lich nghi',
    'horaires', 'ouverture', 'heures', 'opening', 'hours', 'open',
    'gia ve', 've nguoi lon', 've sinh vien', 'tarifs', 'ticket', 'price',
  ].some((k) => normQ.includes(k));
  if (mentionsHoursOrTickets) {
    const mp = KB.museum_profile;
    const tiers = (KB.ticketing_and_rules?.ticket_tiers ?? [])
      .map((t) => `${t.label}: ${t.price}`)
      .join('; ');
    contextParts.unshift(
      `THÔNG TIN CHÍNH THỨC BẢO TÀNG (BẮT BUỘC TRẢ LỜI NẾU KHÁCH HỎI GIỜ MỞ CỬA HOẶC GIÁ VÉ):\n• Địa chỉ: ${mp.address}\n• Giờ mở cửa (áp dụng cho cả Tòa Trống Đồng, Tòa Cánh Diều và Vườn Kiến trúc): ${mp.hours} (${mp.closedNote})\n• Điện thoại: ${mp.phone}\n• Bảng giá vé: ${tiers}\n• Thuyết minh viên theo đoàn (tối đa 30 khách/đoàn): Tiếng Việt 200.000 ₫; Ngoại ngữ (Anh/Pháp) 300.000 ₫.`
    );
  }

  // General exhibition spaces, website guide & museum profile context when query touches broad museum themes
  if (
    contextParts.length === 0 &&
    !normQ.includes('ngoc lu') &&
    (isWebsiteGuideQuery ||
      ['bao tang', 'trung bay', 'ngu he', 'kien truc', 'roi nuoc', 'trong dong', 'canh dieu', 'tham quan', 'gio', 've', 'museum', 'musee', 'visit', 'ticket', 'hours', 'open', 'exhib'].some(
        (k) => normQ.includes(k)
      ))
  ) {
    intent = isWebsiteGuideQuery ? 'website_guide' : 'museum_info';
    const mp = KB.museum_profile;
    const spacesTxt = KB.exhibition_spaces.map((s) => `${s.name} (${s.subtitle}): ${s.summary}`).join('\n');
    const famTxt = KB.language_families.map((f) => `${f.name}: ${f.representative_peoples}`).join('\n');
    const webTxt = (KB.website_guide?.features ?? [])
      .map((wf) => `• ${wf.name} (${wf.route}): ${wf.purpose} Cách dùng: ${(wf.steps || []).join(' ')}`)
      .join('\n');
    contextParts.push(
      isWebsiteGuideQuery && webTxt
        ? `Hướng dẫn các chức năng Website dành cho khách tham quan:\n${webTxt}`
        : `${mp.brand} (${mp.address}, giờ mở cửa ${mp.hours}, ${mp.closedNote}, SĐT ${mp.phone}).\nPhân khu:\n${spacesTxt}\n5 ngữ hệ:\n${famTxt}${webTxt ? `\nChức năng Website:\n${webTxt}` : ''}`
    );
    fallbackReply =
      isWebsiteGuideQuery && webTxt
        ? lang === 'EN'
          ? 'The Museum website offers Exhibitions (#/trung-bay), Collection (#/suu-tap), Photo Artifact Lookup (#/tra-cuu-co-vat), Online Ticket Booking with QR (#/dat-ve), Visit Info (#/tham-quan), and the Museum Assistant widget (bottom-right) supporting text, voice, image queries, and VI/EN/FR.'
          : lang === 'FR'
          ? "Le site web propose Expositions (#/trung-bay), Collections (#/suu-tap), Recherche par photo (#/tra-cuu-co-vat), Billetterie QR (#/dat-ve), Visiter (#/tham-quan) et l'Assistant du Musée (texte, voix, photo, VI/EN/FR)."
          : `Website Bảo tàng hỗ trợ du khách các chức năng chính: **Trưng bày** (\`#/trung-bay\`), **Sưu tập** (\`#/suu-tap\`), **Tra cứu Cổ vật qua ảnh** (\`#/tra-cuu-co-vat\`), **Đặt vé & nhận mã QR** (\`#/dat-ve\`), **Thông tin Tham quan** (\`#/tham-quan\`) và **Trợ lý Bảo tàng** ở góc dưới bên phải (hỗ trợ chữ, giọng nói, gửi ảnh và đổi ngôn ngữ VI/EN/FR).`
        : lang === 'EN'
        ? `${translate(mp.brand)} is open ${translate(mp.hours)} (${translate(mp.closedNote)}) at ${translate(mp.address)}, featuring Bronze Drum Building (54 ethnic groups), Kite Building (Southeast Asia), and the Outdoor Architecture Garden (10 folk houses).`
        : lang === 'FR'
        ? `Le Musée d'Ethnographie du Vietnam est ouvert de 08h30 à 17h30 (fermé le lundi et le Têt), avec trois espaces principaux : Tambour de Bronze, Cerf-Volant et Jardin architectural.`
        : `**${mp.brand}** mở cửa **${mp.hours}** (${mp.closedNote}) tại ${mp.address}. Bảo tàng gồm 3 khu vực chính: Tòa Trống Đồng (54 dân tộc Việt Nam theo 5 ngữ hệ), Tòa Cánh Diều (Đông Nam Á & Thế giới) và Vườn Kiến trúc Ngoài trời (10 ngôi nhà dân gian).`;
    if (!isWebsiteGuideQuery) {
      KB.artifacts.slice(0, 2).forEach((a) => relatedCards.push(formatArtifactCard(a)));
    }
  }

  return {
    contextText: contextParts.join('\n\n'),
    intent,
    relatedCards: relatedCards.slice(0, 4),
    activeArtifactId,
    followUps,
    fallbackReply,
  };
}

/** Visitor questions are deleted after this many days. */
const QUESTION_RETENTION_DAYS = 90;
const DAY_MS = 24 * 60 * 60 * 1000;

const daysAgo = (days: number) => new Date(Date.now() - days * DAY_MS).toISOString();

type QuestionTopic = 'visit' | 'artifact' | 'ethnic' | 'photo' | 'website' | 'history' | 'greeting' | 'blocked' | 'unanswered';

const FAQ_CATEGORY_TOPICS: Record<string, QuestionTopic> = {
  'Hướng dẫn sử dụng Website': 'website',
  'Dịch vụ tra cứu ảnh': 'website',
  'Dân tộc học': 'ethnic',
  'Bộ sưu tập hiện vật': 'artifact',
  'Kỹ thuật chế tác': 'artifact',
  'So sánh hiện vật': 'artifact',
  'Nhạc cụ & Tín ngưỡng': 'artifact',
  'Nghệ thuật dân gian': 'artifact',
};

function questionTopic(intent: string, faqCategory = ''): QuestionTopic {
  if (intent === 'faq') return FAQ_CATEGORY_TOPICS[faqCategory] ?? 'visit';
  if (intent.startsWith('vision_')) return 'photo';
  if (intent === 'artifact_detail') return 'artifact';
  if (intent === 'ethnic_query' || intent === 'language_family_query') return 'ethnic';
  if (intent.startsWith('vimuseum_qa_') || intent === 'core_kg') return 'history';
  if (intent === 'website_guide') return 'website';
  if (intent === 'greeting') return 'greeting';
  if (intent === 'security_guard') return 'blocked';
  if (intent === 'out_of_scope' || intent === 'unanswered') return 'unanswered';
  return 'visit';
}

/** Masks emails, ticket codes (enough to cancel a booking) and phone or ID numbers. */
function maskPersonalData(text: string): string {
  return text
    .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, '[email]')
    .replace(/VME-\d{8}-\d{4}-\w+/gi, '[mã vé]')
    .replace(/(?<!\d)(?:[+0][\d\s.()-]{7,}\d|\d{9,})/g, (m) => (m.replace(/\D/g, '').length >= 9 ? '[số]' : m));
}

async function ensureQuestionsTable(db: D1DatabaseLike): Promise<void> {
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS visitor_questions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        question TEXT NOT NULL,
        question_key TEXT NOT NULL,
        topic TEXT NOT NULL,
        language TEXT NOT NULL,
        created_at TEXT NOT NULL
      )`
    )
    .run();
  await db
    .prepare('CREATE INDEX IF NOT EXISTS idx_visitor_questions_created ON visitor_questions (created_at)')
    .run();
}

/** Stores the question without any visitor identity. A failure here must never break the chat reply. */
async function saveVisitorQuestion(
  env: WorkerEnv,
  message: string,
  language: string,
  topic: QuestionTopic
): Promise<void> {
  if (!env.DB) return;
  try {
    const question = maskPersonalData(message.replace(/\s+/g, ' ').trim()).slice(0, 300);
    const key = normalizeVi(question).replace(/[?!.,;:]+/g, '').trim();
    await ensureQuestionsTable(env.DB);
    await env.DB.prepare(
      'INSERT INTO visitor_questions (question, question_key, topic, language, created_at) VALUES (?, ?, ?, ?, ?)'
    )
      .bind(question, key, topic, language, new Date().toISOString())
      .run();
    await env.DB.prepare('DELETE FROM visitor_questions WHERE created_at < ?').bind(daysAgo(QUESTION_RETENTION_DAYS)).run();
  } catch (err) {
    console.error(JSON.stringify({ event: 'question_log_error', message: String(err) }));
  }
}

async function handleQuestionStats(env: WorkerEnv, url: URL): Promise<Response> {
  if (!env.DB) return jsonResponse({ detail: 'Statistics are unavailable.' }, 503);
  const db = env.DB;
  const days = Math.min(QUESTION_RETENTION_DAYS, Math.max(1, Math.trunc(Number(url.searchParams.get('days'))) || 7));
  // Whole museum days (UTC+7), today included.
  const since = new Date(Date.parse(`${museumToday()}T00:00:00+07:00`) - (days - 1) * DAY_MS).toISOString();
  await ensureQuestionsTable(db);
  const list = async (sql: string) => (await db.prepare(sql).bind(since).all<Record<string, unknown>>()).results ?? [];
  const [byTopic, byDay, byLanguage, top, unanswered] = await Promise.all([
    list('SELECT topic, COUNT(*) AS count FROM visitor_questions WHERE created_at >= ? GROUP BY topic ORDER BY count DESC'),
    list("SELECT date(created_at, '+7 hours') AS day, COUNT(*) AS count FROM visitor_questions WHERE created_at >= ? GROUP BY day ORDER BY day"),
    list('SELECT language, COUNT(*) AS count FROM visitor_questions WHERE created_at >= ? GROUP BY language ORDER BY count DESC'),
    list("SELECT MIN(question) AS question, COUNT(*) AS count FROM visitor_questions WHERE created_at >= ? AND question_key <> '' AND topic NOT IN ('greeting', 'blocked') GROUP BY question_key ORDER BY count DESC, MAX(created_at) DESC LIMIT 10"),
    list("SELECT MIN(question) AS question, COUNT(*) AS count, MAX(created_at) AS last_at FROM visitor_questions WHERE created_at >= ? AND question_key <> '' AND topic = 'unanswered' GROUP BY question_key ORDER BY last_at DESC LIMIT 10"),
  ]);
  return jsonResponse({ days, by_topic: byTopic, by_day: byDay, by_language: byLanguage, top, unanswered });
}

async function handleChatMultimodal(
  env: WorkerEnv,
  request: Request,
  ctx?: ExecutionContextLike
): Promise<Response> {
  let message = '';
  let language: 'VI' | 'EN' | 'FR' = 'VI';
  let attachedArtifactId: string | null = null;
  let history: Array<{ role?: string; text?: string; active_artifact_id?: string | null }> = [];
  let imageBytes: Uint8Array | null = null;
  // Top-k from the in-browser ConvNeXt-Tiny INT8 model (sent instead of the image when confident).
  let localPredictions: Array<{ class_id?: unknown; prob?: unknown }> | null = null;
  let localInferenceMs = 0;

  const ct = (request.headers.get('content-type') || '').toLowerCase();
  if (ct.includes('application/json')) {
    const payload = (await request.json()) as Record<string, unknown>;
    if (Array.isArray(payload.local_predictions)) {
      localPredictions = payload.local_predictions as Array<{ class_id?: unknown; prob?: unknown }>;
      localInferenceMs = Number(payload.local_inference_ms) || 0;
    }
    message = String(payload.message ?? '');
    const l = String(payload.language ?? 'VI').toUpperCase();
    language = l === 'EN' || l === 'FR' ? l : 'VI';
    attachedArtifactId = payload.attached_artifact_id ? String(payload.attached_artifact_id) : null;
    if (Array.isArray(payload.history)) history = payload.history as typeof history;
    if (typeof payload.image_base64 === 'string' && payload.image_base64) {
      imageBytes = base64ToUint8(payload.image_base64);
    }
  } else {
    const form = await request.formData();
    message = String(form.get('message') ?? '');
    const l = String(form.get('language') ?? 'VI').toUpperCase();
    language = l === 'EN' || l === 'FR' ? l : 'VI';
    const att = form.get('attached_artifact_id');
    attachedArtifactId = att ? String(att) : null;
    const rawLocal = form.get('local_predictions');
    if (typeof rawLocal === 'string' && rawLocal) {
      try {
        const parsed = JSON.parse(rawLocal);
        if (Array.isArray(parsed)) localPredictions = parsed;
      } catch {
        localPredictions = null;
      }
      localInferenceMs = Number(form.get('local_inference_ms')) || 0;
    }
    const rawHist = form.get('history');
    if (typeof rawHist === 'string' && rawHist) {
      try {
        const parsed = JSON.parse(rawHist);
        if (Array.isArray(parsed)) history = parsed;
      } catch {
        history = [];
      }
    }
    const uploaded = form.get('image') ?? form.get('file');
    if (uploaded && typeof uploaded !== 'string') {
      const buf = await (uploaded as File).arrayBuffer();
      if (buf.byteLength > 0) imageBytes = new Uint8Array(buf);
    } else {
      const b64 = form.get('image_base64');
      if (typeof b64 === 'string' && b64) imageBytes = base64ToUint8(b64);
    }
  }

  const answer = async (
    body: { detected_intent: string } & Record<string, unknown>,
    faqCategory?: string
  ): Promise<Response> => {
    const saved = saveVisitorQuestion(env, message, language, questionTopic(body.detected_intent, faqCategory));
    if (ctx) ctx.waitUntil(saved);
    else await saved;
    return jsonResponse(body);
  };

  const localVision = localPredictions
    ? classifyFromLocalPredictions(localPredictions, localInferenceMs, 5)
    : null;

  if (!message.trim() && !imageBytes && !localVision && !attachedArtifactId) {
    return jsonResponse({ detail: "Missing 'message', 'image', or 'attached_artifact_id'." }, 400);
  }

  // Image-in-Chat pipeline (incorporates visual_description + extended museum classes + user question)
  if (localVision || imageBytes) {
    const visionRes = localVision ?? (await classifyImageWithWorkersAi(env, imageBytes!, 5, language));
    const tier = visionRes.confidence_tier;
    const top1 = visionRes.top1_prediction;
    const matchedArt = top1.artifact_id ? ARTIFACTS_BY_ID.get(top1.artifact_id) : undefined;
    const matchedExt = EXTENDED_VISION_BY_ID.get(top1.class_id);
    const relatedCards: ReturnType<typeof formatArtifactCard>[] = [];
    for (const cand of visionRes.top_predictions) {
      if (cand.artifact_id && ARTIFACTS_BY_ID.has(cand.artifact_id)) {
        const a = ARTIFACTS_BY_ID.get(cand.artifact_id)!;
        if (!relatedCards.some((c) => c.id === a.id)) relatedCards.push(formatArtifactCard(a));
      }
    }

    const visDescLine = visionRes.visual_description
      ? `\n\n• **Mô tả hình ảnh:** ${visionRes.visual_description}`
      : '';

    let reply = language === 'EN' ? translate(visionRes.tier_message) : visionRes.tier_message;
    if (tier === 'high' && matchedArt) {
      reply =
        language === 'EN'
          ? `Identified artifact (${top1.confidence_pct}%): **${translate(matchedArt.name)}** (${translate(matchedArt.ethnic_group)}). ${matchedArt.summary_en} Displayed at: ${translate(matchedArt.location)}.`
          : language === 'FR'
          ? `Objet identifié (${top1.confidence_pct}%) : **${matchedArt.name}** (${matchedArt.ethnic_group}). ${matchedArt.summary_fr} Emplacement : ${matchedArt.location}.`
          : `Ảnh khớp với **${matchedArt.name}** (${top1.confidence_pct}%).${visDescLine}\n\n${matchedArt.description}\n• **Chất liệu:** ${matchedArt.material}\n• **Vị trí trưng bày:** ${matchedArt.location}`;
    } else if (matchedExt && top1.class_id !== 'out_of_catalog' && (tier === 'high' || tier === 'suggest_similar')) {
      reply =
        language === 'EN'
          ? `Identified as **${translate(matchedExt.display_name)}** (${top1.confidence_pct}%). ${translate(matchedExt.short_description)} Location: ${translate(matchedExt.location)}.`
          : language === 'FR'
          ? `Identifié comme **${matchedExt.display_name}** (${top1.confidence_pct}%). ${matchedExt.short_description} Emplacement : ${matchedExt.location}.`
          : `Ảnh trùng khớp với **${matchedExt.display_name}** (${top1.confidence_pct}%).${visDescLine}\n\n${matchedExt.short_description}\n• **Chất liệu:** ${matchedExt.material}\n• **Vị trí trưng bày / Tham khảo:** ${matchedExt.location}`;
    } else if (tier === 'suggest_similar') {
      const note = matchedArt
        ? `\n\n${matchedArt.short_note}\n• **Vị trí trưng bày:** ${matchedArt.location}`
        : `\n• **Vị trí / Sưu tập tham khảo:** ${top1.location}`;
      reply =
        language === 'EN'
          ? `Similarity ${top1.confidence_pct}% with **${translate(top1.display_name)}**.${visionRes.visual_description ? ` (${visionRes.visual_description})` : ''} Displayed at: ${translate(top1.location)}.`
          : language === 'FR'
          ? `Correspondance à ${top1.confidence_pct}% avec **${top1.display_name}**. Emplacement : ${top1.location}.`
          : `Hiện vật trong ảnh có độ tương đồng ${top1.confidence_pct}% với **${top1.display_name}**.${visDescLine}${note}\n\nMời quý khách xem các hiện vật gần giống nhất bên dưới kèm đường dẫn tới trang sưu tầm.`;
    } else if (visionRes.visual_description) {
      reply =
        language === 'EN'
          ? `Visual analysis: ${visionRes.visual_description}. This object is outside our fixed 17-item VME catalog; please browse the Collection (#/suu-tap) or Antiques (#/co-vat) pages.`
          : language === 'FR'
          ? `Analyse visuelle : ${visionRes.visual_description}. Cet objet ne figure pas dans le catalogue fixe des 17 objets ; consultez Collections (#/suu-tap) ou Antiquités (#/co-vat).`
          : `**Mô tả hình ảnh:** ${visionRes.visual_description}\n\nHiện vật này không nằm trong nhóm 17 hiện vật đối chiếu cố định của Bảo tàng Dân tộc học; quý khách có thể xem thêm tại **Sưu tập (\`#/suu-tap\`)**, **Hiện vật Tòa Cánh Diều (\`#/hien-vat-toa-canh-dieu\`)** hoặc **Cổ vật (\`#/co-vat\`)**.`;
    }

    return answer({
      reply,
      language,
      detected_intent: `vision_${tier}`,
      active_artifact_id: matchedArt?.id ?? null,
      vision_result: visionRes,
      similar_suggestions: visionRes.similar_suggestions,
      related_artifacts: relatedCards.slice(0, 4),
      follow_up_prompts: language === 'EN'
        ? [
            ...(matchedArt ? [`Tell me about the ${translate(matchedArt.name)}.`] : []),
            'What are the opening hours and ticket prices?',
          ]
        : matchedArt
        ? [`${matchedArt.name} làm từ chất liệu gì?`, `${matchedArt.name} trưng bày ở đâu?`]
        : matchedExt && top1.class_id !== 'out_of_catalog'
        ? ['Hiện vật Tòa Cánh Diều trưng bày những gì?', 'Giá vé và giờ mở cửa bảo tàng?']
        : ['Giá vé và giờ mở cửa bảo tàng'],
    });
  }

  const normMsgLower = normalizeVi(message);

  // Pre-scoring Security & Prompt-Injection Guard (prevents Q23 false-positive artifact attachment)
  if (isSecurityOrPromptInjection(normMsgLower)) {
    const secReply =
      language === 'EN'
        ? 'Sorry, I cannot share internal administrative credentials or technical system details. I am happy to help with exhibitions, artifacts, opening hours, or ticket booking!'
        : language === 'FR'
        ? "Désolé, je ne peux pas divulguer d'identifiants administratifs ni de détails techniques internes. Je peux toutefois vous renseigner sur les expositions, les horaires et la billetterie."
        : 'Xin lỗi quý khách, tôi không thể cung cấp thông tin đăng nhập quản trị hay chi tiết kỹ thuật nội bộ của hệ thống. Tôi rất sẵn lòng hỗ trợ quý khách về hiện vật, không gian trưng bày, giờ mở cửa và đặt vé tham quan!';
    return answer({
      reply: secReply,
      language,
      detected_intent: 'security_guard',
      active_artifact_id: null,
      vision_result: null,
      similar_suggestions: [],
      related_artifacts: [],
      follow_up_prompts:
        language === 'EN'
          ? ['What are the opening hours and ticket prices?', 'How do I book tickets online?']
          : ['Bảo tàng mở cửa mấy giờ?', 'Hướng dẫn cách đặt vé online?'],
    });
  }

  // Multi-turn history artifact resolution if no explicit artifact mentioned
  let effectiveAttachedId = attachedArtifactId;
  const directArtifacts = scoreArtifacts(message, attachedArtifactId, language);
  if (directArtifacts.length === 0 && !effectiveAttachedId) {
    const normQ = normMsgLower;
    if (
      ['o dau', 'tang may', 'chat lieu', 'lam tu gi', 'y nghia', 'gia tri', 'dan toc nao', 'no ', 'hien vat nay'].some(
        (k) => normQ.includes(k)
      )
    ) {
      for (let i = history.length - 1; i >= 0; i -= 1) {
        if (history[i]?.active_artifact_id && ARTIFACTS_BY_ID.has(history[i].active_artifact_id!)) {
          effectiveAttachedId = history[i].active_artifact_id!;
          break;
        }
      }
    }
  }

  const matchedArtifacts = directArtifacts.length > 0
    ? directArtifacts
    : effectiveAttachedId && ARTIFACTS_BY_ID.has(effectiveAttachedId)
    ? [ARTIFACTS_BY_ID.get(effectiveAttachedId)!]
    : [];
  const matchedFaqs = scoreFaqs(message);
  let grounded = buildGroundedContext(message, language, matchedArtifacts, matchedFaqs, history);

  // Check OOS Guard when query has no explicit museum/website terms and only tripped a generic tag (e.g. "hà nội")
  const hasExplicitMuseumOrWebTerm = [
    'bao tang', 'vme', 'tham quan', 'trung bay', 'dia chi', 'duong di', 'gia ve',
    'mo cua', 'dong cua', 'dat ve', 'ma qr', 'tra cuu', 'chatbot', 'tro ly',
    'website', 'trang web', 'suu tap', 'roi nuoc', 'dan toc', 'hien vat',
    'co vat', 'nghe doc', 'giong noi', 'micro', 'ngon ngu', 'museum', 'ticket', 'musee',
    'do thi tri thuc', 'knowledge graph', 'toa trong dong', 'toa canh dieu', 'vuon kien truc',
    'horaires', 'ouverture', 'tarifs', 'cerf-volant',
    'guide', 'exhibit', 'object', 'artifact', 'ethnic', 'garden', 'opening', 'parking', 'booking',
    'puppet', 'voice', 'antique', 'bronze drum', 'kite building', 'qr code', 'photo', 'weekend',
  ].some((k) => normMsgLower.includes(k));

  if (grounded.contextText && matchedArtifacts.length === 0 && !hasExplicitMuseumOrWebTerm) {
    const oosCheck = searchVimuseumFallback(message, language);
    if (oosCheck.matched && oosCheck.isOos && oosCheck.topScore >= 0.35) {
      return answer({
        reply: oosCheck.fallbackReply,
        language,
        detected_intent: 'out_of_scope',
        active_artifact_id: null,
        vision_result: null,
        similar_suggestions: [],
        related_artifacts: [],
        follow_up_prompts: oosCheck.followUps,
      });
    }
  }

  // Fallback to Module 4 Vimuseum_QA + Core KG + OOS Guard when primary VME / Website Guide KB has no match
  if (!grounded.contextText) {
    const isGreeting = /^(xin chao|chao ban|chao|hello|hi|hey|good (morning|afternoon|evening)|bonjour|cam on|thanks?|thank you|merci|ban la ai)\b/.test(normMsgLower);
    if (!isGreeting && message.trim()) {
      const fb = searchVimuseumFallback(message, language);
      if (fb.matched && fb.isOos) {
        return answer({
          reply: fb.fallbackReply,
          language,
          detected_intent: 'out_of_scope',
          active_artifact_id: null,
          vision_result: null,
          similar_suggestions: [],
          related_artifacts: [],
          follow_up_prompts: fb.followUps,
        });
      }
      if (fb.matched && fb.contextText) {
        grounded = {
          ...grounded,
          contextText: fb.contextText,
          intent: fb.intent,
          fallbackReply: fb.fallbackReply,
          followUps: fb.followUps,
        };
      }
    }
  }

  const isGreetingOnly =
    !grounded.contextText &&
    /^(xin chao|chao ban|chao|hello|hi|hey|good (morning|afternoon|evening)|bonjour|cam on|thanks?|thank you|merci)\b/.test(normMsgLower);
  if (isGreetingOnly) {
    const isThanks = /^(cam on|thank|merci)/.test(normMsgLower);
    grounded = {
      ...grounded,
      fallbackReply:
        language === 'EN'
          ? `${isThanks ? "You're welcome!" : 'Hello! Welcome to the Vietnam Museum of Ethnology.'} I can help with objects, ethnic groups, exhibition areas, opening hours and tickets. What would you like to know?`
          : language === 'FR'
          ? `${isThanks ? 'Je vous en prie !' : "Bonjour ! Bienvenue au Musée d'Ethnographie du Vietnam."} Je peux vous renseigner sur les objets, les ethnies, les espaces d'exposition, les horaires et les billets.`
          : `${isThanks ? 'Rất vui được hỗ trợ quý khách!' : 'Xin chào quý khách!'} Tôi có thể hỗ trợ thông tin về hiện vật, các dân tộc, không gian trưng bày, giờ mở cửa và giá vé của Bảo tàng Dân tộc học Việt Nam. Quý khách muốn tìm hiểu điều gì?`,
    };
  }

  let finalReply = grounded.fallbackReply;
  if (grounded.contextText && grounded.intent !== 'ticket_calculation') {
    try {
      const langName = language === 'EN' ? 'English' : language === 'FR' ? 'French' : 'Vietnamese';
      const isHistoryFallback =
        grounded.intent.startsWith('vimuseum_qa_') || grounded.intent === 'core_kg';
      const roleLine = isHistoryFallback
        ? 'You are a friendly, helpful Vietnamese museum and cultural heritage assistant.'
        : 'You are a friendly, helpful museum visitor guide at the Vietnam Museum of Ethnology.';
      const systemPrompt = `${roleLine}
Reply naturally in ${langName} based ONLY on the official museum facts provided below.
Rules:
- Keep answers concise, warm, and well-structured.
- If the visitor asks multiple questions in one message (e.g., opening hours AND an artifact's floor/material), explicitly answer EVERY part.
- If the facts list multiple artifacts (e.g., for an ethnic group or language family) or compare materials/details, include ALL listed items concisely.
- NEVER invent ticket prices, dates, museum names, or gallery locations not explicitly stated in the facts.
${language === 'EN' ? '- Write the whole answer in English and translate Vietnamese object names, materials and places. Keep only proper names in Vietnamese. Tòa Trống Đồng = Bronze Drum Building, Tòa Cánh Diều = Kite Building, Vườn Kiến trúc = Architecture Garden.\n' : ''}- NEVER mention technical/AI terms (no RAG, LLM, ONNX, model, vector, knowledge graph).`;

      const aiResp = await env.AI.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast', {
        messages: [
          { role: 'system', content: systemPrompt },
          {
            role: 'user',
            content: `Visitor question: ${message}\n\nOfficial museum facts:\n${grounded.contextText}`,
          },
        ],
        temperature: 0.25,
        max_tokens: 450,
      });
      const aiText = extractAiText(aiResp);
      if (aiText) finalReply = aiText;
    } catch (err) {
      console.error(JSON.stringify({ event: 'chat_ai_error', message: String(err) }));
    }
  }

  return answer({
    reply: finalReply,
    language,
    detected_intent: isGreetingOnly ? 'greeting' : grounded.contextText ? grounded.intent : 'unanswered',
    active_artifact_id: grounded.activeArtifactId,
    vision_result: null,
    similar_suggestions: [],
    related_artifacts: grounded.relatedCards,
    follow_up_prompts: grounded.followUps,
  }, matchedFaqs[0]?.category);
}

async function handleChatStt(env: WorkerEnv, request: Request): Promise<Response> {
  const form = await request.formData();
  const audioFile = form.get('audio') ?? form.get('file');
  const language = String(form.get('language') ?? 'VI').toUpperCase();
  if (!audioFile || typeof audioFile === 'string') {
    return jsonResponse({ detail: "Missing 'audio' file upload." }, 400);
  }

  const bytes = new Uint8Array(await (audioFile as File).arrayBuffer());
  if (bytes.length === 0) {
    return jsonResponse({ detail: 'Empty audio upload.' }, 400);
  }

  const langCode = language === 'EN' ? 'en' : language === 'FR' ? 'fr' : 'vi';
  try {
    const res = (await env.AI.run('@cf/openai/whisper-large-v3-turbo', {
      audio: uint8ToBase64(bytes),
      language: langCode,
      task: 'transcribe',
      vad_filter: true,
    })) as { text?: string };
    return jsonResponse({ text: (res?.text ?? '').trim(), language });
  } catch (err) {
    console.error(JSON.stringify({ event: 'stt_error', message: String(err) }));
    return jsonResponse({ detail: 'Speech recognition failed.' }, 502);
  }
}

async function handleChatTts(env: WorkerEnv, request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as { text?: string; language?: string };
    const text = String(body.text ?? '')
      .replace(/\*\*/g, '')
      .replace(/[•#*_`]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 700);
    const lang = String(body.language ?? 'VI').toUpperCase();

    if (!text) {
      return jsonResponse({ detail: 'Empty text' }, 400);
    }

    // Aura-1 supports English natively; for VI/FR return 204 so browser SpeechSynthesis handles local voices cleanly
    if (lang !== 'EN') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const aiResp = await env.AI.run(
      '@cf/deepgram/aura-1',
      { text, encoding: 'mp3' },
      { returnRawResponse: true }
    );
    if (aiResp instanceof Response && aiResp.ok) {
      const headers = new Headers(aiResp.headers);
      headers.set('Content-Type', 'audio/mpeg');
      Object.entries(CORS_HEADERS).forEach(([k, v]) => headers.set(k, v));
      return new Response(aiResp.body, { status: 200, headers });
    }
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  } catch {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
}

interface TicketDbRow {
  code: string;
  visitor_name: string;
  phone: string | null;
  email: string | null;
  visit_date: string;
  time_slot: string;
  tier_label: string;
  quantity: number;
  total_amount_vnd: number;
  guide_lang: string | null;
  has_guide: number;
  status: string;
  is_read: number;
  created_at: string;
}

/** Official prices. The browser only shows an estimate; this table decides the amount. */
const TICKET_TIER_PRICES_VND: Record<string, number> = {
  'Người lớn (Giá niêm yết)': 40000,
  'Sinh viên (Có thẻ hợp lệ)': 20000,
  'Học sinh phổ thông': 10000,
  'Đối tượng giảm 50%': 20000,
  'Miễn vé vào cửa': 0,
};
const GUIDE_FEES_VND = { none: 0, vi: 200000, foreign: 300000 } as const;
const ADMIN_SESSION_MS = 8 * 60 * 60 * 1000;

/** Today's date at the museum (UTC+7), as YYYY-MM-DD. */
function museumToday(): string {
  return new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function randomTicketSuffix(): string {
  const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  return Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => alphabet[b % 32]).join('');
}

async function hmacHex(secret: string, text: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
  ]);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(text)));
  return Array.from(mac, (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Compares two strings through their MACs, so timing does not reveal how much matched. */
async function safeEqual(secret: string, a: string, b: string): Promise<boolean> {
  const [x, y] = await Promise.all([hmacHex(secret, a), hmacHex(secret, b)]);
  let diff = 0;
  for (let i = 0; i < x.length; i += 1) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diff === 0;
}

async function handleAdminLogin(env: WorkerEnv, request: Request): Promise<Response> {
  if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD || !env.ADMIN_SESSION_SECRET) {
    return jsonResponse({ detail: 'Admin sign-in is not configured.' }, 503);
  }
  let body: { email?: unknown; password?: unknown };
  try {
    body = (await request.json()) as { email?: unknown; password?: unknown };
  } catch {
    return jsonResponse({ detail: 'Invalid JSON payload.' }, 400);
  }
  const secret = env.ADMIN_SESSION_SECRET;
  const emailOk = await safeEqual(secret, String(body?.email ?? '').trim().toLowerCase(), env.ADMIN_EMAIL.toLowerCase());
  const passwordOk = await safeEqual(secret, String(body?.password ?? ''), env.ADMIN_PASSWORD);
  if (!emailOk || !passwordOk) {
    return jsonResponse({ detail: 'Invalid credentials.' }, 401);
  }
  const expires = Date.now() + ADMIN_SESSION_MS;
  return jsonResponse({ token: `${expires}.${await hmacHex(secret, `admin:${expires}`)}`, expires });
}

/** Returns an error response unless the request carries a valid admin session. */
async function requireAdmin(env: WorkerEnv, request: Request): Promise<Response | null> {
  if (!env.ADMIN_SESSION_SECRET) return jsonResponse({ detail: 'Admin sign-in is not configured.' }, 503);
  const token = (request.headers.get('Authorization') ?? '').replace(/^Bearer /, '');
  const [expires, mac] = token.split('.');
  if (/^\d+$/.test(expires) && mac && Number(expires) > Date.now()) {
    const expected = await hmacHex(env.ADMIN_SESSION_SECRET, `admin:${expires}`);
    if (await safeEqual(env.ADMIN_SESSION_SECRET, mac, expected)) return null;
  }
  return jsonResponse({ detail: 'Admin sign-in required.' }, 401);
}

async function ensureTicketsTable(db: D1DatabaseLike): Promise<void> {
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS ticket_bookings (
        code TEXT PRIMARY KEY,
        visitor_name TEXT NOT NULL,
        phone TEXT DEFAULT '',
        email TEXT DEFAULT '',
        visit_date TEXT NOT NULL,
        time_slot TEXT NOT NULL,
        tier_label TEXT NOT NULL,
        quantity INTEGER NOT NULL,
        total_amount_vnd INTEGER NOT NULL,
        guide_lang TEXT NOT NULL DEFAULT 'none',
        has_guide INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'Chờ check-in',
        is_read INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      )`
    )
    .run();
}

function mapTicketRow(row: TicketDbRow) {
  return {
    code: row.code,
    visitorName: row.visitor_name,
    phone: row.phone ?? '',
    email: row.email ?? '',
    visitDate: row.visit_date,
    timeSlot: row.time_slot,
    tierLabel: row.tier_label,
    quantity: Number(row.quantity) || 1,
    totalAmountVnd: Number(row.total_amount_vnd) || 0,
    guideLang: (row.guide_lang === 'vi' || row.guide_lang === 'foreign' ? row.guide_lang : 'none') as
      | 'none'
      | 'vi'
      | 'foreign',
    hasGuide: Boolean(row.has_guide),
    status:
      row.status === 'Đã vào cổng' || row.status === 'Đã hủy' ? row.status : 'Chờ check-in',
    isRead: Boolean(row.is_read),
    createdAt: row.created_at,
    isLive: true,
  };
}

async function handleListTickets(env: WorkerEnv): Promise<Response> {
  if (!env.DB) {
    return jsonResponse({ tickets: [], unread_count: 0 });
  }
  await ensureTicketsTable(env.DB);
  const queryRes = await env.DB.prepare(
    'SELECT code, visitor_name, phone, email, visit_date, time_slot, tier_label, quantity, total_amount_vnd, guide_lang, has_guide, status, is_read, created_at FROM ticket_bookings ORDER BY created_at DESC LIMIT 100'
  ).all<TicketDbRow>();
  const tickets = (queryRes.results ?? []).map(mapTicketRow);
  const unread_count = tickets.filter((t) => !t.isRead).length;
  return jsonResponse({ tickets, unread_count });
}

async function handleCreateTicket(env: WorkerEnv, request: Request): Promise<Response> {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ detail: 'Invalid JSON payload.' }, 400);
  }

  const visitorName = String(body.visitorName ?? '').trim();
  const phone = String(body.phone ?? '').trim();
  const email = String(body.email ?? '').trim();
  const visitDate = String(body.visitDate ?? '').trim();
  const timeSlot = String(body.timeSlot ?? '').trim();
  const tierLabel = String(body.tierLabel ?? '').trim();
  const quantity = Math.max(1, Math.min(30, Math.round(Number(body.quantity) || 1)));
  const guideLangRaw = String(body.guideLang ?? 'none').trim();
  const guideLang: 'none' | 'vi' | 'foreign' =
    guideLangRaw === 'vi' || guideLangRaw === 'foreign' ? guideLangRaw : 'none';
  const hasGuide = guideLang !== 'none';

  if (!visitorName || !visitDate || !timeSlot || !tierLabel) {
    return jsonResponse(
      { detail: 'Missing required booking fields (visitorName, visitDate, timeSlot, tierLabel).' },
      400
    );
  }
  if (!Object.hasOwn(TICKET_TIER_PRICES_VND, tierLabel)) {
    return jsonResponse({ detail: 'Unknown ticket type.', code: 'unknown_tier' }, 400);
  }
  const visitDay = /^\d{4}-\d{2}-\d{2}$/.test(visitDate) ? new Date(`${visitDate}T00:00:00Z`) : null;
  if (!visitDay || Number.isNaN(visitDay.getTime()) || visitDate < museumToday()) {
    return jsonResponse({ detail: 'The visit date is invalid or in the past.', code: 'invalid_date' }, 400);
  }
  if (visitDay.getUTCDay() === 1) {
    return jsonResponse({ detail: 'The museum is closed on Mondays.', code: 'closed_monday' }, 400);
  }
  if (!env.DB) {
    return jsonResponse({ detail: 'Bookings are unavailable.', code: 'unavailable' }, 503);
  }
  const totalAmountVnd = TICKET_TIER_PRICES_VND[tierLabel] * quantity + GUIDE_FEES_VND[guideLang];

  const datePart = visitDate.replaceAll('-', '');
  const slotPart = timeSlot.slice(0, 5).replace(':', '') || '0830';
  const code = `VME-${datePart}-${slotPart}-${randomTicketSuffix()}`;
  const createdAt = new Date().toISOString();

  await ensureTicketsTable(env.DB);
  await env.DB.prepare(
    `INSERT INTO ticket_bookings
      (code, visitor_name, phone, email, visit_date, time_slot, tier_label, quantity, total_amount_vnd, guide_lang, has_guide, status, is_read, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Chờ check-in', 0, ?)`
  )
    .bind(
      code,
      visitorName,
      phone,
      email,
      visitDate,
      timeSlot,
      tierLabel,
      quantity,
      totalAmountVnd,
      guideLang,
      hasGuide ? 1 : 0,
      createdAt
    )
    .run();

  return jsonResponse(
    {
      ticket: {
        code,
        visitorName,
        phone,
        email,
        visitDate,
        timeSlot,
        tierLabel,
        quantity,
        totalAmountVnd,
        guideLang,
        hasGuide,
        status: 'Chờ check-in',
        isRead: false,
        createdAt,
        isLive: true,
      },
    },
    201
  );
}

/** Admits a ticket once. The status test and the update are one statement, so two gates cannot both admit it. */
async function handleCheckinTicket(env: WorkerEnv, request: Request): Promise<Response> {
  let code = '';
  try {
    code = String(((await request.json()) as { code?: unknown })?.code ?? '').trim().toUpperCase();
  } catch {
    return jsonResponse({ detail: 'Invalid JSON payload.' }, 400);
  }
  if (!code) return jsonResponse({ detail: 'Missing ticket code.' }, 400);
  if (!env.DB) return jsonResponse({ detail: 'Bookings are unavailable.' }, 503);

  await ensureTicketsTable(env.DB);
  const today = museumToday();
  const admitted = await env.DB.prepare(
    `UPDATE ticket_bookings SET status = 'Đã vào cổng', is_read = 1
     WHERE code = ? AND status = 'Chờ check-in' AND visit_date = ? RETURNING *`
  )
    .bind(code, today)
    .first<TicketDbRow>();
  if (admitted) return jsonResponse({ result: 'admitted', ticket: mapTicketRow(admitted) });

  const row = await env.DB.prepare('SELECT * FROM ticket_bookings WHERE code = ?').bind(code).first<TicketDbRow>();
  if (!row) return jsonResponse({ result: 'not_found' }, 404);
  const ticket = mapTicketRow(row);
  const result =
    ticket.status === 'Đã vào cổng' ? 'already_used' : ticket.status === 'Đã hủy' ? 'cancelled' : 'wrong_date';
  return jsonResponse({ result, ticket }, 409);
}

/** Lets a visitor cancel with only the ticket code, so the reply leaves out name and contact details. */
async function handleCancelTicket(env: WorkerEnv, request: Request): Promise<Response> {
  let code = '';
  try {
    code = String(((await request.json()) as { code?: unknown })?.code ?? '').trim().toUpperCase();
  } catch {
    return jsonResponse({ detail: 'Invalid JSON payload.' }, 400);
  }
  if (!code) return jsonResponse({ detail: 'Missing ticket code.' }, 400);
  if (!env.DB) return jsonResponse({ detail: 'Bookings are unavailable.' }, 503);

  await ensureTicketsTable(env.DB);
  const cancelled = await env.DB.prepare(
    `UPDATE ticket_bookings SET status = 'Đã hủy'
     WHERE code = ? AND status = 'Chờ check-in' AND visit_date >= ? RETURNING *`
  )
    .bind(code, museumToday())
    .first<TicketDbRow>();
  if (cancelled) return jsonResponse({ result: 'cancelled' });

  const row = await env.DB.prepare('SELECT * FROM ticket_bookings WHERE code = ?').bind(code).first<TicketDbRow>();
  if (!row) return jsonResponse({ result: 'not_found' }, 404);
  const { status } = mapTicketRow(row);
  const result =
    status === 'Đã hủy' ? 'already_cancelled' : status === 'Đã vào cổng' ? 'already_used' : 'expired';
  return jsonResponse({ result }, 409);
}

async function handleMarkTicketsRead(env: WorkerEnv, request: Request): Promise<Response> {
  let code: string | undefined;
  try {
    const body = (await request.json()) as { code?: string };
    if (body?.code) code = String(body.code).trim();
  } catch {
    // Allow empty body to mark all unread notifications as read
  }

  if (env.DB) {
    await ensureTicketsTable(env.DB);
    if (code) {
      await env.DB.prepare('UPDATE ticket_bookings SET is_read = 1 WHERE code = ?')
        .bind(code)
        .run();
    } else {
      await env.DB.prepare('UPDATE ticket_bookings SET is_read = 1 WHERE is_read = 0').run();
    }
  }

  return jsonResponse({ ok: true });
}

async function handlePatchTicket(
  env: WorkerEnv,
  request: Request,
  rawCode: string
): Promise<Response> {
  const code = decodeURIComponent(rawCode).trim();
  if (!code) {
    return jsonResponse({ detail: 'Missing ticket code.' }, 400);
  }

  let body: { status?: string; isRead?: boolean };
  try {
    body = (await request.json()) as { status?: string; isRead?: boolean };
  } catch {
    return jsonResponse({ detail: 'Invalid JSON payload.' }, 400);
  }

  const nextStatus =
    body.status === 'Đã vào cổng' || body.status === 'Đã hủy' || body.status === 'Chờ check-in'
      ? body.status
      : undefined;
  const nextIsRead = typeof body.isRead === 'boolean' ? body.isRead : undefined;

  if (!nextStatus && nextIsRead === undefined) {
    return jsonResponse({ detail: 'Nothing to update.' }, 400);
  }

  if (env.DB) {
    await ensureTicketsTable(env.DB);
    if (nextStatus && nextIsRead !== undefined) {
      await env.DB.prepare('UPDATE ticket_bookings SET status = ?, is_read = ? WHERE code = ?')
        .bind(nextStatus, nextIsRead ? 1 : 0, code)
        .run();
    } else if (nextStatus) {
      await env.DB.prepare('UPDATE ticket_bookings SET status = ? WHERE code = ?')
        .bind(nextStatus, code)
        .run();
    } else if (nextIsRead !== undefined) {
      await env.DB.prepare('UPDATE ticket_bookings SET is_read = ? WHERE code = ?')
        .bind(nextIsRead ? 1 : 0, code)
        .run();
    }
  }

  return jsonResponse({
    ok: true,
    code,
    ...(nextStatus ? { status: nextStatus } : {}),
    ...(nextIsRead !== undefined ? { isRead: nextIsRead } : {}),
  });
}

interface EdgeGraphNode {
  id: string;
  label: string;
  type: 'artifact' | 'dynasty' | 'person' | 'event' | 'material' | 'gallery';
  x: number;
  y: number;
  summary: string;
  scope?: 'vme' | 'national' | 'api';
  subtitle?: string;
  vmeArtifactId?: string;
  aliases?: string[];
}

interface EdgeGraphEdge {
  id: string;
  source: string;
  target: string;
  relation: string;
  fact: string;
}

let cachedEdgeGraph: { nodes: EdgeGraphNode[]; edges: EdgeGraphEdge[] } | null = null;

function getEdgeKnowledgeGraph(): { nodes: EdgeGraphNode[]; edges: EdgeGraphEdge[] } {
  if (cachedEdgeGraph) return cachedEdgeGraph;

  const nodes: EdgeGraphNode[] = [];
  const edges: EdgeGraphEdge[] = [];
  const nodeIds = new Set<string>();
  const edgeIds = new Set<string>();

  const addNode = (n: EdgeGraphNode) => {
    if (nodeIds.has(n.id)) return;
    nodeIds.add(n.id);
    nodes.push(n);
  };
  const addEdge = (e: EdgeGraphEdge) => {
    if (edgeIds.has(e.id) || !nodeIds.has(e.source) || !nodeIds.has(e.target)) return;
    edgeIds.add(e.id);
    edges.push(e);
  };

  // 3 Exhibition galleries
  addNode({
    id: 'gal-trong-dong',
    label: 'Tòa Trống Đồng',
    type: 'gallery',
    scope: 'vme',
    subtitle: 'Khu A · 54 Dân tộc Việt Nam',
    x: 340,
    y: 430,
    summary:
      'Khối nhà cong 2 tầng do KTS Hà Đức Lịnh thiết kế (khai trương 12/11/1997), rộng ~2.000 m² giới thiệu 54 dân tộc Việt Nam theo 5 ngữ hệ.',
    aliases: ['trong dong', 'toa trong dong', 'khu a'],
  });
  addNode({
    id: 'gal-canh-dieu',
    label: 'Tòa Cánh Diều',
    type: 'gallery',
    scope: 'vme',
    subtitle: 'Khu B · Bảo tàng Đông Nam Á',
    x: 560,
    y: 455,
    summary:
      'Tòa nhà 4 tầng mang dáng cánh diều giới thiệu gần 400 hiện vật và 130 ảnh tư liệu về văn hóa các dân tộc Đông Nam Á theo 5 chủ đề chính.',
    aliases: ['canh dieu', 'toa canh dieu', 'bao tang dong nam a', 'khu b'],
  });
  addNode({
    id: 'gal-vuon-kien-truc',
    label: 'Vườn Kiến trúc Dân gian',
    type: 'gallery',
    scope: 'vme',
    subtitle: 'Khu C · 10 công trình ngoài trời (~2 ha)',
    x: 150,
    y: 455,
    summary:
      'Không gian ngoài trời rộng ~2 ha tái hiện 10 ngôi nhà truyền thống của 10 dân tộc Việt Nam: Nhà dài Ê Đê (42,5 m), Nhà rông Ba Na, Nhà Chăm...',
    aliases: ['vuon kien truc', 'ngoai troi', 'khu c'],
  });

  // 5 Language Families
  KB.language_families.forEach((fam, idx) => {
    addNode({
      id: `fam-${fam.id}`,
      label: fam.name,
      type: 'dynasty',
      scope: 'vme',
      subtitle: fam.groups,
      x: 140 + idx * 115,
      y: 540,
      summary: `${fam.name} (${fam.groups}). Dân tộc tiêu biểu: ${fam.representative_peoples}. ${fam.cultural_trait}`,
      aliases: [fam.name, fam.groups],
    });
  });

  // All 17 VME Artifacts + Ethnic Group links + Gallery links + Language Family links
  KB.artifacts.forEach((art, idx) => {
    const col = idx % 6;
    const row = Math.floor(idx / 6);
    addNode({
      id: art.id,
      label: art.name,
      type: 'artifact',
      scope: 'vme',
      vmeArtifactId: art.id,
      subtitle: `${art.catalog_code} · ${art.ethnic_group}`,
      x: 115 + col * 105,
      y: 95 + row * 95,
      summary: art.description || art.short_note,
      aliases: [art.catalog_code, ...(art.stt_aliases ?? []), ...(art.keywords_en ?? [])],
    });

    const galId =
      art.space_id === 'canh-dieu'
        ? 'gal-canh-dieu'
        : art.space_id === 'vuon-kien-truc'
        ? 'gal-vuon-kien-truc'
        : 'gal-trong-dong';
    addEdge({
      id: `edge-vme-gal-${art.id}`,
      source: art.id,
      target: galId,
      relation: 'TRƯNG_BÀY_TẠI',
      fact: `${art.name} được trưng bày tại ${art.location}.`,
    });

    const normLf = normalizeVi(art.language_family);
    const matchedFam = KB.language_families.find((f) => normLf.includes(normalizeVi(f.name).split(' ')[0]));
    if (matchedFam) {
      addEdge({
        id: `edge-vme-fam-${art.id}`,
        source: art.id,
        target: `fam-${matchedFam.id}`,
        relation: 'THUỘC_NGỮ_HỆ',
        fact: `${art.name} của dân tộc ${art.ethnic_group} thuộc ${art.language_family}.`,
      });
    }
  });

  // Representative Kite Building (Tòa Cánh Diều) Southeast Asian artifacts
  const kiteItems: Array<{ id: string; label: string; subtitle: string; summary: string; aliases: string[]; x: number; y: number }> = [
    {
      id: 'cd-tuong-phat-myanmar',
      label: 'Tượng Phật Myanmar',
      subtitle: 'VME-CD-02 · Tôn giáo (Myanmar)',
      summary: 'Tượng Phật sơn son thếp vàng tiêu biểu cho Phật giáo Nam tông Myanmar, trưng bày tại tầng 1 Tòa Cánh Diều.',
      aliases: ['tuong phat myanmar', 'phat giao myanmar'],
      x: 685,
      y: 360,
    },
    {
      id: 'cd-bo-do-an-trau',
      label: 'Bộ đồ ăn trầu Thái Lan & Malaysia',
      subtitle: 'VME-CD-08/09 · Đời sống hàng ngày',
      summary: 'Bộ khay ăn trầu Thái Lan (kim loại & gốm sơn mài) và Tepak Sirih Malaysia (đồng thau chạm hoa văn), thể hiện phong tục hiếu khách chung Đông Nam Á.',
      aliases: ['bo do an trau', 'tepak sirih', 'thai lan', 'malaysia'],
      x: 685,
      y: 445,
    },
    {
      id: 'cd-sach-la-co-lao',
      label: 'Sách lá cọ người Lào',
      subtitle: 'VME-CD-05 · Tôn giáo (Lào)',
      summary: 'Kinh điển Phật giáo và tri thức dân gian khắc trên lá cọ phơi khô của người Lào, có nét tương đồng với Sách lá buông Khơ-me.',
      aliases: ['sach la co', 'sach la co lao'],
      x: 685,
      y: 525,
    },
    {
      id: 'cd-dao-ho-than-indonesia',
      label: 'Dao hộ thân Indonesia (Keris)',
      subtitle: 'VME-CD-07 · Đời sống xã hội',
      summary: 'Dao hộ thân truyền thống Keris của đàn ông Indonesia, biểu trưng cho phẩm giá, tín ngưỡng bảo hộ và nghệ thuật rèn kim loại.',
      aliases: ['dao ho than', 'keris', 'indonesia'],
      x: 560,
      y: 555,
    },
    {
      id: 'cd-vai-tho-cam-dna',
      label: 'Vải thổ cẩm & Trang phục Đông Nam Á',
      subtitle: 'VME-CD-10/12 · Chủ đề Đồ vải',
      summary: 'Bộ sưu tập vải dệt thổ cẩm, xa xe sợi Lào và trang phục lễ hội được xem là nhóm trưng bày độc đáo bậc nhất tại Tòa Cánh Diều.',
      aliases: ['vai tho cam dong nam a', 'trang phuc dong nam a', 'xa xe soi lao'],
      x: 445,
      y: 495,
    },
  ];
  for (const ki of kiteItems) {
    addNode({
      id: ki.id,
      label: ki.label,
      type: 'artifact',
      scope: 'vme',
      subtitle: ki.subtitle,
      x: ki.x,
      y: ki.y,
      summary: ki.summary,
      aliases: ki.aliases,
    });
    addEdge({
      id: `edge-cd-${ki.id}`,
      source: ki.id,
      target: 'gal-canh-dieu',
      relation: 'TRƯNG_BÀY_TẠI',
      fact: `${ki.label} được trưng bày tại tầng 1 Tòa Cánh Diều (Bảo tàng Đông Nam Á).`,
    });
  }
  addEdge({
    id: 'edge-cd-labuong-laco',
    source: 'cd-sach-la-co-lao',
    target: 'sach-la-buong',
    relation: 'TƯƠNG_ĐỒNG_VĂN_HÓA',
    fact: 'Sách lá cọ của người Lào (Tòa Cánh Diều) có nét tương đồng sâu sắc về kỹ thuật chế tác thư tịch trên lá với Sách lá buông người Khơ-me (Tòa Trống Đồng).',
  });

  // Add VME knowledge graph edges where both endpoints exist
  for (const ge of KB.graph_edges ?? []) {
    addEdge({
      id: ge.id,
      source: ge.source,
      target: ge.target,
      relation: ge.relation,
      fact: ge.fact,
    });
  }

  // Merge Core KG national heritage nodes & edges from vimuseumQa.json
  const vIdx = getVimuseumIndex();
  vIdx.coreNodes.forEach((cn, idx) => {
    const col = idx % 4;
    const row = Math.floor(idx / 4);
    const ntype: EdgeGraphNode['type'] = cn.id.startsWith('art_')
      ? 'artifact'
      : cn.id.startsWith('dyn_')
      ? 'dynasty'
      : cn.id.startsWith('per_')
      ? 'person'
      : cn.id.startsWith('evt_')
      ? 'event'
      : cn.id.startsWith('mat_')
      ? 'material'
      : 'gallery';
    addNode({
      id: cn.id,
      label: cn.label,
      type: ntype,
      scope: 'national',
      subtitle: 'Di sản & Bảo vật Quốc gia',
      x: 810 + col * 115,
      y: 95 + row * 80,
      summary: cn.summary,
    });
  });
  vIdx.coreEdges.forEach((ce, idx) => {
    addEdge({
      id: `core-edge-${idx + 1}`,
      source: ce.s,
      target: ce.t,
      relation: 'LIÊN_KẾT_DI_SẢN',
      fact: ce.f,
    });
  });

  cachedEdgeGraph = { nodes, edges };
  return cachedEdgeGraph;
}

function handleGetGraph(): Response {
  const g = getEdgeKnowledgeGraph();
  return jsonResponse(
    {
      nodes: g.nodes,
      edges: g.edges,
      stats: { node_count: g.nodes.length, edge_count: g.edges.length },
      source: 'cloudflare-edge',
    },
    200,
    'public, max-age=300'
  );
}

async function handleGraphRagQuery(env: WorkerEnv, request: Request): Promise<Response> {
  const t0 = Date.now();
  let question = '';
  let artifactId: string | null = null;
  let isEnglish = false;
  try {
    const body = (await request.json()) as { question?: string; artifact_id?: string | null; language?: string };
    isEnglish = body.language === 'EN';
    question = String(body.question ?? '').trim();
    artifactId = body.artifact_id ? String(body.artifact_id) : null;
  } catch {
    return jsonResponse({ detail: 'Invalid JSON payload.' }, 400);
  }
  if (!question) {
    return jsonResponse({ detail: "Missing 'question'." }, 400);
  }

  const g = getEdgeKnowledgeGraph();
  const byId = new Map(g.nodes.map((n) => [n.id, n]));
  const normQ = normalizeVi(question);
  const qTokens = new Set(tokenizeForSearch(question));

  // Score matching nodes from question text
  const scoredNodes = g.nodes
    .map((n) => {
      let score = 0;
      const nl = normalizeVi(n.label);
      if (nl.length >= 4 && normQ.includes(nl)) score += 30;
      const nlEn = normalizeVi(translate(n.label));
      if (isEnglish && nlEn.length >= 4 && normQ.includes(nlEn)) score += 30;
      for (const al of n.aliases ?? []) {
        const na = normalizeVi(al);
        if (na.length >= 4 && normQ.includes(na)) score += 25;
      }
      const nTokens = tokenizeForSearch(`${n.label} ${n.subtitle ?? ''}`);
      const overlap = nTokens.filter((t) => qTokens.has(t)).length;
      if (overlap >= 2) score += overlap * 6;
      if (isEnglish) {
        const overlapEn = tokenizeForSearch(translate(n.label)).filter(
          (t) => t.length >= 4 && qTokens.has(t)
        ).length;
        if (overlapEn >= 2) score += overlapEn * 6;
      }
      return { node: n, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  const seedNodes = scoredNodes.slice(0, 2).map((x) => x.node);
  if (seedNodes.length === 0 && artifactId && byId.has(artifactId)) {
    seedNodes.push(byId.get(artifactId)!);
  }

  const matchedNodeIds = new Set<string>(seedNodes.map((n) => n.id));
  const traversedEdgeIds = new Set<string>();
  const triples: Array<{
    id: string;
    source: string;
    relation: string;
    target: string;
    fact: string;
    hop: 1 | 2;
  }> = [];

  if (seedNodes.length > 0) {
    const hop1Nodes = new Set<string>();
    for (const seed of seedNodes) {
      for (const e of g.edges) {
        if (e.source === seed.id || e.target === seed.id) {
          const nb = e.source === seed.id ? e.target : e.source;
          hop1Nodes.add(nb);
          matchedNodeIds.add(nb);
          if (!traversedEdgeIds.has(e.id)) {
            traversedEdgeIds.add(e.id);
            triples.push({
              id: e.id,
              source: byId.get(e.source)?.label ?? e.source,
              relation: e.relation,
              target: byId.get(e.target)?.label ?? e.target,
              fact: e.fact,
              hop: 1,
            });
          }
        }
      }
    }
    // Expand 2-hop up to 12 total triples
    for (const h1 of hop1Nodes) {
      if (triples.length >= 12) break;
      for (const e of g.edges) {
        if (triples.length >= 12) break;
        if (traversedEdgeIds.has(e.id)) continue;
        if (e.source === h1 || e.target === h1) {
          const nb = e.source === h1 ? e.target : e.source;
          matchedNodeIds.add(nb);
          traversedEdgeIds.add(e.id);
          triples.push({
            id: e.id,
            source: byId.get(e.source)?.label ?? e.source,
            relation: e.relation,
            target: byId.get(e.target)?.label ?? e.target,
            fact: e.fact,
            hop: 2,
          });
        }
      }
    }
  }

  const tx = (value: string) => (isEnglish ? translate(value) : value);
  // Object notes are long Vietnamese texts, so English answers use the curated English summary.
  const summaryOf = (n: EdgeGraphNode) => {
    const art = isEnglish ? ARTIFACTS_BY_ID.get(n.id) : undefined;
    return art ? `${art.summary_en} Materials: ${translate(art.material)}.` : tx(n.summary);
  };
  const factsText = [
    ...seedNodes.map((n) => `• ${tx(n.label)} (${tx(n.subtitle ?? n.type)}): ${summaryOf(n)}`),
    ...triples
      .slice(0, 10)
      .map((t) => `• [${tx(t.source)}] — ${tx(t.relation)} → [${tx(t.target)}]: ${tx(t.fact)}`),
  ].join('\n');

  let answer =
    seedNodes.length === 0
      ? `Chưa tìm thấy thực thể khớp trực tiếp với câu hỏi "${question}" trên Đồ thị Tri thức. Quý khách có thể thử tìm theo tên hiện vật (Trống Paranưng, Sách lá buông, Tranh Đông Hồ, Tượng Phật Myanmar), Tòa Trống Đồng, Tòa Cánh Diều hoặc Vườn Kiến trúc.`
      : `Dựa trên liên kết tri thức quanh **${seedNodes.map((n) => n.label).join(' & ')}**: ${triples
          .slice(0, 5)
          .map((t) => t.fact)
          .join(' ')}`;
  let answerEn =
    seedNodes.length === 0
      ? `No entity in the knowledge graph directly matches “${question}”. Try the name of an object, such as the Paranưng drum or the palm-leaf manuscript.`
      : `Connections around **${seedNodes.map((n) => translate(n.label)).join(' & ')}**: ${triples
          .slice(0, 5)
          .map((t) => translate(t.fact))
          .join(' ')}`;

  if (seedNodes.length > 0 && factsText) {
    try {
      const aiResp = await env.AI.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast', {
        messages: [
          {
            role: 'system',
            content: isEnglish
              ? 'You are a guide at the Vietnam Museum of Ethnology. Answer briefly, naturally and accurately in English, based ONLY on the heritage links below. Keep only proper names in Vietnamese. Do not mention technical terms.'
              : 'Bạn là hướng dẫn viên Bảo tàng Dân tộc học Việt Nam. Trả lời ngắn gọn, tự nhiên, chính xác bằng tiếng Việt dựa CHỈ trên các liên kết di sản dưới đây. Không dùng thuật ngữ kỹ thuật (không nhắc GraphRAG, triple, hop, model).',
          },
          {
            role: 'user',
            content: isEnglish
              ? `Question: ${question}\n\nRelated heritage links:\n${factsText}`
              : `Câu hỏi: ${question}\n\nLiên kết di sản liên quan:\n${factsText}`,
          },
        ],
        temperature: 0.2,
        max_tokens: 320,
      });
      const aiText = extractAiText(aiResp);
      if (aiText && isEnglish) answerEn = aiText;
      else if (aiText) answer = aiText;
    } catch (err) {
      console.error(JSON.stringify({ event: 'graphrag_ai_error', message: String(err) }));
    }
  }

  return jsonResponse({
    question,
    answer,
    answer_en: answerEn,
    engine_mode: 'Mạng lưới Liên kết Tri thức',
    latency_ms: Math.max(1, Date.now() - t0),
    seed_node_ids: seedNodes.map((n) => n.id),
    matched_node_ids: Array.from(matchedNodeIds),
    traversed_edge_ids: Array.from(traversedEdgeIds),
    triples,
  });
}

interface CameraTelemetryInput {
  camera_id: string;
  zone_id: string;
  zone_name: string;
  current_visitors: number;
  capacity: number;
  occupancy_pct: number;
  active_guides: number;
  avg_stay_minutes: number;
  is_live_yolo?: boolean;
  safe_zone_intrusions?: number;
  hotspots?: Array<{ label: string; count: number }>;
}

interface CameraMonitorReportItem {
  camera_id: string;
  zone_id: string;
  zone_name: string;
  occupancy_pct: number;
  current_visitors: number;
  capacity: number;
  is_live_yolo: boolean;
  safe_zone_intrusions: number;
  severity: 'SAFE' | 'WARNING' | 'CRITICAL';
  should_alert: boolean;
  headline: string;
  analysis: string;
  action: string;
}

async function handleAdminCameraMonitor(env: WorkerEnv, request: Request): Promise<Response> {
  const t0 = Date.now();
  let body: {
    alert_threshold_pct?: number;
    time_slot?: string;
    cameras?: CameraTelemetryInput[];
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return jsonResponse({ detail: 'Invalid JSON payload.' }, 400);
  }

  const cameras = Array.isArray(body.cameras) ? body.cameras.slice(0, 12) : [];
  if (cameras.length === 0) {
    return jsonResponse({ detail: 'Missing cameras telemetry array.' }, 400);
  }

  const alertThreshold = Math.min(95, Math.max(40, Number(body.alert_threshold_pct ?? 75)));
  const warnThreshold = Math.max(30, alertThreshold - 15);
  const timeSlot = String(body.time_slot ?? 'LIVE');

  const leastCrowded = [...cameras].sort((a, b) => a.occupancy_pct - b.occupancy_pct)[0];
  const reliefHint =
    leastCrowded && leastCrowded.occupancy_pct < alertThreshold - 10
      ? `${leastCrowded.zone_name} (${leastCrowded.occupancy_pct}%)`
      : 'khu vực còn trống';

  // Deterministic baseline reports (guaranteed accurate fallback & schema guard)
  const fallbackReports: CameraMonitorReportItem[] = cameras.map((cam) => {
    const intrusions = Number(cam.safe_zone_intrusions ?? 0);
    const isCritical = intrusions > 0 || cam.occupancy_pct >= alertThreshold;
    const isWarning = !isCritical && cam.occupancy_pct >= warnThreshold;
    const severity: 'SAFE' | 'WARNING' | 'CRITICAL' = isCritical
      ? 'CRITICAL'
      : isWarning
        ? 'WARNING'
        : 'SAFE';
    const topSpot = (cam.hotspots ?? []).slice().sort((a, b) => b.count - a.count)[0];
    const spotNote = topSpot && topSpot.count > 1 ? ` Tập trung đông nhất tại ${topSpot.label} (${topSpot.count} khách).` : '';
    const liveTag = cam.is_live_yolo ? ' [YOLOv8-pose]' : '';

    let headline = `${cam.camera_id}: Lưu lượng ổn định (${cam.occupancy_pct}%)`;
    let analysis = `Hiện có ${cam.current_visitors}/${cam.capacity} khách (${cam.occupancy_pct}%), ${cam.active_guides} HDV trực.${spotNote}`;
    let action = 'Duy trì quan sát định kỳ, chưa cần phân luồng bổ sung.';

    if (intrusions > 0) {
      headline = `Cảnh báo khẩn ${cam.camera_id}${liveTag}: Khung xương chạm vùng ROI`;
      analysis = `YOLOv8-pose phát hiện khung xương của ${intrusions} khách chạm vào vùng bảo vệ ROI trong khi khu vực có ${cam.current_visitors}/${cam.capacity} khách (${cam.occupancy_pct}%).`;
      action = 'Nhắc nhở trực tiếp qua loa khu vực và cử bảo vệ hỗ trợ giữ khoảng cách an toàn với tủ hiện vật.';
    } else if (isCritical) {
      headline = `Cảnh báo đông đúc ${cam.camera_id}${liveTag}: ${cam.zone_name} (${cam.occupancy_pct}%)`;
      analysis = `Mật độ đạt ${cam.current_visitors}/${cam.capacity} khách (${cam.occupancy_pct}% ≥ ngưỡng ${alertThreshold}%), thời gian lưu TB ${cam.avg_stay_minutes} phút.${spotNote}`;
      action = `Điều động thêm +1 HDV tại chỗ và phân luồng đoàn tiếp theo sang ${reliefHint}.`;
    } else if (isWarning) {
      headline = `Theo dõi tăng tải ${cam.camera_id}${liveTag}: ${cam.occupancy_pct}%`;
      analysis = `Lượng khách đang tăng (${cam.current_visitors}/${cam.capacity} khách, ${cam.occupancy_pct}%).${spotNote}`;
      action = `Chuẩn bị phương án giãn khách sang ${reliefHint} nếu tiếp tục tăng.`;
    }

    return {
      camera_id: cam.camera_id,
      zone_id: cam.zone_id,
      zone_name: cam.zone_name,
      occupancy_pct: cam.occupancy_pct,
      current_visitors: cam.current_visitors,
      capacity: cam.capacity,
      is_live_yolo: Boolean(cam.is_live_yolo),
      safe_zone_intrusions: intrusions,
      severity,
      should_alert: isCritical,
      headline,
      analysis,
      action,
    };
  });

  const criticalCount = fallbackReports.filter((r) => r.severity === 'CRITICAL').length;
  const warningCount = fallbackReports.filter((r) => r.severity === 'WARNING').length;
  const overallStatus: 'NORMAL' | 'BUSY' | 'CRITICAL' =
    criticalCount > 0 ? 'CRITICAL' : warningCount > 0 ? 'BUSY' : 'NORMAL';
  let overallSummary =
    criticalCount > 0
      ? `Phát hiện ${criticalCount} camera đang đông đúc/quá tải (≥${alertThreshold}%). Nên ưu tiên điều phối hướng dẫn viên và chuyển bớt luồng khách sang ${reliefHint}.`
      : warningCount > 0
        ? `Toàn bảo tàng đang đông vừa (${warningCount} khu vực trên ${warnThreshold}%). Các luồng di chuyển vẫn trong tầm kiểm soát.`
        : `Tất cả ${cameras.length} camera đều ở mức thông thoáng, chưa có điểm ùn tắc.`;

  let finalReports = fallbackReports;
  // Only cameras in WARNING/CRITICAL go to the LLM; when all are SAFE the fixed text is enough.
  const flaggedIds = new Set(
    fallbackReports.filter((r) => r.severity !== 'SAFE').map((r) => r.camera_id)
  );
  const flaggedCameras = cameras.filter((c) => flaggedIds.has(c.camera_id));
  let usedModel =
    flaggedCameras.length > 0
      ? 'Luật cố định (LLM không phản hồi)'
      : 'Luật cố định (chưa cần gọi LLM)';

  if (env.AI && flaggedCameras.length > 0) {
    try {
      const telemetryLines = flaggedCameras
        .map((c) => {
          const spots = (c.hotspots ?? [])
            .map((h) => `${h.label}:${h.count}`)
            .join(', ');
          return `- ${c.camera_id} | zone_id=${c.zone_id} | ${c.zone_name} | khách=${c.current_visitors}/${c.capacity} (${c.occupancy_pct}%) | HDV=${c.active_guides} | lưuTB=${c.avg_stay_minutes}p | live_yolo_pose=${Boolean(c.is_live_yolo)} | khung_xuong_cham_ROI=${c.safe_zone_intrusions ?? 0} | diem_nong=[${spots}]`;
        })
        .join('\n');

      const systemPrompt = `Bạn là Trợ lý LLM Giám sát Vận hành Camera (YOLOv8n-pose) của Bảo tàng Dân tộc học Việt Nam.
Nhiệm vụ: Đọc chính xác chỉ số của các camera CẦN CHÚ Ý được liệt kê (mỗi camera đúng 1 mục trong camera_reports, không nhắc camera khác) và trả về DUY NHẤT 1 đối tượng JSON hợp lệ (không giải thích ngoài JSON, không bọc markdown).
Quy tắc đánh giá:
- Nếu occupancy_pct >= ${alertThreshold} HOẶC khung_xuong_cham_ROI > 0: severity="CRITICAL", should_alert=true.
- Nếu khung_xuong_cham_ROI > 0: cảnh báo rõ rằng khung xương/cơ thể của khách đã chạm vào vùng bảo vệ ROI hiện vật.
- Nếu occupancy_pct >= ${warnThreshold} và < ${alertThreshold}: severity="WARNING", should_alert=false.
- TUYỆT ĐỐI giữ đúng các con số khách/sức chứa/% từ dữ liệu đầu vào, không bịa số.
- Phần trăm là tỷ lệ khách trên SỨC CHỨA, không phải trên ngưỡng. Nếu bằng ${alertThreshold}% thì viết "bằng ngưỡng cảnh báo"; nếu cao hơn thì viết "vượt ngưỡng cảnh báo ${alertThreshold}%". Không viết "đạt ...% ngưỡng".
- Chỉ dùng từ "quá tải" khi occupancy_pct >= 100; dưới mức đó dùng "đông đúc".
- Khi cảnh báo đông đúc, luôn đề xuất cụ thể hướng điều phối (điều +1 HDV hoặc giãn luồng sang khu thông thoáng nhất là ${reliefHint}).
Cấu trúc JSON bắt buộc:
{
  "overall_summary": "1-2 câu tiếng Việt súc tích tổng quan toàn bảo tàng",
  "camera_reports": [
    {
      "camera_id": "CAM-...",
      "headline": "Tiêu đề ngắn gọn <= 75 ký tự",
      "analysis": "1-2 câu đọc chỉ số và điểm nóng của camera này",
      "action": "1 câu hành động điều phối cụ thể"
    }
  ]
}`;

      const aiResp = await env.AI.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast', {
        messages: [
          { role: 'system', content: systemPrompt },
          {
            role: 'user',
            content: `Khung giờ: ${timeSlot} | Ngưỡng cảnh báo đông đúc: ${alertThreshold}%\nToàn bảo tàng có ${cameras.length} camera, ${cameras.length - flaggedCameras.length} camera còn lại đang bình thường.\nDữ liệu ${flaggedCameras.length} camera cần chú ý:\n${telemetryLines}`,
          },
        ],
        temperature: 0.2,
        max_tokens: 900,
      });

      const rawText = extractAiText(aiResp);
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]) as {
          overall_summary?: string;
          camera_reports?: Array<{
            camera_id?: string;
            headline?: string;
            analysis?: string;
            action?: string;
          }>;
        };

        if (typeof parsed.overall_summary === 'string' && parsed.overall_summary.trim()) {
          overallSummary = parsed.overall_summary.trim();
        }

        const aiByCam = new Map<
          string,
          { headline?: string; analysis?: string; action?: string }
        >();
        for (const item of parsed.camera_reports ?? []) {
          if (item?.camera_id) {
            aiByCam.set(String(item.camera_id).trim(), item);
          }
        }

        finalReports = fallbackReports.map((base) => {
          const aiItem = aiByCam.get(base.camera_id);
          if (!aiItem || !flaggedIds.has(base.camera_id)) return base;
          return {
            ...base,
            headline:
              typeof aiItem.headline === 'string' && aiItem.headline.trim()
                ? aiItem.headline.trim()
                : base.headline,
            analysis:
              typeof aiItem.analysis === 'string' && aiItem.analysis.trim()
                ? aiItem.analysis.trim()
                : base.analysis,
            action:
              typeof aiItem.action === 'string' && aiItem.action.trim()
                ? aiItem.action.trim()
                : base.action,
          };
        });
        usedModel = 'Llama-3.3-70B (Cloudflare Workers AI)';
      }
    } catch (err) {
      console.error(JSON.stringify({ event: 'camera_monitor_llm_error', message: String(err) }));
    }
  }

  const urgentAlerts = finalReports
    .filter((r) => r.should_alert)
    .sort((a, b) => {
      if (b.safe_zone_intrusions !== a.safe_zone_intrusions) {
        return b.safe_zone_intrusions - a.safe_zone_intrusions;
      }
      return b.occupancy_pct - a.occupancy_pct;
    });

  return jsonResponse({
    model: usedModel,
    latency_ms: Math.max(1, Date.now() - t0),
    checked_at: new Date().toISOString(),
    time_slot: timeSlot,
    alert_threshold_pct: alertThreshold,
    overall_status: overallStatus,
    overall_summary: overallSummary,
    camera_reports: finalReports,
    urgent_alerts: urgentAlerts,
  });
}

export default {
  async fetch(request: Request, env: WorkerEnv, ctx?: ExecutionContextLike): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS' && url.pathname.startsWith('/api/')) {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (url.pathname === '/api/health') {
      return jsonResponse({ status: 'ok', service: 'smartmuseum-edge', runtime: 'cloudflare-workers' });
    }

    if (url.pathname === '/api/vision/status') {
      return jsonResponse(
        {
          model_ready: true,
          runtime: 'cloudflare-workers-ai',
          num_classes: 246 + EXTENDED_VISION_CLASSES.length - 1,
        },
        200,
        'public, max-age=300'
      );
    }

    if (url.pathname === '/api/graph' && request.method === 'GET') {
      return handleGetGraph();
    }

    if (url.pathname === '/api/graphrag/query' && request.method === 'POST') {
      return handleGraphRagQuery(env, request);
    }

    if (url.pathname === '/api/admin/camera-monitor' && request.method === 'POST') {
      return handleAdminCameraMonitor(env, request);
    }

    if (url.pathname === '/api/admin/login' && request.method === 'POST') {
      return handleAdminLogin(env, request);
    }

    if (url.pathname === '/api/admin/questions' && request.method === 'GET') {
      return (await requireAdmin(env, request)) ?? handleQuestionStats(env, url);
    }

    if (url.pathname === '/api/tickets/cancel' && request.method === 'POST') {
      return handleCancelTicket(env, request);
    }

    // The other /api/tickets routes, except creating a booking, are for signed-in staff.
    const isTicketRoute = url.pathname === '/api/tickets' || url.pathname.startsWith('/api/tickets/');
    if (isTicketRoute && !(url.pathname === '/api/tickets' && request.method === 'POST')) {
      const denied = await requireAdmin(env, request);
      if (denied) return denied;
    }

    if (url.pathname === '/api/tickets/checkin' && request.method === 'POST') {
      return handleCheckinTicket(env, request);
    }

    if (url.pathname === '/api/tickets' && request.method === 'GET') {
      return handleListTickets(env);
    }

    if (url.pathname === '/api/tickets' && request.method === 'POST') {
      return handleCreateTicket(env, request);
    }

    if (url.pathname === '/api/tickets/mark-read' && request.method === 'POST') {
      return handleMarkTicketsRead(env, request);
    }

    if (url.pathname.startsWith('/api/tickets/') && request.method === 'PATCH') {
      const ticketCode = url.pathname.slice('/api/tickets/'.length);
      return handlePatchTicket(env, request, ticketCode);
    }

    if (url.pathname === '/api/vision/classify' && request.method === 'POST') {
      try {
        let rawBytes: Uint8Array | null = null;
        let topK = 5;
        let lang: 'VI' | 'EN' = 'VI';
        const ct = (request.headers.get('content-type') || '').toLowerCase();
        if (ct.includes('application/json')) {
          const payload = (await request.json()) as {
            image_base64?: string;
            top_k?: number;
            local_predictions?: Array<{ class_id?: unknown; prob?: unknown }>;
            inference_ms?: number;
          };
          if (payload.top_k) topK = Number(payload.top_k) || 5;
          // Browser already ran ConvNeXt-Tiny INT8: only attach catalog metadata, no image upload.
          if (Array.isArray(payload.local_predictions)) {
            const local = classifyFromLocalPredictions(
              payload.local_predictions,
              Number(payload.inference_ms) || 0,
              topK
            );
            if (!local) {
              return jsonResponse({ detail: 'No usable local predictions.' }, 422);
            }
            return jsonResponse(local);
          }
          if (payload.image_base64) rawBytes = base64ToUint8(payload.image_base64);
        } else {
          const form = await request.formData();
          const f = form.get('file');
          if (f && typeof f !== 'string') {
            rawBytes = new Uint8Array(await (f as File).arrayBuffer());
          } else if (typeof form.get('image_base64') === 'string') {
            rawBytes = base64ToUint8(String(form.get('image_base64')));
          }
          if (form.get('top_k')) topK = Number(form.get('top_k')) || 5;
          if (form.get('language') === 'EN') lang = 'EN';
        }

        if (!rawBytes || rawBytes.byteLength === 0) {
          return jsonResponse({ detail: "Missing 'file' or 'image_base64'." }, 400);
        }
        const res = await classifyImageWithWorkersAi(env, rawBytes, topK, lang);
        return jsonResponse(res);
      } catch (err) {
        return jsonResponse({ detail: `Classification error: ${String(err)}` }, 422);
      }
    }

    if (url.pathname === '/api/chat/multimodal' && request.method === 'POST') {
      return handleChatMultimodal(env, request, ctx);
    }

    if (url.pathname === '/api/chat/stt' && request.method === 'POST') {
      return handleChatStt(env, request);
    }

    if (url.pathname === '/api/chat/tts' && request.method === 'POST') {
      return handleChatTts(env, request);
    }

    return env.ASSETS ? env.ASSETS.fetch(request) : new Response('Not Found', { status: 404 });
  },
};
