import type { EngineProgress } from "@/lib/ocr/engine";
import type { OcrResult } from "@/lib/ocr/types";

/**
 * PP-OCRv4 (PaddleOCR) running locally in the browser through ONNX Runtime Web.
 *
 * This is the fallback engine: Tesseract stays the default because it is small
 * and fast, but photographed or low-resolution text needs a detector that finds
 * lines first and a recogniser trained on camera captures. Both ONNX models and
 * the runtime are served from /ocr and only downloaded when a scan actually
 * needs them, so the first paint of the app is unaffected.
 */

type OrtTensor = { data: Float32Array; dims: number[] };
type OrtSession = {
  run: (feeds: Record<string, unknown>) => Promise<Record<string, OrtTensor>>;
};
type Ort = {
  env: { wasm: { wasmPaths: string; numThreads: number } };
  InferenceSession: { create: (url: string, options: unknown) => Promise<OrtSession> };
  Tensor: new (type: string, data: Float32Array, dims: number[]) => unknown;
};

const ORT_URL = "/ocr/ort.wasm.min.js";
const DET_URL = "/ocr/det.onnx";
const REC_URL = "/ocr/rec.onnx";
const KEYS_URL = "/ocr/keys.txt";

/** detection input cap, and how far small images get upscaled before it runs */
const DET_LIMIT = 1920;
const DET_UPSCALE_MAX = 2.5;
const PREPARE_TARGET = 1920;
const REC_HEIGHT = 48;
const REC_WIDTH_MAX = 1600;

type Sessions = { det: OrtSession; rec: OrtSession; chars: string[] };

