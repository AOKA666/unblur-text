import { cutDetailTile } from "@/lib/ocr/preprocess";
import { recognize, type TesseractWorker } from "@/lib/ocr/engine";
import type { Line, OcrResult, Word } from "@/lib/ocr/types";

/* A whole page photographed at 900 px gives each letter ~6 px of height. Scaling
   the page up does not create pixels, so Tesseract still sees mush. What does
   work: cut the page into overlapping tiles and blow each tile up to ~2000 px —
   the same pixels, but each glyph is now big enough for the LSTM to read.

   Tiles overlap, so the same line comes back two or three times with slightly
   different spellings; near-duplicates are dropped and the strongest copy kept. */

const COLS = 3;
const ROWS = 3;
const OVERLAP = 0.12;
const TILE_TARGET_WIDTH = 2000;
const MAX_TILES = 9;

function normalise(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

function tokens(text: string) {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

function meanConfidence(words: Word[]) {
  if (words.length === 0) return 0;
  return words.reduce((sum, word) => sum + word.confidence, 0) / words.length;
}

/** Jaccard on word tokens: catches the same line read twice with small differences. */
function similarity(a: Line, b: Line) {
  const left = new Set(tokens(a.text));
  const right = new Set(tokens(b.text));
  if (left.size === 0 || right.size === 0) return 0;
  let shared = 0;
  for (const token of left) if (right.has(token)) shared++;
  return shared / (left.size + right.size - shared);
}

function readable(line: Line) {
  const text = line.text;
  if (!text) return false;
  const letters = (text.match(/[a-z]/gi) || []).length;
  const share = letters / Math.max(1, text.replace(/\s+/g, "").length);
  const confidence = meanConfidence(line.words);
  if (text.trim().length <= 1) return false;
  if (confidence < 45) return false;
  if (share < 0.5 && confidence < 75) return false;
  // One- and two-word lines are almost always tile-edge fragments or noise.
  if (line.words.length < 3 && confidence < 80) return false;
  return true;
}

/** Two columns when line starts leave a wide empty gutter; otherwise one flow. */
function orderLines(lines: Line[], pageWidth: number): Line[] {
  const byY = (a: Line, b: Line) => (a.words[0]?.bbox.y0 ?? 0) - (b.words[0]?.bbox.y0 ?? 0);
  if (lines.length < 4) return [...lines].sort(byY);

  const starts = lines
    .map((line) => lines.length && line.words[0] ? line.words[0].bbox.x0 : 0)
    .sort((a, b) => a - b);

  let split = -1;
  let widest = 0;
  for (let i = 1; i < starts.length; i++) {
    const gap = starts[i] - starts[i - 1];
    if (gap > widest) {
      widest = gap;
      split = (starts[i] + starts[i - 1]) / 2;
    }
  }

  const twoColumns = widest > pageWidth * 0.18;
  if (!twoColumns) {
    // Row-major: things on the same visual line stay together.
    return [...lines].sort((a, b) => {
      const dy = byY(a, b);
      return Math.abs(dy) > 10 ? dy : (a.words[0]?.bbox.x0 ?? 0) - (b.words[0]?.bbox.x0 ?? 0);
    });
  }

  const left = lines.filter((line) => (line.words[0]?.bbox.x0 ?? 0) <= split);
  const right = lines.filter((line) => (line.words[0]?.bbox.x0 ?? 0) > split);
  return [...left.sort(byY), ...right.sort(byY)];
}

export type DetailScanResult = OcrResult & {
  /** How many tiles actually came back with words. */
  tiles: number;
};

export async function scanDetail(
  prepared: HTMLCanvasElement,
  worker: TesseractWorker,
  onTile?: (done: number, total: number) => void,
): Promise<DetailScanResult> {
  const width = prepared.width;
  const height = prepared.height;
  const tileWidth = Math.ceil(width / COLS);
  const tileHeight = Math.ceil(height / ROWS);
  const padX = Math.round(tileWidth * OVERLAP);
  const padY = Math.round(tileHeight * OVERLAP);

  const lines: Line[] = [];
  const seen = new Set<string>();
  let tiles = 0;

  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      if ((row * COLS + col) >= MAX_TILES) break;

      const originX = Math.max(0, col * tileWidth - padX);
      const originY = Math.max(0, row * tileHeight - padY);
      const w = Math.min(width - originX, tileWidth + padX * 2);
      const h = Math.min(height - originY, tileHeight + padY * 2);

      const tile = cutDetailTile(prepared, originX, originY, w, h, TILE_TARGET_WIDTH);
      const result = await recognize(worker, tile.canvas, "detail");

      if (result.words.length > 0) tiles++;

      for (const line of result.lines) {
        const key = normalise(line.text);
        if (!key || seen.has(key)) continue;
        seen.add(key);

        const mapped: Word[] = line.words.map((word) => ({
          index: 0,
          text: word.text,
          confidence: word.confidence,
          bbox: {
            x0: word.bbox.x0 / tile.zoom + tile.originX,
            y0: word.bbox.y0 / tile.zoom + tile.originY,
            x1: word.bbox.x1 / tile.zoom + tile.originX,
            y1: word.bbox.y1 / tile.zoom + tile.originY,
          },
        }));
        lines.push({ text: line.text, words: mapped });
      }

      onTile?.(row * COLS + col + 1, MAX_TILES);
    }
  }

  // Collapse near-duplicates, keeping the copy the reader was most sure about.
  const kept: Line[] = [];
  for (const line of lines) {
    const twin = kept.findIndex((other) => similarity(other, line) >= 0.6);
    if (twin === -1) {
      kept.push(line);
      continue;
    }
    if (meanConfidence(line.words) > meanConfidence(kept[twin].words)) kept[twin] = line;
  }

  const readableLines = kept.filter(readable);
  // No fallback to the raw list: if nothing survived the filter the detail pass
  // learned nothing, and its score should say so instead of flooding the panel.
  const useable = readableLines;

  const ordered = orderLines(useable, width).map((line, lineIndex) => ({
    text: line.text,
    words: line.words.map((word, index) => ({ ...word, index: lineIndex * 1000 + index })),
  }));

  const allWords = ordered.flatMap((line) => line.words);
  const confidence = meanConfidence(allWords);

  return {
    text: ordered.map((line) => line.text).join("\n"),
    confidence,
    lines: ordered,
    words: allWords,
    pass: "detail",
    tiles,
  };
}
