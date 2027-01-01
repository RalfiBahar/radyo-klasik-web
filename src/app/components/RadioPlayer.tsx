"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { LuPause, LuPlay, LuRotateCcw, LuRotateCw, LuVolume2, LuVolumeX, LuX } from "react-icons/lu";
import { useNowPlayingContext } from "../context/NowPlayingContext";
import { initializeToken } from "../helpers/token";
import { trackReplay } from "../helpers/replayProgress";
import { formatTime } from "../helpers/formatTime";
import { useMediaSession, setMediaSessionHandlers } from "../helpers/mediaSession";
import type { Recording } from "../types";
import Artwork, { cover } from "./Artwork";

const liveURL = process.env.NEXT_PUBLIC_STREAM_URL || "https://stream.radyoklasik.online/stream";
type Source = Recording | "live";
const key = (s: Source) => s === "live" ? s : s.id;
type Player = {
  source: Source | null; playing: boolean; busy: boolean; progress: number;
  duration: number; volume: number; error: string;
  toggle: (s: Source) => void; seek: (seconds: number) => void;
  changeVolume: (v: number) => void; close: () => void;
};
const PlayerContext = createContext<Player | null>(null);
export function usePlayer() {
  const value = useContext(PlayerContext);
  if (!value) throw new Error("Missing radio player");
  return value;
}

// A single audio element in the root layout survives client-side navigation.
// Never preload live audio or register an archive play just for visiting a page.
export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const audio = useRef<HTMLAudioElement>(null);
  const operation = useRef(0);
  const finishReplay = useRef<(() => void) | null>(null);
  const [source, setSource] = useState<Source | null>(null);
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [error, setError] = useState("");
  const { nowPlaying } = useNowPlayingContext();
  const sourceRef = useRef(source);
  const playingRef = useRef(playing);
  const busyRef = useRef(busy);
  const toggleRef = useRef<(next: Source) => Promise<void>>(async () => {});
  sourceRef.current = source;
  playingRef.current = playing;
  busyRef.current = busy;

  function release() {
    const el = audio.current!;
    finishReplay.current?.();
    finishReplay.current = null;
    el.pause();
    el.removeAttribute("src");
    el.load();
    setPlaying(false);
    setBusy(false);
    setProgress(0);
    setDuration(0);
    setError("");
  }
  function close() {
    operation.current++;
    release();
    setSource(null);
  }
  async function toggle(next: Source) {
    const el = audio.current!;
    const id = ++operation.current;
    const same = source && key(source) === key(next);
    if (same && (playing || busy)) {
      if (next === "live" || !el.src) release();
      else { el.pause(); setBusy(false); setPlaying(false); }
      return;
    }
    const resume = same && next !== "live" && el.src && !el.error && !el.ended && !error;
    if (!resume) release();
    setSource(next);
    setBusy(true);
    try {
      if (!resume) {
        if (next === "live") el.src = liveURL;
        else {
          const token = await initializeToken();
          if (operation.current !== id) return;
          const path = next.stream.replace(/^\/+/, "");
          el.src = `${process.env.NEXT_PUBLIC_API_URL}/${path}?token=${encodeURIComponent(token)}`;
          setDuration(next.duration);
          if (typeof window.crypto?.randomUUID === "function") finishReplay.current = trackReplay(el, next.id);
        }
      }
      await el.play();
    } catch {
      if (operation.current !== id) return;
      setError("Playback failed. Press play to retry.");
      setPlaying(false);
      setBusy(false);
    }
  }
  toggleRef.current = toggle;
  useEffect(() => {
    setMediaSessionHandlers({
      play: () => {
        const current = sourceRef.current;
        if (!current || playingRef.current || busyRef.current) return;
        void toggleRef.current(current);
      },
      pause: () => {
        const current = sourceRef.current;
        if (!current || !(playingRef.current || busyRef.current)) return;
        void toggleRef.current(current);
      },
    });
    return () => setMediaSessionHandlers(null);
  }, []);
  useMediaSession(source, playing || busy, nowPlaying);
  function seek(seconds: number) {
    if (!duration || source === "live" || !audio.current?.src) return;
    const value = Math.max(0, Math.min(duration, seconds));
    audio.current!.currentTime = value;
    setProgress(value);
  }
  function changeVolume(value: number) {
    audio.current!.volume = value;
    audio.current!.muted = value === 0;
    setVolume(value);
  }
  return (
    <PlayerContext.Provider value={{ source, playing, busy, toggle, close, seek, progress, duration, changeVolume, volume, error }}>
      <audio ref={audio} preload="none"
        onPlaying={() => {setPlaying(true); setBusy(false); setError("");}}
        onPause={() => setPlaying(false)}
        onEnded={() => {setPlaying(false); setBusy(false);}}
        onError={e => {
          if (!e.currentTarget.getAttribute("src")) return;
          setBusy(false);
          setPlaying(false);
          setError("Playback failed. Press play to retry.");
          if (source !== "live") void initializeToken(true).catch(() => {});
        }}
        onDurationChange={e => {
          const length = e.currentTarget.duration;
          if (source !== "live" && Number.isFinite(length) && length > 0) setDuration(length);
        }}
        onTimeUpdate={e => { if (source !== "live") setProgress(e.currentTarget.currentTime); }}
      />
      {children}
    </PlayerContext.Provider>
  );
}

