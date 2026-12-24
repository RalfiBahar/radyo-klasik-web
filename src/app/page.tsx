"use client";
import Link from "next/link";
import { LuArrowUpRight } from "react-icons/lu";
import { useNowPlayingContext } from "./context/NowPlayingContext";
import { Play } from "./components/RadioPlayer";
import Artwork from "./components/Artwork";
import { Latest } from "./components/Programmes";

export default function Live() {
  const { nowPlaying } = useNowPlayingContext();
  return <>
    <section className="hero broadcast">
      <div className="hero-copy">
        <p className="eyebrow"><i />On air</p>
        <h1>{nowPlaying?.title || "Radyo Klasik"}</h1>
        <p className="presenter">{nowPlaying?.artist || "Classical music for everyone"}</p>
        {nowPlaying?.album && <p className="album">{nowPlaying.album}</p>}
        <div className="actions">
          <Play item="live" label="Listen live" />
          <Link href="/recordings">Explore archive <LuArrowUpRight /></Link>
        </div>
      </div>
      <div className="hero-image"><Artwork src={nowPlaying?.thumb} /></div>
    </section>
    <Latest />
  </>;
}
