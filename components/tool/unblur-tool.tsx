"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ImageUp, Loader2, Lock, RefreshCw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ResultPanel } from "@/components/tool/result-panel";
import { fileToImage } from "@/lib/ocr/preprocess";
import { scanImage, type ScanOutput } from "@/lib/ocr/scan";
import { FREE_DAILY_IMAGES } from "@/lib/pricing";
import { imagesLeftToday, recordImage } from "@/lib/quota";
import { readEntitlement } from "@/lib/entitlement";
import { cn } from "@/lib/utils";

const MAX_BYTES = 20 * 1024 * 1024;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];

type Status = "idle" | "busy" | "done" | "error" | "capped";

type Progress = { message: string; ratio: number };

export function UnblurTool() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [progress, setProgress] = useState<Progress>({ message: "", ratio: 0 });
  const [scan, setScan] = useState<ScanOutput | null>(null);
  const [originalUrl, setOriginalUrl] = useState("");
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [pro, setPro] = useState(false);
  const [left, setLeft] = useState(FREE_DAILY_IMAGES);

  useEffect(() => {
    const sync = () => {
      const entitled = readEntitlement().plan === "pro";
      setPro(entitled);
      setLeft(imagesLeftToday(entitled));
    };
    sync();
    window.addEventListener("ut:entitlement-changed", sync);
    window.addEventListener("ut:usage-changed", sync);
    return () => {
      window.removeEventListener("ut:entitlement-changed", sync);
      window.removeEventListener("ut:usage-changed", sync);
    };
  }, []);

  const runFile = useCallback(
    async (file: File) => {
      setError(null);

      if (!ACCEPTED.includes(file.type) && !/\.(jpg|jpeg|png|webp)$/i.test(file.name)) {
        setStatus("error");
        setError("That format isn't supported. Use a JPG, PNG or WebP image.");
        return;
      }
      if (file.size > MAX_BYTES) {
        setStatus("error");
        setError("That file is over 20 MB. Crop the text area and try again.");
        return;
      }

      const entitled = readEntitlement().plan === "pro";
      if (!entitled && imagesLeftToday(false) <= 0) {
        setStatus("capped");
        return;
      }

      setFileName(file.name || "image");
      setStatus("busy");
      setProgress({ message: "Opening the image", ratio: 0.02 });

      setOriginalUrl((previous) => {
        if (previous) URL.revokeObjectURL(previous);
        return URL.createObjectURL(file);
      });

      try {
        const image = await fileToImage(file);
        const output = await scanImage({
          image,
          pro: entitled,
          onProgress: (stage, message, ratio) => {
            setProgress({ message, ratio: ratio + (stage === "engine" ? 0 : 0.05) });
          },
        });
        recordImage();
        setLeft(imagesLeftToday(entitled));
        setScan(output);
        setStatus("done");
      } catch (caught) {
        const message =
          caught instanceof Error ? caught.message : "Something went wrong reading that image.";
        setError(message);
        setStatus("error");
      }
    },
    [],
  );

  const loadSample = useCallback(async () => {
    try {
      const response = await fetch("/samples/receipt-blurry.png");
      if (!response.ok) throw new Error("The sample image is missing from this deployment.");
      const blob = await response.blob();
      await runFile(new File([blob], "sample-receipt.png", { type: "image/png" }));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load the sample.");
      setStatus("error");
    }
  }, [runFile]);

  const onDrop = (event: React.DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) void runFile(file);
  };

  const onPaste = (event: React.ClipboardEvent<HTMLDivElement>) => {
    const item = Array.from(event.clipboardData.items).find((entry) =>
      entry.type.startsWith("image/"),
    );
    const file = item?.getAsFile();
    if (file) {
      event.preventDefault();
      void runFile(file);
    }
  };

  const reset = () => {
    setScan(null);
    setOriginalUrl((previous) => {
      if (previous) URL.revokeObjectURL(previous);
      return "";
    });
    setStatus(left > 0 || pro ? "idle" : "capped");
    setError(null);
    setFileName("");
  };

  if (status === "done" && scan) {
    return (
      <div id="tool" className="animate-rise">
        <ResultPanel
          scan={scan}
          originalUrl={originalUrl}
          fileName={fileName}
          pro={pro}
          onReset={reset}
          left={left}
        />
      </div>
    );
  }

  return (
    <div
      id="tool"
      className="scroll-mt-24 mx-auto w-full max-w-3xl rounded-2xl border border-line bg-white p-3 shadow-card"
      onPaste={onPaste}
    >
      <div className="rounded-xl border border-dashed border-line bg-paper/60 p-1">
        <label
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cn(
            "flex min-h-[225px] cursor-pointer flex-col items-center justify-center gap-3 rounded-lg px-6 py-5 text-center transition-colors sm:min-h-[340px] sm:gap-4 sm:py-10",
            dragging ? "bg-mark/25" : "hover:bg-white/70",
          )}
        >
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED.join(",")}
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void runFile(file);
              event.target.value = "";
            }}
          />

          {status === "busy" ? (
            <>
              <Loader2 className="h-7 w-7 animate-spin text-signal" aria-hidden="true" />
              <div className="w-full max-w-xs">
                <p className="text-[14px] font-medium">{progress.message || "Working"}</p>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-ink/10">
                  <div
                    className="h-full rounded-full bg-signal transition-[width] duration-300"
                    style={{ width: `${Math.round(Math.min(0.99, progress.ratio) * 100)}%` }}
                  />
                </div>
                <p className="mt-2 text-[12px] text-muted">
                  First run downloads a ~10 MB engine, then it stays cached.
                </p>
              </div>
            </>
          ) : status === "capped" ? (
            <>
              <Lock className="h-7 w-7 text-muted" aria-hidden="true" />
              <div>
                <p className="text-[15px] font-medium">
                  You&apos;ve used {FREE_DAILY_IMAGES} images today
                </p>
                <p className="mt-1 text-[13px] text-muted">
                  The free count resets at midnight your time. A Pro pass removes the limit.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Link
                  href="/pricing"
                  className="inline-flex h-9 items-center rounded-lg bg-ink px-3.5 text-[13px] font-medium text-paper"
                >
                  See the Pro pass
                </Link>
                <Button variant="ghost" size="sm" onClick={reset}>
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Back to the dropzone
                </Button>
              </div>
            </>
          ) : status === "error" ? (
            <>
              <div className="text-[15px] font-medium">That didn&apos;t work</div>
              <p className="max-w-sm text-[13px] leading-relaxed text-muted">{error}</p>
              <Button variant="outline" size="sm" onClick={reset}>
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Try another image
              </Button>
            </>
          ) : (
            <>
              <span className="hidden h-16 w-16 place-items-center rounded-full border border-line bg-white sm:grid">
                <ImageUp className="h-7 w-7 text-signal" aria-hidden="true" />
              </span>
              <div>
                <p className="text-[18px] font-medium sm:text-[20px]">Drop an image, or click to choose</p>
                <p className="mt-1 text-[13px] text-muted">
                  JPG, PNG or WebP · up to 20 MB · paste works too
                </p>
              </div>
              <span className="inline-flex h-12 items-center rounded-lg bg-ink px-6 text-[15px] font-medium text-paper">
                Open a screenshot
              </span>
              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[12px] text-muted">
                <span className="hidden items-center gap-1.5 sm:inline-flex">
                  <Lock className="h-3 w-3" aria-hidden="true" /> Stays on this device
                </span>
                <span>{pro ? "Pro: no daily limit" : `${left} of ${FREE_DAILY_IMAGES} free images left today`}</span>
              </div>
              <button
                type="button"
                onClick={(event) => {
                  event.preventDefault();
                  void loadSample();
                }}
                className="text-[12.5px] font-medium text-signal underline decoration-signal/30 underline-offset-4 hover:decoration-signal"
              >
                Or run the sample receipt
              </button>
            </>
          )}
        </label>
      </div>

      <div className="flex items-start gap-2 px-3 py-2.5 text-[11.5px] leading-relaxed text-muted">
        <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-signal" aria-hidden="true" />
        <p>
          Tesseract runs locally. Guessed words come back marked.
          <span className="hidden sm:inline">
            {" "}
            Read only images you have the right to use.
          </span>
        </p>
      </div>
    </div>
  );
}
