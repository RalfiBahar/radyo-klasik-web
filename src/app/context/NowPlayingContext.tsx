"use client";
import { createContext, useContext, useState, useEffect } from "react";

interface NowPlaying {
  album: string | null;
  artist: string | null;
  title: string;
  thumb: string | null;
}

const NowPlayingContext = createContext<NowPlaying | null>(null);
export function NowPlayingProvider({ children }: { children: React.ReactNode }) {
  const [nowPlaying, setNowPlaying] = useState<NowPlaying | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    let pending = false;
    async function refresh() {
      if (pending) return;
      pending = true;
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/playout/nowplaying?view=listener`, {
          signal: controller.signal, cache: "no-store",
        });
        if (!response.ok) return;
        const data = await response.json();
        if (!controller.signal.aborted) setNowPlaying(data?.title ? data : null);
      } catch { /* Keep the last good title through a network interruption. */ }
      finally { pending = false; }
    }
    void refresh();
    // Refresh promptly enough to catch a short announcement between songs.
    const interval = setInterval(refresh, 5000);
    return () => { clearInterval(interval); controller.abort(); };
  }, []);
  return <NowPlayingContext.Provider value={nowPlaying}>{children}</NowPlayingContext.Provider>;
}

export function useNowPlayingContext() {
  return { nowPlaying: useContext(NowPlayingContext) };
}
