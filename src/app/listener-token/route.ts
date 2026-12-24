// The private stack is same-origin. Only the listener server has the
// rehearsal bootstrap secret. It exchanges it for a listener-only token.
export async function POST() {
  const secret = process.env.REHEARSAL_TOKEN_SECRET;
  if (process.env.NEXT_PUBLIC_REHEARSAL !== "true" || !secret) {
    return new Response(null, { status: 404 });
  }
  const result = await fetch("http://api:8001/auth/generate_token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ shared_secret: secret }),
    cache: "no-store",
  });
  if (!result.ok) return new Response(null, { status: 502 });
  const { access_token } = await result.json();
  return Response.json({ access_token }, { headers: { "Cache-Control": "no-store" } });
}
