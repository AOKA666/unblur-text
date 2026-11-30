import { FREE_DAILY_IMAGES } from "@/lib/pricing";

const USAGE_KEY = "ut:usage";

type Usage = { date: string; count: number };

function today(): string {
  const now = new Date();
  const month = `${now.getMonth() + 1}`.padStart(2, "0");
  const day = `${now.getDate()}`.padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function read(): Usage {
  if (typeof window === "undefined") return { date: today(), count: 0 };
  try {
    const raw = window.localStorage.getItem(USAGE_KEY);
    if (!raw) return { date: today(), count: 0 };
    const parsed = JSON.parse(raw) as Usage;
    if (parsed.date !== today()) return { date: today(), count: 0 };
    return { date: parsed.date, count: Number(parsed.count) || 0 };
  } catch {
    return { date: today(), count: 0 };
  }
}

export function imagesLeftToday(pro: boolean): number {
  if (pro) return Infinity;
  return Math.max(0, FREE_DAILY_IMAGES - read().count);
}

export function recordImage(): void {
  if (typeof window === "undefined") return;
  const current = read();
  window.localStorage.setItem(
    USAGE_KEY,
    JSON.stringify({ date: current.date, count: current.count + 1 }),
  );
  window.dispatchEvent(new Event("ut:usage-changed"));
}

export function usageToday(): Usage {
  return read();
}
