import { prepare, type PrepareOptions } from "@/lib/ocr/preprocess";
import {
  createRecognizer,
  recognize,
  terminate,
  type EngineProgress,
} from "@/lib/ocr/engine";
import type { OcrResult } from "@/lib/ocr/types";

export type ScanInput = {
  image: HTMLImageElement;
  pro: boolean;
  onProgress: EngineProgress;
};

export type ScanOutput = {
  result: OcrResult;
  previewUrl: string;
  width: number;
  height: number;
  inverted: boolean;
  attempts: number;
};

const STANDARD: PrepareOptions = {
  scale: 2,
  sharpen: 0.6,
  contrast: 1.15,
  binarize: false,
};

const AGGRESSIVE: PrepareOptions = {
  scale: 2,
  sharpen: 0.35,
  contrast: 1.0,
  binarize: true,
};

function averageConfidence(result: OcrResult): number {
  if (result.words.length === 0) return result.confidence;
  const total = result.words.reduce((sum, word) => sum + word.confidence, 0);
  return total / result.words.length;
}

let sharedWorker: Awaited<ReturnType<typeof createRecognizer>> | null = null;

export async function getWorker(onProgress: EngineProgress) {
  if (!sharedWorker) {
    sharedWorker = await createRecognizer(onProgress);
  }
  return sharedWorker;
}

export async function disposeWorker() {
  await terminate(sharedWorker);
  sharedWorker = null;
}

export async function scanImage(input: ScanInput): Promise<ScanOutput> {
  const worker = await getWorker(input.onProgress);

  const standardOptions: PrepareOptions = input.pro
    ? { ...STANDARD, scale: 4 }
    : STANDARD;

  const first = prepare(input.image, standardOptions);
  let best = await recognize(worker, first.canvas, "standard");
  let attempts = 1;
  let used = first;

  const score = averageConfidence(best);
  const weak = score < 68 || best.words.length === 0;

  if (weak) {
    input.onProgress("image", "First pass was weak, trying a contrast pass", 0.5);
    const second = prepare(input.image, { ...AGGRESSIVE, scale: input.pro ? 4 : 2 });
    const retry = await recognize(worker, second.canvas, "aggressive");
    attempts = 2;
    if (averageConfidence(retry) >= score) {
      best = retry;
      used = second;
    }
  }

  return {
    result: best,
    previewUrl: used.canvas.toDataURL("image/jpeg", 0.9),
    width: used.width,
    height: used.height,
    inverted: used.inverted,
    attempts,
  };
}
