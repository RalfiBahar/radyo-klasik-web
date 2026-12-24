"use client";
import { useMemo, useState } from "react";
import { LuBookmark, LuChevronDown, LuSearch, LuX } from "react-icons/lu";
import { useRecordings } from "../context/RecordingsContext";
import { ArchiveStatus, Featured, Rows } from "../components/Programmes";

const normalize = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replaceAll("ı", "i");
export default function Archive() {
  const { recordings, saved } = useRecordings();
  const [query, setQuery] = useState("");
  const [onlySaved, setOnlySaved] = useState(false);
  const [sort, setSort] = useState("new");
  const term = normalize(query.trim());
  const items = useMemo(() => {
    const list = recordings.filter(r => (!onlySaved || saved.includes(r.id)) &&
      normalize([r.title, r.artist, r.album].join(" ")).includes(term));
    if (sort === "long") list.sort((a, b) => b.duration - a.duration);
    if (sort === "old") list.reverse();
    return list;
  }, [term, onlySaved, sort, recordings, saved]);
  const featured = !term && !onlySaved && sort === "new" ? items[0] : null;
  const rows = featured ? items.slice(1) : items;
  return <>
    <div className="archive-title">
      <h1>Archive</h1>
      <div className="tools">
        <div className="search">
          <LuSearch />
          <input aria-label="Search recordings" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search shows or hosts" />
          {!!query && <button aria-label="Clear search" onClick={() => setQuery("")}><LuX /></button>}
        </div>
        <button className="saved-filter" aria-pressed={onlySaved} onClick={() => setOnlySaved(!onlySaved)}>
          <LuBookmark fill={onlySaved ? "currentColor" : "none"} /> Saved
        </button>
        <label className="sort"><select aria-label="Sort recordings" value={sort} onChange={e => setSort(e.target.value)}>
          <option value="new">Newest first</option><option value="old">Oldest first</option><option value="long">Longest first</option>
        </select><LuChevronDown /></label>
      </div>
    </div>
    <ArchiveStatus />
    <div className={featured && rows.length ? "collection split" : "collection"}>
      {featured && <Featured item={featured} />}
      {rows.length > 0 && <section className="index-list">
        <div className="section-line">
          <h2>{term ? "Search results" : onlySaved ? "Saved recordings" : featured ? "Earlier recordings" : "All recordings"}</h2>
          <span aria-live="polite">{rows.length} {rows.length === 1 ? "recording" : "recordings"}</span>
        </div>
        <Rows items={rows} />
      </section>}
    </div>
    {recordings.length > 0 && !items.length && <div className="empty">
      <h2>{onlySaved && !term ? "Nothing saved yet" : "No matches"}</h2>
      <p>{onlySaved && !term ? "Use the bookmark beside a show to save it on this device." : "Try another title or host."}</p>
      <button className="text-link" onClick={() => {setOnlySaved(false); setQuery("");}}>Show all recordings</button>
    </div>}
  </>;
}
