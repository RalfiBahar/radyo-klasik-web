"use client";

import Image from "next/image";
import { useState } from "react";
import { useNowPlayingContext } from "./context/NowPlayingContext";
import { Play, usePlayer } from "./components/RadioPlayer";
import useAnnouncement from "./hooks/useAnnouncement";

function NowPlayingArt({ src }: { src?: string | null }) {
  const [failed, setFailed] = useState("");
  return (
    <div className="live-art" aria-hidden="true">
      {src && src !== failed ? (
        <Image unoptimized src={src} alt="" fill onError={() => setFailed(src)} />
      ) : (
        <div className="live-record">
          <span><Image src="/logo.svg" width={112} height={38} alt="" /></span>
        </div>
      )}
    </div>
  );
}

export default function Live() {
  const { nowPlaying } = useNowPlayingContext();
  const { announcement, loading, error } = useAnnouncement();
  const { source } = usePlayer();
  return (
    <div className="frame broadcast">
      <section className="live-info" aria-label="Now playing">
        <span className="on-air">On air</span>
        <h1>{nowPlaying?.title || "Radyo Klasik"}</h1>
        <p className="presenter">{nowPlaying?.artist || "Classical music for everyone"}</p>
        {nowPlaying?.album && <p className="album">{nowPlaying.album}</p>}
        {source && source !== "live" && <Play item="live" label="Listen live" />}
      </section>
      <NowPlayingArt src={nowPlaying?.thumb} />
      <section className="live-announcement" aria-labelledby="announcement-heading">
        <h2 id="announcement-heading">Announcements</h2>
        <p aria-live="polite">{announcement || (loading ? "Loading…" : error || "No announcements right now.")}</p>
      </section>
    </div>
  );
}
