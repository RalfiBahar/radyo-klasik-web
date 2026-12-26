import { useEffect } from "react";
import type { Recording } from "../types";

export type LiveNowPlaying = {
  album: string | null;
  artist: string | null;
  title: string;
  thumb: string | null;
};

export type SessionSource = Recording | "live";

// Keep an immediately available square cover even while track art loads.
const stationCover = { src: "/station-cover.png", sizes: "1024x1024", type: "image/png" };

function squareCover(image: HTMLImageElement): MediaImage {
  // A single, self-contained square avoids a second, potentially unauthenticated
  // request from the lock screen. Fit the whole cover, including any lettering.
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const context = canvas.getContext("2d");
  if (context) {
    const scale = 512 / Math.max(image.naturalWidth, image.naturalHeight);
    const w = image.naturalWidth * scale;
    const h = image.naturalHeight * scale;
    context.fillStyle = "#fff";
    context.fillRect(0, 0, 512, 512);
    context.drawImage(image, (512 - w) / 2, (512 - h) / 2, w, h);
    try {
      return { src: canvas.toDataURL("image/jpeg", 0.9), sizes: "512x512", type: "image/jpeg" };
    } catch { /* An external artwork host may disallow canvas export. */ }
  }
  return { src: image.src, sizes: `${image.naturalWidth}x${image.naturalHeight}` };
}

export function useMediaSession(source: SessionSource | null, playing: boolean, nowPlaying: LiveNowPlaying | null) {
  const live = source === "live";
  const title = live ? nowPlaying?.title || "Radyo Klasik" : source?.title;
  const artist = live ? nowPlaying?.artist || "Live radio" : source?.artist;
  const album = (live ? nowPlaying?.album : source?.album) || "Radyo Klasik";
  const cover = live ? nowPlaying?.thumb : source?.artwork
    ? `${process.env.NEXT_PUBLIC_API_URL}/${source.artwork.replace(/^\/+/, "")}`
    : null;
  const active = !!source;

  // Polling returns a new object every time. Only replace artwork when the
  // track actually changes, independently of lock-screen play/pause events.
  useEffect(() => {
    if (!("mediaSession" in navigator) || typeof MediaMetadata === "undefined") return;
    const session = navigator.mediaSession;
    if (!active) {
      session.metadata = null;
      return;
    }
    const fields = { title, artist, album };
    const fallback = { ...stationCover, src: new URL(stationCover.src, window.location.origin).href };
    session.metadata = new MediaMetadata({ ...fields, artwork: [fallback] });
    if (!cover) return;
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => {
      if (image.naturalWidth && image.naturalHeight) {
        session.metadata = new MediaMetadata({ ...fields, artwork: [squareCover(image)] });
      }
    };
    image.src = cover;
    return () => { image.onload = null; };
  }, [active, title, artist, album, cover]);

  useEffect(() => {
    if ("mediaSession" in navigator) {
      navigator.mediaSession.playbackState = !active ? "none" : playing ? "playing" : "paused";
    }
  }, [active, playing]);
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
