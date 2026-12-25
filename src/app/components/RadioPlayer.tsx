"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { LuPause, LuPlay, LuRotateCcw, LuRotateCw, LuVolume2, LuVolumeX, LuX } from "react-icons/lu";
import { useNowPlayingContext } from "../context/NowPlayingContext";
import { initializeToken } from "../helpers/token";
import { trackReplay } from "../helpers/replayProgress";
import { formatTime } from "../helpers/formatTime";
import { cacheBustedLiveURL, liveBaseURL, liveStallMs, reconnectDelayMs, reconnectGiveUpMs } from "../helpers/liveStream";
import { applyMediaSession, setMediaSessionHandlers } from "../helpers/mediaSession";
import type { Recording } from "../types";
import Artwork, { cover } from "./Artwork";

const liveURL = liveBaseURL;
type Source = Recording | "live";
const key = (s: Source) => s === "live" ? s : s.id;
type Player = {
  source: Source | null; playing: boolean; busy: boolean; reconnecting: boolean; progress: number;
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
  const [reconnecting, setReconnecting] = useState(false);
  const { nowPlaying } = useNowPlayingContext();
  const sourceRef = useRef(source);
  const playingRef = useRef(playing);
  const busyRef = useRef(busy);
  const toggleRef = useRef<(next: Source) => Promise<void>>(async () => {});
  const wantLive = useRef(false);
  const reconnectTimer = useRef<number | null>(null);
  const reconnectAttempt = useRef(0);
  const reconnectDeadline = useRef(0);
  const lastLiveTime = useRef(0);
  const lastLiveProgress = useRef(0);
  const seenLiveProgress = useRef(false);
  const waitingSince = useRef(0);
  const reconnectLive = useRef<(immediate?: boolean) => void>(() => {});
  const giveUpLiveRef = useRef(() => {});
  sourceRef.current = source;
  playingRef.current = playing;
  busyRef.current = busy;

  function clearReconnectTimer() {
    if (reconnectTimer.current !== null) {
      window.clearTimeout(reconnectTimer.current);
      reconnectTimer.current = null;
    }
  }
  function resetLiveWatch() {
    lastLiveTime.current = 0;
    lastLiveProgress.current = Date.now();
    seenLiveProgress.current = false;
    waitingSince.current = 0;
  }
  function stopLiveIntent() {
    wantLive.current = false;
    reconnectAttempt.current = 0;
    reconnectDeadline.current = 0;
    clearReconnectTimer();
    setReconnecting(false);
    resetLiveWatch();
  }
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
    stopLiveIntent();
    release();
    setSource(null);
  }
  function giveUpLive() {
    stopLiveIntent();
    setBusy(false);
    setPlaying(false);
    setError("Playback failed. Press play to retry.");
  }
  async function connectLive(id: number, bustCache: boolean) {
    const el = audio.current!;
    el.src = bustCache ? cacheBustedLiveURL(liveURL) : liveURL;
    setSource("live");
    setBusy(true);
    try {
      await el.play();
    } catch {
      if (operation.current !== id || !wantLive.current) return;
      reconnectLive.current();
    }
  }
  function scheduleLiveReconnect(immediate = false) {
    if (!wantLive.current) return;
    if (!immediate && reconnectTimer.current !== null) return;
    if (!reconnectDeadline.current) reconnectDeadline.current = Date.now() + reconnectGiveUpMs;
    if (Date.now() >= reconnectDeadline.current) {
      giveUpLive();
      return;
    }
    setReconnecting(true);
    setBusy(true);
    setPlaying(false);
    setError("");
    const delay = immediate ? 0 : reconnectDelayMs(reconnectAttempt.current++);
    const id = ++operation.current;
    clearReconnectTimer();
    reconnectTimer.current = window.setTimeout(() => {
      reconnectTimer.current = null;
      if (operation.current !== id || !wantLive.current) return;
      if (Date.now() >= reconnectDeadline.current) {
        giveUpLive();
        return;
      }
      const el = audio.current!;
      el.pause();
      el.removeAttribute("src");
      el.load();
      resetLiveWatch();
      void connectLive(id, true);
    }, delay);
  }
  reconnectLive.current = scheduleLiveReconnect;
  giveUpLiveRef.current = giveUpLive;
  function liveConnectionLost() {
    if (!wantLive.current || sourceRef.current !== "live") return false;
    scheduleLiveReconnect();
    return true;
  }
  async function toggle(next: Source) {
    const el = audio.current!;
    const id = ++operation.current;
    const same = source && key(source) === key(next);
    if (same && (playing || busy)) {
      if (next === "live" || !el.src) {
        stopLiveIntent();
        release();
      } else { el.pause(); setBusy(false); setPlaying(false); }
      return;
    }
    const resume = same && next !== "live" && el.src && !el.error && !el.ended && !error;
    if (!resume) release();
    setSource(next);
    setBusy(true);
    setError("");
    try {
      if (!resume) {
        if (next === "live") {
          stopLiveIntent();
          wantLive.current = true;
          resetLiveWatch();
          el.src = liveURL;
        } else {
          stopLiveIntent();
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
      if (next === "live" && wantLive.current) {
        scheduleLiveReconnect();
        return;
      }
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
  useEffect(() => {
    applyMediaSession({ source, playing: playing || busy, nowPlaying });
  }, [source, playing, busy, nowPlaying]);
  useEffect(() => {
    function liveInterrupted() {
      const el = audio.current;
      if (!el || !wantLive.current) return false;
      if (!el.getAttribute("src") || el.error || el.ended) return true;
      if (waitingSince.current && Date.now() - waitingSince.current >= liveStallMs) return true;
      return !el.paused && seenLiveProgress.current && Date.now() - lastLiveProgress.current >= liveStallMs;
    }
    function recoverIfNeeded(immediate: boolean, includePause = false) {
      const el = audio.current;
      if (liveInterrupted() || (includePause && wantLive.current && el?.paused)) reconnectLive.current(immediate);
    }
    const onOnline = () => recoverIfNeeded(true, true);
    const onVisible = () => { if (!document.hidden) recoverIfNeeded(true, true); };
    const stallWatch = window.setInterval(() => {
      if (!wantLive.current || reconnectTimer.current !== null) return;
      if (reconnectDeadline.current && Date.now() >= reconnectDeadline.current) {
        giveUpLiveRef.current();
        return;
      }
      recoverIfNeeded(false, false);
    }, 1000);
    window.addEventListener("online", onOnline);
    window.addEventListener("pageshow", onVisible);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(stallWatch);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("pageshow", onVisible);
      document.removeEventListener("visibilitychange", onVisible);
      clearReconnectTimer();
    };
  }, []);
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
    <PlayerContext.Provider value={{ source, playing, busy, reconnecting, toggle, close, seek, progress, duration, changeVolume, volume, error }}>
      <audio ref={audio} preload="none"
        onPlaying={() => {
          reconnectAttempt.current = 0;
          reconnectDeadline.current = 0;
          waitingSince.current = 0;
          lastLiveProgress.current = Date.now();
          setReconnecting(false);
          setPlaying(true);
          setBusy(false);
          setError("");
        }}
        onPause={() => setPlaying(false)}
        onWaiting={() => { if (wantLive.current && !waitingSince.current) waitingSince.current = Date.now(); }}
        onStalled={() => { if (wantLive.current && !waitingSince.current) waitingSince.current = Date.now(); }}
        onEnded={() => {
          if (liveConnectionLost()) return;
          setPlaying(false);
          setBusy(false);
        }}
        onError={e => {
          if (!e.currentTarget.getAttribute("src")) return;
          if (liveConnectionLost()) return;
          setBusy(false);
          setPlaying(false);
          setError("Playback failed. Press play to retry.");
          if (source !== "live") void initializeToken(true).catch(() => {});
        }}
        onDurationChange={e => {
          const length = e.currentTarget.duration;
          if (source !== "live" && Number.isFinite(length) && length > 0) setDuration(length);
        }}
        onTimeUpdate={e => {
          if (source === "live") {
            const time = e.currentTarget.currentTime;
            if (time !== lastLiveTime.current) {
              lastLiveTime.current = time;
              lastLiveProgress.current = Date.now();
              seenLiveProgress.current = true;
              waitingSince.current = 0;
            }
            return;
          }
          setProgress(e.currentTarget.currentTime);
        }}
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
          {p.error ? <p role="alert">{p.error}</p> : p.reconnecting ? <p role="status">Reconnecting</p> : p.busy && p.source === "live" ? <p role="status">Connecting</p> : null}
          {volume}
          <Image unoptimized width={42} height={42} alt=""
            src={p.playing ? "/soundwave.gif" : "/soundwave.png"} />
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
          <span className="eyebrow stream-state"><i />{p.reconnecting ? "Reconnecting" : p.busy ? "Connecting" : p.playing ? "Listening live" : "Paused"}</span>}
        {volume}
        <button className="close-player" onClick={p.close} aria-label="Close player"><LuX /></button>
      </div>
    </section>
  );
}
