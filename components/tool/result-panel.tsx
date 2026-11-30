"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Check, Copy, Download, FileText, Lock, RefreshCw, ScanEye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { bandFor, countUncertain, type OcrResult, type Word } from "@/lib/ocr/types";
import type { ScanOutput } from "@/lib/ocr/scan";
import { cn } from "@/lib/utils";

type Props = {
  scan: ScanOutput;
  originalUrl?: string;
  fileName: string;
  pro: boolean;
  left: number;
  onReset: () => void;
};

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5_000);
}

function baseName(name: string) {
  const stripped = name.replace(/\.[^.]+$/, "");
  return (stripped || "unblurred-text").replace(/[^\w\-]+/g, "-").slice(0, 40);
}

const bandClasses: Record<string, string> = {
  solid: "",
  check: "bg-mark/70 rounded-[3px] px-[1px]",
  guess: "bg-mark-strong/80 rounded-[3px] px-[1px] underline decoration-signal/70 decoration-2 underline-offset-2",
};

export function ResultPanel({ scan, originalUrl, fileName, pro, left, onReset }: Props) {
  const { result, previewUrl, width, height, pass, quality, lineHeight, sourceWidth, sourceHeight } =
    scan;
  const [selected, setSelected] = useState<number | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [view, setView] = useState<"clean" | "original">("clean");
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [zoomed, setZoomed] = useState(false);

  const hasOriginal = Boolean(originalUrl);
  const shownUrl = view === "original" && originalUrl ? originalUrl : previewUrl;

  useEffect(() => {
    if (!zoomed) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setZoomed(false);
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [zoomed]);

  const uncertain = useMemo(() => countUncertain(result), [result]);
  const hasText = result.text.trim().length > 0;

  const selectedWord: Word | null = useMemo(() => {
    if (selected === null) return null;
    return result.words.find((word) => word.index === selected) || null;
  }, [result.words, selected]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(result.text);
    } catch {
      const area = document.createElement("textarea");
      area.value = result.text;
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1_800);
  };

  const exportTxt = () => {
    download(
      new Blob([result.text], { type: "text/plain;charset=utf-8" }),
      `${baseName(fileName)}.txt`,
    );
  };

  const exportJpg = () => {
    const anchor = document.createElement("a");
    anchor.href = previewUrl;
    anchor.download = `${baseName(fileName)}-clean.jpg`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  };

  const exportDocx = async () => {
    if (!pro) return;
    setExporting(true);
    try {
      const { Document, Packer, Paragraph, TextRun } = await import("docx");
      const paragraphs = result.lines.map(
        (line) =>
          new Paragraph({
            children: [new TextRun({ text: line.text, size: 22, font: "Calibri" })],
            spacing: { after: 80 },
          }),
      );
      const doc = new Document({ sections: [{ properties: {}, children: paragraphs }] });
      const blob = await Packer.toBlob(doc);
      download(blob, `${baseName(fileName)}.docx`);
    } catch {
      // Keep the text panel usable even if the writer fails.
      exportTxt();
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <div className="animate-rise overflow-hidden rounded-2xl border border-line bg-white shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="grid h-6 w-6 place-items-center rounded-full bg-ink/5">
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <span className="truncate text-[13px] font-medium">{fileName || "image"}</span>
          <span className="text-[11px] text-muted">
            {pass === "paddle"
            ? "strong engine"
            : pass === "detail"
              ? "detail scan"
              : pass === "aggressive"
                ? "contrast pass"
                : "one pass"}{" "}
          · {width}×{height}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "inline-flex h-7 items-center rounded-full px-2.5 text-[11px] font-medium",
              uncertain > 0 ? "bg-mark/50 text-ink" : "bg-ink/5 text-muted",
            )}
          >
            {uncertain > 0 ? `${uncertain} word${uncertain === 1 ? "" : "s"} to check` : "No flagged words"}
          </span>
          <Button variant="ghost" size="sm" onClick={onReset}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            New image
          </Button>
        </div>
      </div>

      {quality === "weak" ? (
        <div className="border-b border-line bg-mark/30 px-4 py-2.5 text-[11.5px] leading-relaxed">
          <span className="font-medium">Not enough resolution to read this reliably.</span>{" "}
          {lineHeight > 0 ? (
            <>
              Each line of text is about {lineHeight} px tall in your {sourceWidth}×{sourceHeight}{" "}
              upload; recognisers need roughly 20 px.{" "}
            </>
          ) : null}
          Crop one paragraph so the text fills the frame, or re-shoot closer — that is what
          fixes this for most images.
        </div>
      ) : null}

      <div className="grid gap-0 md:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)]">
        <div className="border-b border-line bg-paper/40 p-3 md:border-b-0 md:border-r">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11.5px] font-medium text-ink">
              {view === "clean" ? "Cleaned copy — the pass the reader worked from" : "Your original, untouched"}
            </span>
            {hasOriginal ? (
              <div className="inline-flex overflow-hidden rounded-full border border-line bg-white">
                {(
                  [
                    ["original", "Original"],
                    ["clean", "Cleaned"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setView(key)}
                    className={cn(
                      "h-6 px-2.5 text-[11px] transition-colors",
                      view === key ? "bg-ink text-paper" : "text-muted hover:text-ink",
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          <div
            role="button"
            tabIndex={0}
            onClick={() => setZoomed(true)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") setZoomed(true);
            }}
            className="relative mx-auto w-fit max-w-full cursor-zoom-in overflow-hidden rounded-lg border border-line bg-paper"
            title={view === "clean" ? "Open the cleaned image at full size" : "Open your original at full size"}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={shownUrl}
              alt={
                view === "clean"
                  ? "Cleaned copy of the uploaded image"
                  : "The original image as uploaded"
              }
              className="block h-auto max-h-[52vh] w-auto max-w-full md:max-h-[620px]"
            />
            {view === "clean" ? (
              <svg
                viewBox={`0 0 ${width} ${height}`}
                className="pointer-events-none absolute inset-0 h-full w-full"
                aria-hidden="true"
              >
                {result.words.map((word) => {
                  const band = bandFor(word.confidence);
                  if (!showAll && band === "solid") return null;
                  const isSelected = word.index === selected;
                  return (
                    <rect
                      key={word.index}
                      x={word.bbox.x0}
                      y={word.bbox.y0}
                      width={Math.max(1, word.bbox.x1 - word.bbox.x0)}
                      height={Math.max(1, word.bbox.y1 - word.bbox.y0)}
                      rx={2}
                      fill={isSelected ? "rgba(210,65,11,0.22)" : band === "guess" ? "rgba(210,65,11,0.09)" : "transparent"}
                      stroke={isSelected ? "#D2410B" : band === "guess" ? "#D2410B" : "#C9922B"}
                      strokeWidth={isSelected ? 2.5 : 1.2}
                      strokeOpacity={isSelected ? 1 : 0.85}
                    />
                  );
                })}
              </svg>
            ) : null}
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            {view === "clean" ? (
              <div className="flex items-center gap-3 text-[11px] text-muted">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-[3px] bg-mark/70" /> check
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-[3px] bg-mark-strong/80" /> guess
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-[3px] border border-ink/20" /> clean
                </span>
              </div>
            ) : (
              <span className="text-[11px] text-muted">Your file, as uploaded</span>
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoomed(true)}
                className="text-[11.5px] font-medium text-signal underline decoration-signal/30 underline-offset-4 hover:decoration-signal"
              >
                Enlarge
              </button>
              <Button variant="outline" size="sm" onClick={exportJpg} className="h-7 px-2.5 text-[11.5px]">
                <Download className="h-3 w-3" aria-hidden="true" />
                .jpg
              </Button>
              {view === "clean" ? (
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11.5px] text-muted">
                  <input
                    type="checkbox"
                    checked={showAll}
                    onChange={(event) => setShowAll(event.target.checked)}
                    className="h-3.5 w-3.5 rounded border-line accent-signal"
                  />
                  Boxes
                </label>
              ) : null}
            </div>
          </div>

          <p className="mt-3 min-h-[34px] rounded-md bg-paper px-2.5 py-2 text-[11.5px] leading-relaxed text-muted">
            {view === "original" ? (
              <>This is the file you uploaded. Switch back to Cleaned to see the copy Tesseract read.</>
            ) : selectedWord ? (
              <>
                <span className="font-mono text-ink">{selectedWord.text}</span> · confidence{" "}
                {Math.round(selectedWord.confidence)}% — look at that box before you trust it.
              </>
            ) : (
              <>Tap a marked word to see its box in the image.</>
            )}
          </p>
        </div>

        <div className="flex min-h-[320px] flex-col p-4 md:min-h-[400px]">
          {hasText ? (
            <div className="max-h-[380px] min-h-[240px] flex-1 overflow-auto rounded-lg border border-line bg-paper/70 p-3.5">
              <div className="whitespace-pre-wrap font-mono text-[12.5px] leading-[1.75]">
                {result.lines.map((line, lineIndex) => (
                  <div key={lineIndex} className="mb-1">
                    {line.words.length === 0 ? (
                      <span>{line.text}</span>
                    ) : (
                      line.words.map((word) => (
                        <span
                          key={word.index}
                          onClick={() => setSelected(word.index === selected ? null : word.index)}
                          className={cn(
                            "cursor-pointer transition-colors",
                            bandClasses[bandFor(word.confidence)],
                            word.index === selected && "outline outline-2 outline-signal/60",
                          )}
                          title={`confidence ${Math.round(word.confidence)}%`}
                        >
                          {word.text}
                          {" "}
                        </span>
                      ))
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-line bg-paper/70 px-6 py-8 text-center">
              <ScanEye className="h-6 w-6 text-muted" aria-hidden="true" />
              <p className="mt-3 text-[14px] font-medium">No words came back</p>
              <p className="mt-1 max-w-[30ch] text-[12.5px] leading-relaxed text-muted">
                Crop tighter around the lines you need, or start from a less compressed
                original. We won&apos;t fill the gaps with guesses.
              </p>
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={copy} disabled={!hasText}>
              {copied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
              {copied ? "Copied" : "Copy all"}
            </Button>
            <Button variant="outline" size="sm" onClick={exportTxt} disabled={!hasText}>
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              .txt
            </Button>
            {pro ? (
              <Button variant="outline" size="sm" onClick={exportDocx} disabled={!hasText || exporting}>
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                {exporting ? "Writing…" : "Word"}
              </Button>
            ) : (
              <Link
                href="/pricing"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-dashed border-line px-3 text-[12.5px] text-muted transition-colors hover:border-ink/30 hover:text-ink"
              >
                <Lock className="h-3 w-3" aria-hidden="true" />
                Word export
              </Link>
            )}
            <span className="ml-auto text-[11px] text-muted">
              {pro ? "Pro · no daily limit" : `${left} free image${left === 1 ? "" : "s"} left today`}
            </span>
          </div>

          <p className="mt-2.5 text-[11px] leading-relaxed text-muted">
            Low-confidence text is a reading aid, not a source of truth. For invoices,
            prescriptions or anything with numbers, check against the original. The
            &ldquo;clean .jpg&rdquo; is the copy the reader worked from — resampled and
            contrast-lifted, not a generated restoration.
          </p>
        </div>
      </div>
      </div>

      {zoomed && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-ink p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={view === "clean" ? "Cleaned image, full size" : "Original image, full size"}
          onClick={() => setZoomed(false)}
        >
          <div className="flex items-center justify-between gap-3 text-paper">
            <span className="truncate font-mono text-[11.5px]">
              {fileName || "image"} · {width}×{height} · {view === "clean" ? "cleaned copy" : "original"}
            </span>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setZoomed(false);
              }}
              className="inline-flex h-8 items-center rounded-lg border border-paper/30 px-3 text-[12px] text-paper hover:bg-paper/10"
            >
              Close
            </button>
          </div>
          <div className="mt-3 flex flex-1 items-center justify-center overflow-auto">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={shownUrl}
              alt={
                view === "clean"
                  ? "Cleaned copy of the uploaded image, full size"
                  : "The original image as uploaded, full size"
              }
              onClick={(event) => event.stopPropagation()}
              className="max-h-full max-w-full object-contain"
            />
          </div>
          <p className="mt-3 text-center text-[11px] text-paper/70">
            Resampled and contrast-lifted from your original — not a generated restoration.
          </p>
        </div>
      )}
    </>
  );
}