export function Play({ item, label, compact = false }: { item: Source; label?: string; compact?: boolean }) {
  const { source, playing, busy, toggle } = usePlayer();
  const active = source && key(item) === key(source) && (playing || busy);
  const text = active ? (busy ? "Cancel" : "Pause") : label || "Play";
  return (
    <button className={compact ? "round play" : "primary play"} onClick={() => toggle(item)}
      aria-label={compact ? text + " " + (item === "live" ? "live radio" : item.title) : text}>
      {active ? <LuPause fill="currentColor" /> : <LuPlay fill="currentColor" />}
      {!compact && text}
    </button>
  );
}

export function Timeline() {
  const { progress, duration, seek } = usePlayer();
  return <div className="timeline">
    <span>{formatTime(progress)}</span>
    <input type="range" aria-label="Seek recording" min="0" max={duration || 1} step="0.1" disabled={!duration}
      style={{ "--filled": (duration ? progress / duration * 100 : 0) + "%" } as React.CSSProperties}
      value={Math.min(progress, duration)} onChange={e => seek(Number(e.target.value))}
      aria-valuetext={formatTime(progress) + " of " + formatTime(duration)} />
    <span>{formatTime(duration)}</span>
  </div>;
}

function StationClock() {
  const [time, setTime] = useState("");
  useEffect(() => {
    const clock = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Istanbul", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
    });
    const update = () => setTime(clock.format(new Date()));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, []);
  return <time className="station-clock" title="Istanbul time" aria-label={"Istanbul time " + time}
    dateTime={time || undefined}>{time}</time>;
}

export function PlayerBar({ livePage }: { livePage: boolean }) {
  const p = usePlayer();
  const { nowPlaying } = useNowPlayingContext();
  const previousVolume = useRef(1);
  if (!p.source && !livePage) return null;
  const volume = (
    <div className="volume">
      <button aria-label={p.volume ? "Mute" : "Unmute"} onClick={() => {
        if (p.volume) previousVolume.current = p.volume;
        p.changeVolume(p.volume ? 0 : previousVolume.current);
      }}>{p.volume ? <LuVolume2 /> : <LuVolumeX />}</button>
      <input aria-label="Volume" type="range" min="0" max="1" step="0.01" value={p.volume}
        style={{ "--filled": p.volume * 100 + "%" } as React.CSSProperties}
        onChange={e => p.changeVolume(Number(e.target.value))} />
    </div>
  );
  if (!p.source || (livePage && p.source === "live")) {
    return (
      <section className="live-player" aria-label="Live radio player">
        <div className="frame">
          <Play item="live" label="Listen live" />
          <StationClock />
          <div className="live-output">
            {volume}
            <Image unoptimized width={42} height={42} alt=""
              src={p.playing ? "/soundwave.gif" : "/soundwave.png"} />
          </div>
          {p.error && <p role="alert">{p.error}</p>}
        </div>
      </section>
    );
  }
  const rec = p.source === "live" ? null : p.source;
  return (
    <section className="player-bar" aria-label="Audio player">
      <div className="frame player-inner">
        <Link className="current" href={rec ? "/recordings/" + rec.id : "/"}>
          <Artwork small src={rec ? cover(rec) : nowPlaying?.thumb} />
          <span><strong>{rec ? rec.title : nowPlaying?.title || "Radyo Klasik"}</strong>
          <small>{rec ? rec.artist : "Live radio"}</small></span>
        </Link>
        <div className="transport">
          {rec && <button aria-label="Back 15 seconds" onClick={() => p.seek(p.progress - 15)}><LuRotateCcw /><span>15</span></button>}
          <Play item={p.source} compact />
          {rec && <button aria-label="Forward 15 seconds" onClick={() => p.seek(p.progress + 15)}><LuRotateCw /><span>15</span></button>}
        </div>
        {p.error ? <p role="alert">{p.error}</p> : rec ? <Timeline /> :
          <span className="eyebrow stream-state"><i />{p.busy ? "Connecting" : p.playing ? "Listening live" : "Paused"}</span>}
        {volume}
        <button className="close-player" onClick={p.close} aria-label="Close player"><LuX /></button>
      </div>
    </section>
  );
}
