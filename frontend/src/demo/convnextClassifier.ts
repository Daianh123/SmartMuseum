/**
 * Bộ phân loại hiện vật ConvNeXt-Tiny INT8 chạy trên trình duyệt (Web Worker dùng chung).
 *
 * Ngưỡng chấp nhận được hiệu chỉnh trên ảnh thật: ảnh ngoài danh mục (kiến trúc, cổ vật,
 * Tòa Cánh Diều) cho xác suất cao nhất tối đa ~0,64, còn ảnh hiện vật trong danh mục thường
 * ≥ 0,75. Dưới ngưỡng, trang tra cứu chuyển sang mô hình thị giác – ngôn ngữ trên máy chủ.
 */

export const CONVNEXT_ACCEPT_THRESHOLD = 0.75;

export interface ConvNextPrediction {
  class_id: string;
  prob: number;
}

export interface ConvNextResult {
  top: ConvNextPrediction[];
  inferenceMs: number;
}

interface Pending {
  resolve: (value: unknown) => void;
  reject: (err: Error) => void;
}

let worker: Worker | null = null;
let nextReqId = 1;
const pending = new Map<number, Pending>();

function getWorker(): Worker {
  if (worker) return worker;
  worker = new Worker(new URL('./convnextWorker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = (event: MessageEvent) => {
    const data = event.data as { type: string; reqId: number; error?: string };
    const entry = pending.get(data.reqId);
    if (!entry) return;
    pending.delete(data.reqId);
    if (data.type === 'error') entry.reject(new Error(data.error || 'ConvNeXt worker error'));
    else entry.resolve(data);
  };
  worker.onerror = (event) => {
    const err = new Error(event.message || 'ConvNeXt worker crashed');
    for (const entry of pending.values()) entry.reject(err);
    pending.clear();
    worker?.terminate();
    worker = null;
  };
  return worker;
}

function request<T>(message: Record<string, unknown>): Promise<T> {
  const w = getWorker();
  const reqId = nextReqId++;
  return new Promise<T>((resolve, reject) => {
    pending.set(reqId, { resolve: resolve as (v: unknown) => void, reject });
    w.postMessage({ ...message, reqId });
  });
}

/** Starts downloading the model in the background (no-op if already loading). */
export function preloadConvNext(): Promise<void> {
  return request<{ loadMs: number }>({ type: 'init' }).then(() => undefined);
}

/** Classifies an image blob on-device; rejects if the model is not ready within `timeoutMs`. */
export function classifyWithConvNext(image: Blob, topK = 5, timeoutMs = 10000): Promise<ConvNextResult> {
  const job = request<ConvNextResult>({ type: 'classify', image, topK });
  return new Promise<ConvNextResult>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('ConvNeXt timeout')), timeoutMs);
    job.then(
      (res) => {
        clearTimeout(timer);
        resolve(res);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}
