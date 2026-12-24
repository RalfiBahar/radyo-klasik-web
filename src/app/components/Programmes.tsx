"use client";
import Link from "next/link";
import { LuArrowRight, LuArrowUpRight, LuBookmark, LuClock3, LuCalendarDays } from "react-icons/lu";
import { useRecordings } from "../context/RecordingsContext";
import { formatDate, formatTime } from "../helpers/formatTime";
import type { Recording } from "../types";
import Artwork, { cover } from "./Artwork";
import { Play } from "./RadioPlayer";

export const programmePath = (r: Recording) => "/recordings/" + encodeURIComponent(r.id);

export function Save({ item }: { item: Recording }) {
  const { saved, toggleSaved } = useRecordings();
  const active = saved.includes(item.id);
  return <button className="save round" aria-pressed={active}
    title={active ? "Remove from saved" : "Save on this device"}
    aria-label={(active ? "Unsave " : "Save ") + item.title} onClick={() => toggleSaved(item.id)}>
    <LuBookmark fill={active ? "currentColor" : "none"} />
  </button>;
}
export function Meta({ item }: { item: Recording }) {
  return <div className="meta">
    <span><LuCalendarDays />{formatDate(item.date)}</span>
    <span><LuClock3 />{formatTime(item.duration)}</span>
  </div>;
}

export function Featured({ item }: { item: Recording }) {
  return (
    <section className="hero feature">
      <div className="hero-copy">
        <p className="eyebrow"><i />Latest recording</p>
        <h2><Link href={programmePath(item)}>{item.title}</Link></h2>
        <p className="presenter">{item.artist}</p>
        <Meta item={item} />
        <div className="actions">
          <Play item={item} label="Play recording" />
          <Link href={programmePath(item)}>Details <LuArrowUpRight /></Link>
          <Save item={item} />
        </div>
      </div>
      <Link href={programmePath(item)} aria-label={"Open " + item.title} className="hero-image">
        <Artwork src={cover(item)} />
      </Link>
    </section>
  );
}

export function Rows({ items }: { items: Recording[] }) {
  return (
    <ul className="episodes">
      {items.map(item => (
        <li key={item.id} className="episode">
          <Link href={programmePath(item)} className="episode-name">
            <Artwork small src={cover(item)} />
            <span><strong>{item.title}</strong><small>{item.artist}</small></span>
          </Link>
          <Meta item={item} />
          <Save item={item} />
          <Play item={item} compact />
        </li>
      ))}
    </ul>
  );
}

export function ArchiveStatus() {
  const { loadFailed, recordingsLoaded, fetchRecordings, recordings } = useRecordings();
  if (loadFailed) return <div role="status" className="empty">Couldn’t refresh the archive.
    <button className="text-link" onClick={fetchRecordings}>Try again</button></div>;
  if (!recordingsLoaded) return <div role="status" className="empty">Loading recordings…</div>;
  if (!recordings.length) return <div className="empty"><h2>No recordings yet</h2>
    <Link href="/">Listen live <LuArrowRight /></Link></div>;
  return null;
}

export function Latest({ except }: { except?: string }) {
  const { recordings } = useRecordings();
  const items = recordings.filter(item => item.id !== except).slice(0, 3);
  if (!items.length && except) return null;
  return <section className="latest">
    <div className="section-line"><h2>{except ? "More to explore" : "Recent recordings"}</h2>
      <Link href="/recordings" className="text-link">View archive <LuArrowRight /></Link>
    </div>
    <ArchiveStatus />
    <Rows items={items} />
  </section>;
}
