import { prepare, type PrepareOptions } from "@/lib/ocr/preprocess";
import {
  createRecognizer,
  recognize,
  terminate,
  type EngineProgress,
} from "@/lib/ocr/engine";
import { scanDetail } from "@/lib/ocr/detail";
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
  pass: OcrResult["pass"];
  /** "weak" means even the best pass only produced guesswork. */
  quality: "ok" | "weak";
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

/**
 * Scores a pass by its lines, not its word count: noise arrives as one- and
 * two-word fragments, real text arrives as long lines with steady confidence.
 * A fragment-heavy pass therefore cannot beat a clean one on volume alone.
 */
function trustScore(result: OcrResult): number {
  if (result.lines.length === 0) return 0;
  const scores = result.lines.map((line) => {
    if (line.words.length === 0) return 0;
    const average =
      line.words.reduce((sum, word) => sum + word.confidence, 0) / line.words.length;
    const length = Math.min(1, line.words.length / 5);
    return (average / 100) * length;
  });
  const mean = scores.reduce((sum, score) => sum + score, 0) / scores.length;
  return mean * 100;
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
  let preview = first.canvas;
  let inverted = first.inverted;
  let best = await recognize(worker, first.canvas, "standard");
  let score = trustScore(best);
  let attempts = 1;

  if (score < 68 || best.words.length === 0) {
    input.onProgress("image", "First pass was weak, trying a contrast pass", 0.5);
    const second = prepare(input.image, { ...AGGRESSIVE, scale: input.pro ? 4 : 2 });
    const retry = await recognize(worker, second.canvas, "aggressive");
    attempts = 2;
    const retryScore = trustScore(retry);
    if (retryScore >= score) {
      best = retry;
      score = retryScore;
      preview = second.canvas;
      inverted = second.inverted;
    }
  }

  // Small or photographed text: the whole page never had enough pixels per
  // letter, so cut it up and blow the tiles up instead. Tiles come out of the
  // standard canvas, so word boxes already line up with that preview.
  if (score < 60) {
    input.onProgress("image", "Text is small — re-reading it in detail tiles", 0.55);
    const detail = await scanDetail(first.canvas, worker, (done, total) => {
      input.onProgress(
        "image",
        `Detail scan ${done} of ${total}`,
        0.55 + (done / total) * 0.35,
      );
    });
    attempts = 3;
    const detailScore = trustScore(detail);
    if (detailScore >= score) {
      best = detail;
      score = detailScore;
      preview = first.canvas;
      inverted = first.inverted;
    }
  }

  return {
    result: best,
    previewUrl: preview.toDataURL("image/jpeg", 0.9),
    width: preview.width,
    height: preview.height,
    inverted,
    attempts,
    pass: best.pass,
    quality: score >= 60 ? "ok" : "weak",
  };
}
