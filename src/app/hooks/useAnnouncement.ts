import { useState, useEffect } from "react";
import { fetchWithAuth } from "../helpers/token";

export default function useAnnouncement() {
  const [announcement, setAnnouncement] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    async function refresh() {
      try {
        const response = await fetchWithAuth(`${process.env.NEXT_PUBLIC_API_URL}/recording/announcement`);
        if (!response.ok && response.status !== 404) throw new Error();
        const value = response.ok ? (await response.json()).announcement : null;
        if (active) { setAnnouncement(value); setError(null); }
      } catch {
        if (active) setError("Announcements are currently unavailable.");
      } finally { if (active) setLoading(false); }
    }
    void refresh();
    const timer = setInterval(() => { if (!document.hidden) void refresh(); }, 60000);
    return () => { active = false; clearInterval(timer); };
  }, []);
  return { announcement, loading, error };
}
