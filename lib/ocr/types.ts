export type Word = {
  index: number;
  text: string;
  confidence: number;
  bbox: { x0: number; y0: number; x1: number; y1: number };
};

export type Line = {
  text: string;
  words: Word[];
};

export type OcrResult = {
  text: string;
  confidence: number;
  lines: Line[];
  words: Word[];
  /** Which cleanup pass produced this result. */
  pass: "standard" | "aggressive" | "detail" | "paddle";
};

export type ConfidenceBand = "solid" | "check" | "guess";

export function bandFor(confidence: number): ConfidenceBand {
  if (confidence >= 80) return "solid";
  if (confidence >= 55) return "check";
  return "guess";
}

export function countUncertain(result: OcrResult): number {
  return result.words.filter((word) => bandFor(word.confidence) !== "solid").length;
}
