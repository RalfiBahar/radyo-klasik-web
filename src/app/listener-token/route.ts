// Only the server may exchange this deployment's bootstrap credential.
// Never accept a destination, headers or credential from the browser.
export async function POST() {
  const rehearsal = process.env.NEXT_PUBLIC_REHEARSAL === "true";
  const secret = rehearsal ? process.env.REHEARSAL_TOKEN_SECRET : process.env.LISTENER_TOKEN_SECRET;
  const api = rehearsal ? "http://api:8001" : process.env.NEXT_PUBLIC_API_URL;
  if (!secret || !api) return new Response(null, { status: 503 });
  try {
    const url = new URL("/auth/generate_token", api);
    if (!rehearsal && url.protocol !== "https:") return new Response(null, { status: 503 });
    const result = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ shared_secret: secret }),
      redirect: "error",
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (result.ok) {
      const { access_token } = await result.json();
      if (typeof access_token === "string" && access_token) {
        return Response.json({ access_token }, { headers: { "Cache-Control": "no-store" } });
      }
    }
  } catch { /* Keep upstream details out of the response. */ }
  return new Response(null, { status: 502 });
}
