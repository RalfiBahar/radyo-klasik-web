"use client";
import { useEffect, useRef, useState } from "react";
import { LuSend } from "react-icons/lu";
import Cookies from "js-cookie";
import useChat from "../hooks/useChat";

export default function Chat() {
  const [name, setName] = useState("");
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const { messages, fetchMessages, sendMessage, error } = useChat();

  useEffect(() => { setName(Cookies.get("username") || ""); }, []);
  useEffect(() => {
    if (!name) return;
    void fetchMessages();
    const timer = setInterval(fetchMessages, 5000);
    return () => clearInterval(timer);
  }, [name, fetchMessages]);
  useEffect(() => { bottom.current?.scrollIntoView({ block: "nearest" }); }, [messages]);

  if (!name) return (
    <form className="join" onSubmit={event => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const fullName = ["first", "last"].map(k => String(data.get(k)).trim()).join(" ");
      Cookies.set("username", fullName, { expires: 30, sameSite: "lax" });
      setName(fullName);
    }}>
      <p>Your name appears with your messages.</p>
      <label>First name<input required pattern=".*\S.*" maxLength={40} autoComplete="given-name" name="first" placeholder="First Name" /></label>
      <label>Last name<input required pattern=".*\S.*" maxLength={40} autoComplete="family-name" name="last" placeholder="Last Name" /></label>
      <button className="primary">Enter Chat</button>
    </form>
  );
  return <>
    <div className="messages" role="log" aria-label="Chat messages">
      {!messages.length && <p>Start the conversation.</p>}
      {messages.map(m => <article key={m.id}>
        <strong>{m.sender}{m.admin && <small>Studio</small>}</strong>
        <time dateTime={m.timestamp}>{new Date(m.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</time>
        <p>{m.message}</p>
      </article>)}
      <div ref={bottom} />
    </div>
    {error && <p role="alert">{error}</p>}
    <form className="compose" onSubmit={async e => {
      e.preventDefault();
      if (sending || !draft.trim()) return;
      setSending(true);
      if (await sendMessage(draft.trim())) setDraft("");
      setSending(false);
    }}>
      <input aria-label="Message" placeholder="Type your message..." value={draft} onChange={e => setDraft(e.target.value)} disabled={sending} maxLength={1000} />
      <button className="primary" disabled={!draft.trim() || sending} aria-label="Send"><LuSend /></button>
    </form>
  </>;
}