let ortPromise: Promise<Ort> | null = null;
let sessionsPromise: Promise<Sessions> | null = null;

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`);
    if (existing?.dataset.loaded === "1") return resolve();
    const script = existing ?? document.createElement("script");
    script.src = src;
    script.async = true;
    script.addEventListener("load", () => {
      script.dataset.loaded = "1";
      resolve();
    });
    script.addEventListener("error", () => reject(new Error(`Failed to load ${src}`)));
    if (!existing) document.head.appendChild(script);
  });
}

async function getOrt(): Promise<Ort> {
  if (!ortPromise) {
    ortPromise = (async () => {
      await loadScript(ORT_URL);
      const runtime = (window as unknown as { ort?: Ort }).ort;
      if (!runtime) throw new Error("onnxruntime-web did not expose a global");
      runtime.env.wasm.wasmPaths = "/ocr/";
      runtime.env.wasm.numThreads = 1;
      return runtime;
    })();
  }
  return ortPromise;
}

async function getSessions(onProgress?: EngineProgress): Promise<Sessions> {
  if (!sessionsPromise) {
    sessionsPromise = (async () => {
      const ort = await getOrt();
      onProgress?.("engine", "Downloading the strong OCR engine (first run only)", 0.15);
      const [keysText, det, rec] = await Promise.all([
        fetch(KEYS_URL).then((response) => response.text()),
        ort.InferenceSession.create(DET_URL, { executionProviders: ["wasm"] }),
        ort.InferenceSession.create(REC_URL, { executionProviders: ["wasm"] }),
      ]);
      const keys = keysText.split(/\r?\n/).filter((line) => line.length > 0);
      // class 0 is the CTC blank, then one class per key, then a space
      const chars = ["", ...keys, " "];
      return { det, rec, chars };
    })().catch((error) => {
      sessionsPromise = null;
      throw error;
    });
  }
  return sessionsPromise;
}

/** True once the models are in cache, so callers can skip the download prompt. */
export function paddleReady(): boolean {
  return sessionsPromise !== null;
}

function makeCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

/**
 * Small photos have fewer pixels per letter than the models expect, so they are
 * upscaled with a mild contrast lift before anything else looks at them.
 */
function prepare(image: HTMLImageElement) {
  const maxSide = Math.max(image.naturalWidth, image.naturalHeight);
  const scale = Math.min(DET_UPSCALE_MAX, Math.max(1, PREPARE_TARGET / maxSide));
  const canvas = makeCanvas(
    Math.round(image.naturalWidth * scale),
    Math.round(image.naturalHeight * scale),
  );
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("2d canvas unavailable");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.filter = "none";
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  ctx.filter = "none";
  return { canvas, scale };
}

function detectionSize(width: number, height: number) {
  const ratio = Math.min(DET_LIMIT / Math.max(width, height), 1);
  return {
    width: Math.max(32, Math.round((width * ratio) / 32) * 32),
    height: Math.max(32, Math.round((height * ratio) / 32) * 32),
  };
}

type Box = { x0: number; y0: number; x1: number; y1: number };

async function detect(sessions: Sessions, source: HTMLCanvasElement) {
  const size = detectionSize(source.width, source.height);
  const small = makeCanvas(size.width, size.height);
  const ctx = small.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("2d canvas unavailable");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, size.width, size.height);
  const pixels = ctx.getImageData(0, 0, size.width, size.height).data;

  const mean = [0.485, 0.456, 0.406];
  const std = [0.229, 0.224, 0.225];
  const plane = size.width * size.height;
  const input = new Float32Array(plane * 3);
  for (let i = 0; i < plane; i++) {
    for (let c = 0; c < 3; c++) {
      input[c * plane + i] = (pixels[i * 4 + c] / 255 - mean[c]) / std[c];
    }
  }

  const ort = await getOrt();
  const output = await sessions.det.run({
    x: new ort.Tensor("float32", input, [1, 3, size.height, size.width]),
  });
  const tensor = output[Object.keys(output)[0]];
  const dims = tensor.dims;
  const mapW = dims[dims.length - 1];
  const mapH = dims[dims.length - 2];
  const data = tensor.data;

  const mask = new Uint8Array(mapW * mapH);
  for (let i = 0; i < mask.length; i++) mask[i] = data[i] > 0.3 ? 1 : 0;

  const seen = new Uint8Array(mapW * mapH);
  const boxes: Box[] = [];
  const stack: number[] = [];
  for (let y = 0; y < mapH; y++) {
    for (let x = 0; x < mapW; x++) {
      const at = y * mapW + x;
      if (!mask[at] || seen[at]) continue;
      stack.length = 0;
      stack.push(at);
      seen[at] = 1;
      let x0 = x;
      let x1 = x;
      let y0 = y;
      let y1 = y;
      let count = 0;
      let prob = 0;
      while (stack.length) {
        const p = stack.pop() as number;
        const px = p % mapW;
        const py = (p - px) / mapW;
        count++;
        prob += data[p];
        if (px < x0) x0 = px;
        if (px > x1) x1 = px;
        if (py < y0) y0 = py;
        if (py > y1) y1 = py;
        for (const n of [p - 1, p + 1, p - mapW, p + mapW]) {
          if (n < 0 || n >= mask.length) continue;
          const nx = n % mapW;
          if (Math.abs(nx - px) > 1) continue;
          if (!mask[n] || seen[n]) continue;
          seen[n] = 1;
          stack.push(n);
        }
      }
      const bw = x1 - x0 + 1;
      const bh = y1 - y0 + 1;
      if (bw < 2 || bh < 2) continue;
      if (prob / count < 0.4) continue;
      if (bw / bh > 30) continue;
      const offset = (bw * bh * 1.6) / (2 * (bw + bh));
      boxes.push({ x0: x0 - offset, y0: y0 - offset, x1: x1 + offset, y1: y1 + offset });
    }
  }

  const sx = source.width / mapW;
  const sy = source.height / mapH;
  return boxes
    .map((box) => ({
      x0: Math.max(0, Math.floor(box.x0 * sx)),
      y0: Math.max(0, Math.floor(box.y0 * sy)),
      x1: Math.min(source.width, Math.ceil(box.x1 * sx)),
      y1: Math.min(source.height, Math.ceil(box.y1 * sy)),
    }))
    .filter((box) => box.x1 - box.x0 > 10 && box.y1 - box.y0 > 8)
    .sort((a, b) => {
      const midA = (a.y0 + a.y1) / 2;
      const midB = (b.y0 + b.y1) / 2;
      if (Math.abs(midA - midB) > (a.y1 - a.y0) * 0.6) return midA - midB;
      return a.x0 - b.x0;
    });
}

async function readLine(sessions: Sessions, source: HTMLCanvasElement, box: Box) {
  const w = box.x1 - box.x0;
  const h = box.y1 - box.y0;
  const width = Math.min(REC_WIDTH_MAX, Math.max(8, Math.round((w / h) * REC_HEIGHT)));
  const crop = makeCanvas(width, REC_HEIGHT);
  const ctx = crop.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("2d canvas unavailable");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, width, REC_HEIGHT);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, box.x0, box.y0, w, h, 0, 0, width, REC_HEIGHT);
  const pixels = ctx.getImageData(0, 0, width, REC_HEIGHT).data;

  const plane = width * REC_HEIGHT;
  const input = new Float32Array(plane * 3);
  for (let i = 0; i < plane; i++) {
    // the recognition model was trained on BGR
    for (let c = 0; c < 3; c++) {
      input[c * plane + i] = (pixels[i * 4 + (2 - c)] / 255 - 0.5) / 0.5;
    }
  }

  const ort = await getOrt();
  const output = await sessions.rec.run({
    x: new ort.Tensor("float32", input, [1, 3, REC_HEIGHT, width]),
  });
  const tensor = output[Object.keys(output)[0]];
  const [, steps, classes] = tensor.dims;
  const data = tensor.data;

  let text = "";
  let sum = 0;
  let count = 0;
  let last = 0;
  for (let t = 0; t < steps; t++) {
    let best = 0;
    let bestScore = -Infinity;
    for (let c = 0; c < classes; c++) {
      const value = data[t * classes + c];
      if (value > bestScore) {
        bestScore = value;
        best = c;
      }
    }
    if (best !== 0 && best !== last && best < sessions.chars.length) {
      text += sessions.chars[best];
      sum += bestScore;
      count++;
    }
    last = best;
  }
  return {
    text: text.replace(/\s+/g, " ").trim(),
    confidence: count ? (sum / count) * 100 : 0,
  };
}

/**
 * Splits a line into words so the reader can mark uncertain ones. The engine
 * returns line boxes, not per-word boxes, so each word gets its proportional
 * slice of the line box.
 */
function toLine(box: Box, text: string, confidence: number, index: number) {
  const parts = text.split(" ").filter(Boolean);
  const total = parts.reduce((sum, part) => sum + part.length, 0) || 1;
  let offset = 0;
  const words = parts.map((part, i) => {
    const start = offset / total;
    const end = (offset + part.length) / total;
    offset += part.length + 1;
    const x0 = Math.round(box.x0 + (box.x1 - box.x0) * start);
    const x1 = Math.round(box.x0 + (box.x1 - box.x0) * end);
    return {
      index: index * 100 + i,
      text: part,
      confidence,
      bbox: { x0, y0: box.y0, x1, y1: box.y1 },
    };
  });
  return { text, words };
}

export async function scanPaddle(
  image: HTMLImageElement,
  onProgress: EngineProgress,
): Promise<OcrResult> {
  const sessions = await getSessions(onProgress);
  onProgress("image", "Finding the text lines", 0.35);
  const { canvas, scale } = prepare(image);
  const boxes = await detect(sessions, canvas);

  const lines: OcrResult["lines"] = [];
  for (let i = 0; i < boxes.length; i++) {
    const box = boxes[i];
    const line = await readLine(sessions, canvas, box);
    onProgress(
      "image",
      `Reading line ${i + 1} of ${boxes.length}`,
      0.4 + ((i + 1) / Math.max(1, boxes.length)) * 0.55,
    );
    if (!line.text) continue;
    const mapped: Box = {
      x0: Math.round(box.x0 / scale),
      y0: Math.round(box.y0 / scale),
      x1: Math.round(box.x1 / scale),
      y1: Math.round(box.y1 / scale),
    };
    lines.push(toLine(mapped, line.text, line.confidence, lines.length));
  }

  const words = lines.flatMap((line) => line.words);
  const confidence = words.length
    ? words.reduce((sum, word) => sum + word.confidence, 0) / words.length
    : 0;

  return {
    text: lines.map((line) => line.text).join("\n"),
    confidence,
    lines,
    words,
    pass: "paddle",
  };
}




