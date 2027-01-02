"use client";
import { createContext, useContext, useState, useCallback, useEffect, useRef } from "react";
import { fetchWithAuth } from "../helpers/token";
import type { Recording } from "../types";

type Archive = {
  recordings: Recording[];
  recordingsLoaded: boolean;
  loadFailed: boolean;
  fetchRecordings: () => Promise<void>;
  saved: string[];
  toggleSaved: (id: string) => void;
};
const RecordingsContext = createContext<Archive | null>(null);
const savedKey = "klasik.saved";
const archiveLimit = 8;

export function RecordingsProvider({ children }: { children: React.ReactNode }) {
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [recordingsLoaded, setRecordingsLoaded] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saved, setSaved] = useState<string[]>([]);
  const inFlight = useRef(false);

  const fetchRecordings = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setLoadFailed(false);
    try {
      const response = await fetchWithAuth(`${process.env.NEXT_PUBLIC_API_URL}/recording/recordings?limit=${archiveLimit}`, {}, 1);
      if (!response.ok) throw new Error("Archive unavailable");
      const data = await response.json();
      if (!Array.isArray(data.recordings)) throw new Error("Invalid archive");
      // The API orders by recording date, newest first. Count the featured show too.
      setRecordings(data.recordings.slice(0, archiveLimit));
    } catch {
      setLoadFailed(true);
    } finally {
      inFlight.current = false;
      setRecordingsLoaded(true);
    }
  }, []);

  useEffect(() => {
    try {
      const list = JSON.parse(localStorage.getItem(savedKey) || "[]");
      if (Array.isArray(list)) setSaved(list.filter(id => typeof id === "string"));
    } catch { /* Private browsing can restrict storage. */ }
    void fetchRecordings();
    const refresh = () => { if (!document.hidden) void fetchRecordings(); };
    document.addEventListener("visibilitychange", refresh);
    const timer = setInterval(refresh, 120000);
    return () => {
      document.removeEventListener("visibilitychange", refresh);
      clearInterval(timer);
    };
  }, [fetchRecordings]);

  function toggleSaved(id: string) {
    const next = saved.includes(id) ? saved.filter(item => item !== id) : [...saved, id];
    setSaved(next);
    try { localStorage.setItem(savedKey, JSON.stringify(next)); } catch { /* Session only. */ }
  }
  return (
    <RecordingsContext.Provider value={{ recordings, recordingsLoaded, fetchRecordings, loadFailed, saved, toggleSaved }}>
      {children}
    </RecordingsContext.Provider>
  );
}
export function useRecordings() {
  const value = useContext(RecordingsContext);
  if (!value) throw new Error("Missing recordings provider");
  return value;
}
