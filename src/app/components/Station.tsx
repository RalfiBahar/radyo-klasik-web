"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LuMessageCircle, LuRadio, LuX } from "react-icons/lu";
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
  const [chatOpen, setChatOpen] = useState(false);
  const isLivePage = path === "/";
  const modal = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (chatOpen) modal.current?.showModal();
    else modal.current?.close();
  }, [chatOpen]);
  return <div className="station" data-look={look} data-live={isLivePage}>
    {rehearsal && <Preview change={setLook} />}
    {process.env.NEXT_PUBLIC_PARALLEL === "true" && <div className="preview-band">
      <strong>TEST SITE</strong>
      <a href="https://www.radyoklasik.online/" rel="noreferrer">Listen on the current site ↗</a>
    </div>}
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
          <button className="chat-button" onClick={() => setChatOpen(true)}><LuMessageCircle />Chat</button>
        </div>
      </div>
    </header>
    <main className={isLivePage ? "live-page" : "frame"}>{children}</main>
    <dialog ref={modal} aria-labelledby="panel-title" onClose={() => setChatOpen(false)}
      onClick={e => { if (e.target === modal.current) setChatOpen(false); }}>
      <div className="dialog-body">
        <div className="section-line">
          <h2 id="panel-title">Listener chat</h2>
          <button className="round" aria-label="Close" onClick={() => setChatOpen(false)}><LuX /></button>
        </div>
        {chatOpen && <Chat />}
      </div>
    </dialog>
    <PlayerBar livePage={isLivePage} />
  </div>;
}
