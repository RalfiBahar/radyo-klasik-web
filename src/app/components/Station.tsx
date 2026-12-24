"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LuBell, LuMessageCircle, LuRadio, LuX } from "react-icons/lu";
import useAnnouncement from "../hooks/useAnnouncement";
import { PlayerBar } from "./RadioPlayer";
import Chat from "./ChatModal";

const looks = ["Mint", "Paper", "Nocturne"];
function Preview({ change }: { change: (name: string) => void }) {
  const [look, select] = useState("Mint");
  useEffect(() => {
    const load = () => {
      const value = new URLSearchParams(window.location.search).get("look");
      let previous = "";
      try { previous = sessionStorage.getItem("klasik.look") || ""; } catch {}
      const name = looks.find(n => n.toLowerCase() === value) || looks.find(n => n === previous) || looks[0];
      change(name);
      select(name);
      try { sessionStorage.setItem("klasik.look", name); } catch {}
    };
    load();
    window.addEventListener("popstate", load);
    return () => window.removeEventListener("popstate", load);
  }, [change]);
  return <div className="preview-band">
    <strong>PRIVATE REHEARSAL</strong>
    <div role="group" aria-label="Preview design">
      {looks.map(name => <button key={name} aria-pressed={look === name} onClick={() => {
        const url = new URL(window.location.href);
        url.searchParams.set("look", name.toLowerCase());
        window.history.replaceState(null, "", url);
        try { sessionStorage.setItem("klasik.look", name); } catch {}
        change(name);
        select(name);
      }}>{name}</button>)}
    </div>
  </div>;
}

export default function Station({ children, rehearsal }: { children: React.ReactNode; rehearsal: boolean }) {
  const path = usePathname();
  const [look, setLook] = useState("Mint");
  const [panel, setPanel] = useState<"Chat" | "Announcements" | null>(null);
  const modal = useRef<HTMLDialogElement>(null);
  const { announcement, loading, error } = useAnnouncement();
  useEffect(() => {
    if (panel) modal.current?.showModal();
    else modal.current?.close();
  }, [panel]);
  return <div className="station" data-look={look}>
    {rehearsal && <Preview change={setLook} />}
    <header className="mast">
      <div className="frame mast-inner">
        <Link href="/" className="brand" aria-label="Radyo Klasik home">
          <Image alt="Klasik" src="/logo.svg" width={134} height={46} priority />
        </Link>
        <nav aria-label="Main">
          <Link href="/" aria-current={path === "/" ? "page" : undefined}><LuRadio />Live radio</Link>
          <Link href="/recordings" aria-current={path.startsWith("/recordings") ? "page" : undefined}>Archive</Link>
          <Link href="/landing" aria-current={path === "/landing" ? "page" : undefined}>About</Link>
        </nav>
        <div className="head-tools">
          <button aria-label="Announcements" className="bell round" onClick={() => setPanel("Announcements")}>
            <LuBell />{announcement && <i />}
          </button>
          <button className="chat-button" onClick={() => setPanel("Chat")}><LuMessageCircle />Chat</button>
        </div>
      </div>
    </header>
    <main className="frame">
      {path === "/" && announcement && <button className="news" onClick={() => setPanel("Announcements")}>
        <LuBell /><span>{announcement}</span>
      </button>}
      {children}
    </main>
    <dialog ref={modal} aria-labelledby="panel-title" onClose={() => setPanel(null)}
      onClick={e => { if (e.target === modal.current) setPanel(null); }}>
      <div className="dialog-body">
        <div className="section-line">
          <h2 id="panel-title">{panel === "Chat" ? "Listener chat" : "Announcements"}</h2>
          <button className="round" aria-label="Close" onClick={() => setPanel(null)}><LuX /></button>
        </div>
        {panel === "Chat" ? <Chat /> : <p className="notice">{loading ? "Loading…" : error || announcement || "No announcements yet."}</p>}
      </div>
    </dialog>
    <PlayerBar />
  </div>;
}
