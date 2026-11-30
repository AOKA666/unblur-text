import type { Line, OcrResult, Word } from "@/lib/ocr/types";

/* The engine is loaded as a plain script from our own origin (public/tesseract),
   so the OCR work stays inside the browser tab. If the assets are missing the
   loader surfaces a clear error instead of hanging. */

type TesseractGlobal = {
  createWorker: (
    lang: string,
    oem?: number,
    options?: Record<string, unknown>,
  ) => Promise<TesseractWorker>;
};

export type TesseractWorker = {
  recognize: (
    image: HTMLCanvasElement | string,
    options?: Record<string, unknown>,
    output?: Record<string, unknown>,
  ) => Promise<{ data: RecognizedData }>;
  terminate: () => Promise<unknown>;
  setParameters: (params: Record<string, string>) => Promise<unknown>;
};

type RecognizedData = {
  text?: string;
  confidence?: number;
  blocks?: unknown[] | null;
  words?: unknown[] | null;
};

declare global {
  interface Window {
    Tesseract?: TesseractGlobal;
  }
}

const ASSET_BASE = (process.env.NEXT_PUBLIC_OCR_ASSET_BASE || "/tesseract").replace(/\/$/, "");

export type EngineProgress = (stage: "engine" | "image", message: string, ratio: number) => void;

let enginePromise: Promise<TesseractGlobal> | null = null;

function loadEngine(): Promise<TesseractGlobal> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("The engine only runs in the browser."));
  }
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  if (enginePromise) return enginePromise;

  enginePromise = new Promise<TesseractGlobal>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `${ASSET_BASE}/tesseract.min.js`;
    script.async = true;
    script.onload = () => {
      if (window.Tesseract) resolve(window.Tesseract);
      else reject(new Error("The OCR engine loaded but did not initialise."));
    };
    script.onerror = () => {
      enginePromise = null;
      reject(new Error("The OCR engine could not be loaded. Check your connection and reload."));
    };
    document.head.appendChild(script);
  });

  return enginePromise;
}

export async function createRecognizer(onProgress: EngineProgress): Promise<TesseractWorker> {
  const Tesseract = await loadEngine();
  onProgress("engine", "Starting the local OCR engine", 0.05);

  const worker = await Tesseract.createWorker("eng", 1, {
    workerPath: `${ASSET_BASE}/worker.min.js`,
    corePath: `${ASSET_BASE}/core`,
    langPath: `${ASSET_BASE}/lang-data`,
    logger: (message: { status?: string; progress?: number }) => {
      const ratio = typeof message.progress === "number" ? message.progress : 0;
      const status = message.status || "working";
      const label =
        status === "recognizing text"
          ? "Reading the characters"
          : status === "loading tesseract core"
            ? "Loading the engine core"
            : status === "loading language traineddata"
              ? "Loading the English model"
              : status === "initializing api"
                ? "Setting up the reader"
                : status;
      onProgress("image", label, Math.min(0.98, 0.1 + ratio * 0.9));
    },
    errorHandler: (error: unknown) => {
      // eslint-disable-next-line no-console
      console.warn("[ocr]", error);
    },
  });

  await worker.setParameters({
    tessedit_pageseg_mode: "6",
    preserve_interword_spaces: "1",
  });

  return worker;
}

function toBox(value: unknown): Word["bbox"] | null {
  if (!value || typeof value !== "object") return null;
  const box = value as Record<string, unknown>;
  const x0 = Number(box.x0);
  const y0 = Number(box.y0);
  const x1 = Number(box.x1);
  const y1 = Number(box.y1);
  if ([x0, y0, x1, y1].some((n) => !Number.isFinite(n))) return null;
  return { x0, y0, x1, y1 };
}

function parse(data: RecognizedData, pass: OcrResult["pass"]): OcrResult {
  const lines: Line[] = [];
  let counter = 0;
  const allWords: Word[] = [];

  const collectWords = (raw: unknown[] | null | undefined): Word[] => {
    if (!raw) return [];
    const words: Word[] = [];
    for (const entry of raw) {
      const record = entry as Record<string, unknown>;
      const text = String(record.text ?? "").trim();
      const bbox = toBox(record.bbox);
      if (!text || !bbox) continue;
      const word: Word = {
        index: counter++,
        text,
        confidence: Number(record.confidence ?? 0),
        bbox,
      };
      words.push(word);
      allWords.push(word);
    }
    return words;
  };

  if (Array.isArray(data.blocks) && data.blocks.length > 0) {
    for (const block of data.blocks) {
      const blockRecord = block as Record<string, unknown>;
      const paragraphs = (blockRecord.paragraphs as unknown[]) || [];
      for (const paragraph of paragraphs) {
        const paragraphRecord = paragraph as Record<string, unknown>;
        const rawLines = (paragraphRecord.lines as unknown[]) || [];
        for (const line of rawLines) {
          const lineRecord = line as Record<string, unknown>;
          const words = collectWords(lineRecord.words as unknown[]);
          const text = String(lineRecord.text ?? "").trim();
          if (text) lines.push({ text, words });
        }
      }
    }
  }

  if (lines.length === 0) {
    const fallback = collectWords(data.words);
    const sourceText = String(data.text ?? "");
    const rows = sourceText.split(/\r?\n/).filter((row) => row.trim().length > 0);
    if (rows.length > 0) {
      for (const row of rows) lines.push({ text: row.trim(), words: [] });
    } else if (fallback.length > 0) {
      lines.push({ text: fallback.map((word) => word.text).join(" "), words: fallback });
    }
  }

  return {
    text: lines.map((line) => line.text).join("\n"),
    confidence: Number(data.confidence ?? 0),
    lines,
    words: allWords,
    pass,
  };
}

export async function recognize(
  worker: TesseractWorker,
  canvas: HTMLCanvasElement,
  pass: OcrResult["pass"],
): Promise<OcrResult> {
  const { data } = await worker.recognize(
    canvas,
    {},
    { blocks: true, text: true, hocr: false, tsv: false, pdf: false },
  );
  return parse(data, pass);
}

export async function terminate(worker: TesseractWorker | null) {
  if (!worker) return;
  try {
    await worker.terminate();
  } catch {
    // The tab is closing anyway.
  }
}
