import rawKnowledge from './vmeKnowledge.json';
import rawVimuseumQa from './vimuseumQa.json';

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
  const inDomainHits = scored.filter((s) => s.entry.c !== 'oos').slice(0, 3);
  const bestInDomain = inDomainHits[0];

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

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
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

function scoreArtifacts(query: string, attachedId?: string | null): ArtifactEntry[] {
  const normQ = normalizeVi(query);
  const tokens = new Set(normQ.match(/[a-z0-9]+/g) ?? []);
  const scored: Array<{ score: number; art: ArtifactEntry }> = [];

  for (const [alias, aid] of Object.entries(KB.stt_alias_index || {})) {
    if (hasWholePhrase(normQ, alias)) {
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

    for (const kw of [...(art.keywords_en || []), ...(art.keywords_fr || [])]) {
      if (hasWholePhrase(normQ, normalizeVi(kw))) score += 10;
    }

    const words = normName.split(' ').filter((w) => w.length >= 3 && w !== 'cua' && w !== 'nguoi');
    const overlap = words.filter((w) => tokens.has(w)).length;
    if (overlap >= 2) score += overlap * 3;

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

async function classifyImageWithWorkersAi(env: WorkerEnv, rawBytes: Uint8Array, topK = 5) {
  const t0 = Date.now();
  const catalogList = KB.artifacts
    .map((a) => `- "${a.id}": ${a.name} (Dân tộc ${a.ethnic_group}, ${a.material})`)
    .concat(
      KB.ceramic_metal_superclasses.map(
        (s) => `- "${s.id}": ${s.category_label} (${s.material})`
      )
    )
    .join('\n');

  const prompt = `You are an expert Vietnamese ethnology & museum artifact visual classifier.
Carefully inspect the uploaded photo and rank the top ${Math.min(5, Math.max(3, topK))} most likely matching IDs ONLY from the allowed catalog list below.
Allowed IDs:
${catalogList}

Respond ONLY with strict valid JSON in this exact format (no markdown fences, no commentary):
{"candidates":[{"id":"<allowed_id>","confidence":0.85},{"id":"<allowed_id_2>","confidence":0.10},{"id":"<allowed_id_3>","confidence":0.05}]}
Scoring rules:
- Confidence floats between 0.0 and 1.0 whose sum <= 1.0.
- Give >= 0.95 ONLY when the object clearly matches a specific catalog item without ambiguity.
- Give 0.55 to 0.92 when it resembles a catalog item or woven/textile/instrument craft but could also resemble sibling items.
- Give <= 0.48 when the photo is very blurry, cropped too tightly, or unrelated to any item in the catalog.`;

  let rawCandidates: Array<{ id: string; confidence: number }> = [];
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
      max_tokens: 320,
      temperature: 0.1,
    });
    const text = extractAiText(aiResp);
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]) as {
        candidates?: Array<{ id?: string; confidence?: number }>;
      };
      for (const c of parsed.candidates ?? []) {
        const cid = String(c.id ?? '').trim();
        if (ARTIFACTS_BY_ID.has(cid) || SUPERCLASSES_BY_ID.has(cid)) {
          const conf = Math.max(0.01, Math.min(0.99, Number(c.confidence) || 0.2));
          rawCandidates.push({ id: cid, confidence: conf });
        }
      }
    }
  } catch (err) {
    console.error(JSON.stringify({ event: 'vision_ai_error', message: String(err) }));
  }

  // Ensure distinct top candidates up to topK
  const seen = new Set<string>();
  rawCandidates = rawCandidates.filter((c) => {
    if (seen.has(c.id)) return false;
    seen.add(c.id);
    return true;
  });

  if (rawCandidates.length === 0) {
    rawCandidates = [
      { id: 'ceramic_vases', confidence: 0.42 },
      { id: 'sach-la-buong', confidence: 0.22 },
      { id: 'gui-so-tieng-ede', confidence: 0.16 },
    ];
  }

  for (const fallbackArt of KB.artifacts) {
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

  let confidenceTier: 'high' | 'suggest_similar' | 'low' = 'low';
  let tierLabel = 'Chưa nhận diện rõ';
  let tierMessage =
    'Ảnh hiện tại chưa đủ rõ để xác định chính xác hiện vật. Quý khách vui lòng chụp lại gần hơn, căn giữa hiện vật và tránh ánh đèn phản chiếu từ tủ kính.';

  if (top1Conf >= 0.95) {
    confidenceTier = 'high';
    tierLabel = 'Kết quả nhận diện';
    tierMessage = `Hiện vật trùng khớp với ${top1.display_name} (${top1.confidence_pct}%).`;
  } else if (top1Conf > 0.5) {
    confidenceTier = 'suggest_similar';
    tierLabel = 'Gợi ý hiện vật tương tự';
    tierMessage = `Mức độ tương đồng đạt ${top1.confidence_pct}%. Mời quý khách tham khảo các hiện vật gần giống nhất kèm đường dẫn đến trang sưu tầm bên dưới.`;
  }

  const similarSuggestions =
    confidenceTier === 'suggest_similar'
      ? topPredictions.map((pred) => ({
          class_id: pred.class_id,
          artifact_id: pred.artifact_id,
          detail_route: pred.detail_route,
          collection_route: '#/suu-tap',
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
    model_name: 'Workers-AI-Vision',
    num_classes: 246,
    inference_ms: Math.max(1, Date.now() - t0),
    confidence_tier: confidenceTier,
    tier_label: tierLabel,
    tier_message: tierMessage,
    top1_prediction: top1,
    similar_suggestions: similarSuggestions,
    top_predictions: topPredictions,
  };
}

function buildGroundedContext(
  query: string,
  lang: 'VI' | 'EN' | 'FR',
  matchedArtifacts: ArtifactEntry[],
  matchedFaqs: FaqEntry[]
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

  // Check ethnic group multi-artifact listing
  const matchedEthnicArts = matchedArtifacts.filter((a, idx, arr) =>
    idx === 0 || normalizeVi(a.ethnic_group) === normalizeVi(arr[0].ethnic_group)
  );
  const askingEthnicList =
    matchedEthnicArts.length >= 2 &&
    ['nhung hien vat', 'co hien vat nao', 'co nhung', 'hien vat gi', 'liet ke'].some((k) =>
      normQ.includes(k)
    );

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

  if (askingEthnicList && !isWebsiteGuideQuery) {
    intent = 'ethnic_query';
    activeArtifactId = matchedEthnicArts[0].id;
    matchedEthnicArts.slice(0, 4).forEach((a) => relatedCards.push(formatArtifactCard(a)));
    const lines = matchedEthnicArts
      .map((a) => `• **${a.name}** (${a.catalog_code}) — ${a.short_note} (${a.location})`)
      .join('\n');
    fallbackReply = `Trong bộ sưu tập hiện tại có ${matchedEthnicArts.length} hiện vật của dân tộc **${matchedEthnicArts[0].ethnic_group}**:\n\n${lines}`;
    contextParts.push(fallbackReply);
  } else if (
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
      fallbackReply = `${art.name} (${art.catalog_code}) — ${art.ethnic_group} (${art.language_family}).\n${art.summary_en}\nLocation: ${art.location}.`;
      followUps = [`Where is ${art.name} displayed?`, 'What are ticket prices and opening hours?'];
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
      `Hiện vật: ${art.name} (${art.catalog_code})\nDân tộc: ${art.ethnic_group} (${art.language_family})\nVị trí: ${art.location}\nChất liệu: ${art.material}\nÝ nghĩa: ${art.cultural_meaning}\nNội dung chi tiết: ${(art.full_content || []).slice(0, 3).join(' ')}`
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
      contextParts.push(`Hỏi đáp liên quan:\nQ: ${fq.question_vi}\nA: ${fq.answer_vi}`);
    }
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
        ? `${mp.brand} is open ${mp.hours} (${mp.closedNote}) at ${mp.address}, featuring Bronze Drum Building (54 ethnic groups), Kite Building (Southeast Asia), and the Outdoor Architecture Garden (10 folk houses).`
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

async function handleChatMultimodal(env: WorkerEnv, request: Request): Promise<Response> {
  let message = '';
  let language: 'VI' | 'EN' | 'FR' = 'VI';
  let attachedArtifactId: string | null = null;
  let history: Array<{ role?: string; text?: string; active_artifact_id?: string | null }> = [];
  let imageBytes: Uint8Array | null = null;

  const ct = (request.headers.get('content-type') || '').toLowerCase();
  if (ct.includes('application/json')) {
    const payload = (await request.json()) as Record<string, unknown>;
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

  if (!message.trim() && !imageBytes && !attachedArtifactId) {
    return jsonResponse({ detail: "Missing 'message', 'image', or 'attached_artifact_id'." }, 400);
  }

  // Image-in-Chat pipeline
  if (imageBytes) {
    const visionRes = await classifyImageWithWorkersAi(env, imageBytes, 5);
    const tier = visionRes.confidence_tier;
    const top1 = visionRes.top1_prediction;
    const matchedArt = top1.artifact_id ? ARTIFACTS_BY_ID.get(top1.artifact_id) : undefined;
    const relatedCards: ReturnType<typeof formatArtifactCard>[] = [];
    for (const cand of visionRes.top_predictions) {
      if (cand.artifact_id && ARTIFACTS_BY_ID.has(cand.artifact_id)) {
        const a = ARTIFACTS_BY_ID.get(cand.artifact_id)!;
        if (!relatedCards.some((c) => c.id === a.id)) relatedCards.push(formatArtifactCard(a));
      }
    }

    let reply = visionRes.tier_message;
    if (tier === 'high' && matchedArt) {
      reply =
        language === 'EN'
          ? `Identified artifact (${top1.confidence_pct}%): ${matchedArt.name} (${matchedArt.ethnic_group}). ${matchedArt.summary_en} Displayed at: ${matchedArt.location}.`
          : language === 'FR'
          ? `Objet identifié (${top1.confidence_pct}%) : ${matchedArt.name} (${matchedArt.ethnic_group}). ${matchedArt.summary_fr}`
          : `Ảnh khớp với **${matchedArt.name}** (${top1.confidence_pct}%).\n\n${matchedArt.description}\n• **Chất liệu:** ${matchedArt.material}\n• **Vị trí trưng bày:** ${matchedArt.location}`;
    } else if (tier === 'suggest_similar') {
      const note = matchedArt ? `\n\n${matchedArt.short_note}` : '';
      reply =
        language === 'EN'
          ? `Similarity ${top1.confidence_pct}% with ${top1.display_name}. See the closest matching artifacts below with direct links.`
          : language === 'FR'
          ? `Correspondance à ${top1.confidence_pct}% avec ${top1.display_name}. Consultez les objets similaires ci-dessous.`
          : `Hiện vật trong ảnh có độ tương đồng ${top1.confidence_pct}% với **${top1.display_name}**.${note}\n\nMời quý khách xem các hiện vật gần giống nhất bên dưới kèm đường dẫn tới trang sưu tầm.`;
    }

    return jsonResponse({
      reply,
      language,
      detected_intent: `vision_${tier}`,
      active_artifact_id: matchedArt?.id ?? null,
      vision_result: visionRes,
      similar_suggestions: visionRes.similar_suggestions,
      related_artifacts: relatedCards.slice(0, 4),
      follow_up_prompts: matchedArt
        ? [`${matchedArt.name} làm từ chất liệu gì?`, `${matchedArt.name} trưng bày ở đâu?`]
        : ['Giá vé và giờ mở cửa bảo tàng'],
    });
  }

  // Multi-turn history artifact resolution if no explicit artifact mentioned
  let effectiveAttachedId = attachedArtifactId;
  const directArtifacts = scoreArtifacts(message, attachedArtifactId);
  if (directArtifacts.length === 0 && !effectiveAttachedId) {
    const normQ = normalizeVi(message);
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
  let grounded = buildGroundedContext(message, language, matchedArtifacts, matchedFaqs);

  // Check OOS Guard when query has no explicit museum/website terms and only tripped a generic tag (e.g. "hà nội")
  const normMsgLower = normalizeVi(message);
  const hasExplicitMuseumOrWebTerm = [
    'bao tang', 'vme', 'tham quan', 'trung bay', 'dia chi', 'duong di', 'gia ve',
    'mo cua', 'dong cua', 'dat ve', 'ma qr', 'tra cuu', 'chatbot', 'tro ly',
    'website', 'trang web', 'suu tap', 'roi nuoc', 'dan toc', 'hien vat',
    'co vat', 'nghe doc', 'giong noi', 'micro', 'ngon ngu', 'museum', 'ticket', 'musee',
  ].some((k) => normMsgLower.includes(k));

  if (grounded.contextText && matchedArtifacts.length === 0 && !hasExplicitMuseumOrWebTerm) {
    const oosCheck = searchVimuseumFallback(message, language);
    if (oosCheck.matched && oosCheck.isOos && oosCheck.topScore >= 0.35) {
      return jsonResponse({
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
    const isGreeting = /^(xin chao|chao ban|chao|hello|hi|cam on|ban la ai)\b/.test(normMsgLower);
    if (!isGreeting && message.trim()) {
      const fb = searchVimuseumFallback(message, language);
      if (fb.matched && fb.isOos) {
        return jsonResponse({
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

  let finalReply = grounded.fallbackReply;
  if (grounded.contextText) {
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
- NEVER invent ticket prices, dates, museum names, or gallery locations not explicitly stated in the facts.
- NEVER mention technical/AI terms (no RAG, LLM, ONNX, model, vector, knowledge graph).`;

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

  return jsonResponse({
    reply: finalReply,
    language,
    detected_intent: grounded.intent,
    active_artifact_id: grounded.activeArtifactId,
    vision_result: null,
    similar_suggestions: [],
    related_artifacts: grounded.relatedCards,
    follow_up_prompts: grounded.followUps,
  });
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
  const totalAmountVnd = Math.max(0, Math.round(Number(body.totalAmountVnd) || 0));
  const guideLangRaw = String(body.guideLang ?? 'none').trim();
  const guideLang: 'none' | 'vi' | 'foreign' =
    guideLangRaw === 'vi' || guideLangRaw === 'foreign' ? guideLangRaw : 'none';
  const hasGuide = body.hasGuide !== undefined ? Boolean(body.hasGuide) : guideLang !== 'none';

  if (!visitorName || !visitDate || !timeSlot || !tierLabel) {
    return jsonResponse(
      { detail: 'Missing required booking fields (visitorName, visitDate, timeSlot, tierLabel).' },
      400
    );
  }

  const rand4 = Math.random().toString(36).slice(2, 6).toUpperCase();
  const datePart = visitDate.replaceAll('-', '');
  const slotPart = timeSlot.slice(0, 5).replace(':', '') || '0830';
  let code = String(body.code ?? '').trim() || `VME-${datePart}-${slotPart}-${rand4}`;
  const createdAt = new Date().toISOString();

  if (env.DB) {
    await ensureTicketsTable(env.DB);
    const existing = await env.DB.prepare('SELECT code FROM ticket_bookings WHERE code = ?')
      .bind(code)
      .first();
    if (existing) {
      const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
      code = `VME-${datePart}-${slotPart}-${suffix}`;
    }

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
  }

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

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS' && url.pathname.startsWith('/api/')) {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (url.pathname === '/api/health') {
      return jsonResponse({ status: 'ok', service: 'smartmuseum-edge', runtime: 'cloudflare-workers' });
    }

    if (url.pathname === '/api/vision/status') {
      return jsonResponse({
        model_ready: true,
        runtime: 'cloudflare-workers-ai',
        num_classes: 246,
      });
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
        const ct = (request.headers.get('content-type') || '').toLowerCase();
        if (ct.includes('application/json')) {
          const payload = (await request.json()) as { image_base64?: string; top_k?: number };
          if (payload.image_base64) rawBytes = base64ToUint8(payload.image_base64);
          if (payload.top_k) topK = Number(payload.top_k) || 5;
        } else {
          const form = await request.formData();
          const f = form.get('file');
          if (f && typeof f !== 'string') {
            rawBytes = new Uint8Array(await (f as File).arrayBuffer());
          } else if (typeof form.get('image_base64') === 'string') {
            rawBytes = base64ToUint8(String(form.get('image_base64')));
          }
          if (form.get('top_k')) topK = Number(form.get('top_k')) || 5;
        }

        if (!rawBytes || rawBytes.byteLength === 0) {
          return jsonResponse({ detail: "Missing 'file' or 'image_base64'." }, 400);
        }
        const res = await classifyImageWithWorkersAi(env, rawBytes, topK);
        return jsonResponse(res);
      } catch (err) {
        return jsonResponse({ detail: `Classification error: ${String(err)}` }, 422);
      }
    }

    if (url.pathname === '/api/chat/multimodal' && request.method === 'POST') {
      return handleChatMultimodal(env, request);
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
