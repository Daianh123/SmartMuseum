/// <reference lib="webworker" />
/**
 * Web Worker chạy ConvNeXt-Tiny INT8 (246 lớp hiện vật) bằng ONNX Runtime Web (WASM).
 *
 * Mô hình ~32 MiB vượt giới hạn 25 MiB/tệp của Cloudflare Pages nên được cắt thành nhiều phần
 * (xem ml/export_convnext_web.py); Worker tải các phần, ghép lại rồi tạo phiên suy luận.
 * Tiền xử lý giống lúc huấn luyện: Resize(256) → CenterCrop(224) → chuẩn hóa ImageNet.
 */
import * as ort from 'onnxruntime-web/wasm';

const MODEL_DIR = '/models/convnext/';
const ORT_WASM_PREFIX = '/models/ort/';

interface Manifest {
  version: string;
  total_bytes: number;
  parts: string[];
  input: { name: string; size: number; resize: number; mean: number[]; std: number[] };
  output: string;
  classes: string[];
}

type WorkerRequest =
  | { type: 'init'; reqId: number }
  | { type: 'classify'; reqId: number; image: Blob; topK: number };

let manifest: Manifest | null = null;
let session: ort.InferenceSession | null = null;
let loading: Promise<number> | null = null;

async function loadModel(): Promise<number> {
  const t0 = performance.now();
  const manifestResp = await fetch(`${MODEL_DIR}manifest.json`);
  if (!manifestResp.ok) throw new Error(`manifest HTTP ${manifestResp.status}`);
  const m = (await manifestResp.json()) as Manifest;

  // Parts are immutable for a given manifest version: let the HTTP cache serve repeat visits.
  const buffers = await Promise.all(
    m.parts.map(async (part) => {
      const resp = await fetch(`${MODEL_DIR}${part}?v=${m.version}`, { cache: 'force-cache' });
      if (!resp.ok) throw new Error(`${part} HTTP ${resp.status}`);
      return new Uint8Array(await resp.arrayBuffer());
    })
  );
  const modelBytes = new Uint8Array(m.total_bytes);
  let offset = 0;
  for (const buf of buffers) {
    modelBytes.set(buf, offset);
    offset += buf.byteLength;
  }
  if (offset !== m.total_bytes) {
    throw new Error(`Model size mismatch: ${offset} != ${m.total_bytes}`);
  }

  ort.env.wasm.wasmPaths = ORT_WASM_PREFIX;
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.proxy = false;
  session = await ort.InferenceSession.create(modelBytes, {
    executionProviders: ['wasm'],
    graphOptimizationLevel: 'all',
  });
  manifest = m;
  return Math.round(performance.now() - t0);
}

function ensureLoaded(): Promise<number> {
  if (!loading) {
    loading = loadModel().catch((err) => {
      loading = null; // allow a retry on the next request
      throw err;
    });
  }
  return loading;
}

/** Resize shorter side to `resize`, center-crop `size`×`size`, return normalised CHW tensor data. */
async function preprocess(image: Blob, m: Manifest): Promise<Float32Array> {
  const { size, resize, mean, std } = m.input;
  const bitmap = await createImageBitmap(image);
  try {
    const scale = resize / Math.min(bitmap.width, bitmap.height);
    const cropSrc = size / scale; // crop side length in source pixels
    const sx = (bitmap.width - cropSrc) / 2;
    const sy = (bitmap.height - cropSrc) / 2;

    const canvas = new OffscreenCanvas(size, size);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('OffscreenCanvas 2D context unavailable');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, sx, sy, cropSrc, cropSrc, 0, 0, size, size);
    const { data } = ctx.getImageData(0, 0, size, size);

    const plane = size * size;
    const out = new Float32Array(3 * plane);
    for (let i = 0; i < plane; i += 1) {
      out[i] = (data[i * 4] / 255 - mean[0]) / std[0];
      out[plane + i] = (data[i * 4 + 1] / 255 - mean[1]) / std[1];
      out[2 * plane + i] = (data[i * 4 + 2] / 255 - mean[2]) / std[2];
    }
    return out;
  } finally {
    bitmap.close();
  }
}

async function classify(image: Blob, topK: number) {
  await ensureLoaded();
  if (!session || !manifest) throw new Error('ConvNeXt session not ready');
  const m = manifest;
  const input = await preprocess(image, m);
  const t0 = performance.now();
  const result = await session.run({
    [m.input.name]: new ort.Tensor('float32', input, [1, 3, m.input.size, m.input.size]),
  });
  const inferenceMs = performance.now() - t0;
  const logits = result[m.output].data as Float32Array;

  let max = -Infinity;
  for (const v of logits) max = Math.max(max, v);
  const exps = Array.from(logits, (v) => Math.exp(v - max));
  const sum = exps.reduce((a, b) => a + b, 0);
  const top = exps
    .map((e, idx) => ({ class_id: m.classes[idx], prob: e / sum }))
    .sort((a, b) => b.prob - a.prob)
    .slice(0, topK);
  return { top, inferenceMs };
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;
  try {
    if (msg.type === 'init') {
      const loadMs = await ensureLoaded();
      self.postMessage({ type: 'init_ok', reqId: msg.reqId, loadMs });
    } else if (msg.type === 'classify') {
      const { top, inferenceMs } = await classify(msg.image, msg.topK);
      self.postMessage({ type: 'classify_ok', reqId: msg.reqId, top, inferenceMs });
    }
  } catch (err) {
    self.postMessage({
      type: 'error',
      reqId: msg.reqId,
      error: err instanceof Error ? err.message : String(err),
    });
  }
};
