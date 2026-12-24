"use client";
import { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { LuArrowLeft, LuCheck, LuShare2 } from "react-icons/lu";
import { useRecordings } from "../../context/RecordingsContext";
import { Latest, Meta, Save } from "../../components/Programmes";
import { Play } from "../../components/RadioPlayer";
import Artwork, { cover } from "../../components/Artwork";

export default function RecordingPage() {
  const { id } = useParams<{ id: string }>();
  const { recordings, recordingsLoaded, loadFailed, fetchRecordings } = useRecordings();
  const item = recordings.find(r => r.id === id);
  const [sharing, setSharing] = useState<"idle" | "copied" | "fallback">("idle");
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.origin + window.location.pathname);
      setSharing("copied");
      setTimeout(() => setSharing("idle"), 2500);
    } catch { setSharing("fallback"); }
  }
  return <>
    <Link className="back text-link" href="/recordings"><LuArrowLeft /> Back to archive</Link>
    {!item ? <div role="status" className="empty">
      <h2>{loadFailed ? "Archive unavailable" : recordingsLoaded ? "Recording unavailable" : "Loading recording…"}</h2>
      {loadFailed && <button className="text-link" onClick={fetchRecordings}>Try again</button>}
    </div> : <>
      <section className="hero detail">
        <div className="hero-image"><Artwork src={cover(item)} /></div>
        <div className="hero-copy">
          <p className="eyebrow">From the archive</p>
          <h1>{item.title}</h1>
          <p className="presenter">{item.artist}</p>
          {item.album && <p className="album">{item.album}</p>}
          <Meta item={item} />
          <div className="actions">
            <Play item={item} label="Play recording" />
            <Save item={item} />
            <button className="share" aria-label="Copy recording link" onClick={copyLink}>
              {sharing === "copied" ? <><LuCheck />Copied</> : <><LuShare2 />Share</>}
            </button>
          </div>
          {sharing === "fallback" && <input className="copy-url" aria-label="Recording URL" readOnly onFocus={e => e.target.select()} value={window.location.origin + window.location.pathname} />}
        </div>
      </section>
      <Latest except={id} />
    </>}
  </>;
}
