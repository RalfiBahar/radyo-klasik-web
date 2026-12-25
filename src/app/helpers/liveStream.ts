export const liveBaseURL = process.env.NEXT_PUBLIC_STREAM_URL || "https://stream.radyoklasik.online/stream";

export const reconnectDelaysMs = [1000, 2000, 4000, 8000, 15000];
export const reconnectGiveUpMs = 75000;
export const liveStallMs = 8000;

export function cacheBustedLiveURL(base = liveBaseURL) {
  const url = new URL(base, window.location.href);
  url.searchParams.set("t", String(Date.now()));
  return url.toString();
}

export function reconnectDelayMs(attempt: number) {
  return reconnectDelaysMs[Math.min(Math.max(attempt, 0), reconnectDelaysMs.length - 1)];
}
