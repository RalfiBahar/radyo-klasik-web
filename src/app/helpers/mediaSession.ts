import type { Recording } from "../types";

export type LiveNowPlaying = {
  album: string | null;
  artist: string | null;
  title: string;
  thumb: string | null;
};

export type SessionSource = Recording | "live";

function absoluteUrl(src: string) {
  try {
    return new URL(src, window.location.origin).href;
  } catch {
    return src;
  }
}

export function sessionMetadata(source: SessionSource, nowPlaying: LiveNowPlaying | null): MediaMetadataInit {
  if (source === "live") {
    const artwork = nowPlaying?.thumb || "/logo.png";
    return {
      title: nowPlaying?.title || "Radyo Klasik",
      artist: nowPlaying?.artist || "Live radio",
      album: nowPlaying?.album || "Radyo Klasik",
      artwork: [{ src: absoluteUrl(artwork) }],
    };
  }
  const artwork = source.artwork
    ? `${process.env.NEXT_PUBLIC_API_URL}/${source.artwork.replace(/^\/+/, "")}`
    : "/logo.png";
  return {
    title: source.title,
    artist: source.artist,
    album: source.album || "Radyo Klasik",
    artwork: [{ src: absoluteUrl(artwork) }],
  };
}

export function applyMediaSession(options: {
  source: SessionSource | null;
  playing: boolean;
  nowPlaying: LiveNowPlaying | null;
}) {
  if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
  const session = navigator.mediaSession;
  if (!options.source) {
    session.metadata = null;
    session.playbackState = "none";
    return;
  }
  try {
    session.metadata = new MediaMetadata(sessionMetadata(options.source, options.nowPlaying));
  } catch {
    session.metadata = new MediaMetadata({
      title: options.source === "live" ? "Radyo Klasik" : options.source.title,
      artist: options.source === "live" ? "Live radio" : options.source.artist,
    });
  }
  session.playbackState = options.playing ? "playing" : "paused";
}

export function setMediaSessionHandlers(handlers: { play: () => void; pause: () => void } | null) {
  if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
  const session = navigator.mediaSession;
  for (const action of ["play", "pause"] as const) {
    try {
      session.setActionHandler(action, handlers ? handlers[action] : null);
    } catch { /* Some browsers reject unused or unsupported actions. */ }
  }
}
