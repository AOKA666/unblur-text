import { prepare, type PrepareOptions } from "@/lib/ocr/preprocess";
import {
  createRecognizer,
  recognize,
  terminate,
  type EngineProgress,
} from "@/lib/ocr/engine";
import { scanDetail } from "@/lib/ocr/detail";
import { scanPaddle } from "@/lib/ocr/paddle";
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
  // "weak" means even the best pass only produced guesswork.
  quality: "ok" | "weak";
  /** Measured line height in the upload's own pixels, and the upload size. */
  lineHeight: number;
  sourceWidth: number;
  sourceHeight: number;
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

  // "Weak" means two things at once: the pass scored badly AND a real share of
  // its words are guesses. A short receipt can score low on line length while
  // every word is right, and that should not be called unreadable.
  const guessShare = (result: OcrResult) =>
    result.words.length === 0
      ? 1
      : result.words.filter((word) => word.confidence < 55).length / result.words.length;
  let weak = score < 60 && guessShare(best) > 0.25;

  // Photographed pages beat Tesseract outright: it has no line detector, so a
  // tilted page with shading arrives as word-shaped noise. PaddleOCR is a
  // detector plus a camera-trained recogniser, so it gets the last word — and
  // its 30 MB only downloads when a scan actually reaches this point.
  if (weak) {
    input.onProgress("engine", "Loading the strong OCR engine", 0.6);
    const paddle = await scanPaddle(input.image, input.onProgress);
    attempts += 1;
    const paddleScore = trustScore(paddle);
    if (paddleScore > score) {
      best = paddle;
      score = paddleScore;
      weak = paddleScore < 60 && guessShare(paddle) > 0.25;
      const plain = prepare(input.image, {
        scale: 1,
        sharpen: 0,
        contrast: 1,
        binarize: false,
      });
      preview = plain.canvas;
      inverted = plain.inverted;
    }
  }

  // How tall a text line really is in the upload: the honest way to explain a
  // weak result, and the number a user can compare against a re-shot photo.
  const previewScale = preview.width / input.image.naturalWidth || 1;
  const lineHeights = best.lines
    .map((line) => {
      if (line.words.length === 0) return 0;
      const total = line.words.reduce(
        (sum, word) => sum + (word.bbox.y1 - word.bbox.y0),
        0,
      );
      return total / line.words.length;
    })
    .filter((height) => height > 0)
    .sort((a, b) => a - b);
  const medianHeight = lineHeights.length
    ? lineHeights[Math.floor(lineHeights.length / 2)]
    : 0;

  return {
    result: best,
    previewUrl: preview.toDataURL("image/jpeg", 0.9),
    width: preview.width,
    height: preview.height,
    inverted,
    attempts,
    pass: best.pass,
    quality: weak ? "weak" : "ok",
    lineHeight: Math.round(medianHeight / previewScale),
    sourceWidth: input.image.naturalWidth,
    sourceHeight: input.image.naturalHeight,
  };
}




