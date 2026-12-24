// Only a listener credential is used here. Share an in-flight exchange across
// the archive, announcements and chat when a new tab loads.
let token: string | null = null;
let pending: Promise<string> | undefined;

export async function getToken(): Promise<string> {
  const rehearsal = process.env.NEXT_PUBLIC_REHEARSAL === "true";
  const response = await fetch(rehearsal ? "/listener-token" : `${process.env.NEXT_PUBLIC_API_URL}/auth/generate_token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: rehearsal ? undefined : JSON.stringify({ shared_secret: process.env.NEXT_PUBLIC_SHARED_SECRET }),
  });
  if (!response.ok) throw new Error("Listener access unavailable");
  const data = await response.json();
  if (!data.access_token) throw new Error("Listener access unavailable");
  return data.access_token;
}

export async function initializeToken(force = false): Promise<string> {
  if (!force && token) return token;
  if (!pending) {
    pending = getToken().then(value => (token = value)).finally(() => { pending = undefined; });
  }
  return pending;
}

export async function fetchWithAuth(url: string, options: RequestInit = {}, retries = 0): Promise<Response> {
  const send = (value: string) => {
    const headers = new Headers(options.headers);
    headers.set("Authorization", "Bearer " + value);
    return fetch(url, { ...options, headers });
  };
  const used = await initializeToken();
  let response = await send(used);
  if (response.status === 401) response = await send(await initializeToken(token === used));
  if (!response.ok && retries > 0 && response.status >= 500 && (!options.method || options.method === "GET")) {
    await new Promise(resolve => setTimeout(resolve, 750));
    return fetchWithAuth(url, options, retries - 1);
  }
  return response;
}
