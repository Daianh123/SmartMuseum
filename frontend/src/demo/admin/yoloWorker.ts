import * as ort from 'onnxruntime-web/wasm';

const YOLO_INPUT_SIZE = 416;
const YOLO_MODEL_URL = '/models/yolo/yolov8n-pose.onnx';
const ORT_WASM_PREFIX = '/models/ort/';
const NUM_KEYPOINTS = 17;

interface InitMessage {
  type: 'init';
  reqId: number;
}

interface InferMessage {
  type: 'infer';
  reqId: number;
  tensorBuffer: ArrayBuffer;
  srcW: number;
  srcH: number;
  scale: number;
  padX: number;
  padY: number;
  minScore: number;
}

type WorkerRequest = InitMessage | InferMessage;

interface RawKeypoint {
  x: number;
  y: number;
  nx: number;
  ny: number;
  conf: number;
}

interface RawBox {
  x: number;
  y: number;
  width: number;
  height: number;
  score: number;
  anchorNx: number;
  anchorNy: number;
  keypoints: RawKeypoint[];
}

let session: ort.InferenceSession | null = null;
let inputName = 'images';
let outputName = 'output0';

function boxIoU(a: RawBox, b: RawBox): number {
  const x1 = Math.max(a.x, b.x);
  const y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.width, b.x + b.width);
  const y2 = Math.min(a.y + a.height, b.y + b.height);
  const interW = Math.max(0, x2 - x1);
  const interH = Math.max(0, y2 - y1);
  const interArea = interW * interH;
  if (interArea <= 0) return 0;
  const areaA = Math.max(1, a.width * a.height);
  const areaB = Math.max(1, b.width * b.height);
  return interArea / Math.max(1, areaA + areaB - interArea);
}

function nms(boxes: RawBox[], iouThreshold = 0.45): RawBox[] {
  if (boxes.length <= 1) return boxes;
  boxes.sort((a, b) => b.score - a.score);
  const kept: RawBox[] = [];
  for (const cand of boxes) {
    let dup = false;
    for (const existing of kept) {
      if (boxIoU(cand, existing) >= iouThreshold) {
        dup = true;
        break;
      }
    }
    if (!dup) kept.push(cand);
  }
  return kept;
}

async function ensureSession(): Promise<{ loadTimeMs: number }> {
  if (session) return { loadTimeMs: 0 };
  const t0 = performance.now();
  ort.env.wasm.wasmPaths = ORT_WASM_PREFIX;
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.proxy = false;

  session = await ort.InferenceSession.create(YOLO_MODEL_URL, {
    executionProviders: ['wasm'],
    graphOptimizationLevel: 'all',
  });
  inputName = session.inputNames[0] ?? 'images';
  outputName = session.outputNames[0] ?? 'output0';
  return { loadTimeMs: Math.round(performance.now() - t0) };
}

function clamp01(v: number): number {
  return Math.min(0.995, Math.max(0.005, v));
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;
  try {
    if (msg.type === 'init') {
      const { loadTimeMs } = await ensureSession();
      self.postMessage({
        type: 'init_ok',
        reqId: msg.reqId,
        loadTimeMs,
        runtimeLabel: 'YOLOv8n-pose Web Worker (WASM SIMD)',
      });
      return;
    }

    if (msg.type === 'infer') {
      if (!session) {
        await ensureSession();
      }
      const inputData = new Float32Array(msg.tensorBuffer);
      const inputTensor = new ort.Tensor('float32', inputData, [
        1,
        3,
        YOLO_INPUT_SIZE,
        YOLO_INPUT_SIZE,
      ]);

      const outputs = await session!.run({ [inputName]: inputTensor });
      const outTensor = outputs[outputName];
      const boxes: RawBox[] = [];

      if (outTensor) {
        const data = outTensor.data as Float32Array;
        // YOLOv8-pose output shape: [1, 56, 3549]
        // Rows 0..3 = cx, cy, w, h; Row 4 = person conf; Rows 5..55 = 17 keypoints * (x, y, conf)
        const numAnchors = outTensor.dims[2] ?? 3549;
        const row1 = numAnchors;
        const row2 = numAnchors * 2;
        const row3 = numAnchors * 3;
        const rowScore = numAnchors * 4;

        for (let i = 0; i < numAnchors; i += 1) {
          const score = data[rowScore + i];
          if (score < msg.minScore) continue;

          const cx = data[i];
          const cy = data[row1 + i];
          const bw = data[row2 + i];
          const bh = data[row3 + i];

          const x1 = Math.max(0, (cx - bw * 0.5 - msg.padX) / msg.scale);
          const y1 = Math.max(0, (cy - bh * 0.5 - msg.padY) / msg.scale);
          const x2 = Math.min(msg.srcW, (cx + bw * 0.5 - msg.padX) / msg.scale);
          const y2 = Math.min(msg.srcH, (cy + bh * 0.5 - msg.padY) / msg.scale);
          const width = x2 - x1;
          const height = y2 - y1;
          if (width < 6 || height < 10) continue;

          // Decode all 17 COCO body keypoints
          const keypoints: RawKeypoint[] = new Array(NUM_KEYPOINTS);
          for (let k = 0; k < NUM_KEYPOINTS; k += 1) {
            const baseRow = 5 + k * 3;
            const rawKx = data[baseRow * numAnchors + i];
            const rawKy = data[(baseRow + 1) * numAnchors + i];
            const kConf = data[(baseRow + 2) * numAnchors + i];
            const kx = Math.min(msg.srcW, Math.max(0, (rawKx - msg.padX) / msg.scale));
            const ky = Math.min(msg.srcH, Math.max(0, (rawKy - msg.padY) / msg.scale));
            keypoints[k] = {
              x: kx,
              y: ky,
              nx: clamp01(kx / Math.max(1, msg.srcW)),
              ny: clamp01(ky / Math.max(1, msg.srcH)),
              conf: kConf,
            };
          }

          // Use detected ankles (k=15,16) for most realistic floor KDE heatmap anchor
          const lAnkle = keypoints[15];
          const rAnkle = keypoints[16];
          let anchorNx = clamp01((x1 + width * 0.5) / Math.max(1, msg.srcW));
          let anchorNy = clamp01((y1 + height * 0.85) / Math.max(1, msg.srcH));
          if (lAnkle.conf >= 0.3 && rAnkle.conf >= 0.3) {
            anchorNx = clamp01((lAnkle.nx + rAnkle.nx) * 0.5);
            anchorNy = clamp01((lAnkle.ny + rAnkle.ny) * 0.5);
          } else if (lAnkle.conf >= 0.3) {
            anchorNx = lAnkle.nx;
            anchorNy = lAnkle.ny;
          } else if (rAnkle.conf >= 0.3) {
            anchorNx = rAnkle.nx;
            anchorNy = rAnkle.ny;
          }

          boxes.push({
            x: x1,
            y: y1,
            width,
            height,
            score,
            anchorNx,
            anchorNy,
            keypoints,
          });
        }
      }

      self.postMessage({
        type: 'infer_ok',
        reqId: msg.reqId,
        boxes: nms(boxes, 0.45),
      });
    }
  } catch (err) {
    self.postMessage({
      type: 'error',
      reqId: msg.reqId,
      error: err instanceof Error ? err.message : String(err),
    });
  }
};
