const AUTH = "https://auth.roblox.com";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

function h(cookie: string, csrf: string) {
  const o: Record<string, string> = {
    "content-type": "application/json",
    accept: "application/json, text/plain, */*",
    "user-agent": UA,
    origin: "https://www.roblox.com",
    referer: "https://www.roblox.com/",
  };
  if (cookie) o.cookie = cookie;
  if (csrf) o["x-csrf-token"] = csrf;
  return o;
}

async function getCsrf(cookie: string) {
  const r = await fetch(`${AUTH}/v2/login`, { method: "POST", headers: h(cookie, ""), body: "{}" });
  return r.headers.get("x-csrf-token") ?? "";
}

function fixCookies(res: Response) {
  const raw = (res.headers as any).getSetCookie?.()
    ?? (res.headers.get("set-cookie") ? [res.headers.get("set-cookie")!] : []);
  return raw.map((v) => {
    let out = v.replace(/;\s*domain=[^;]*/gi, "");
    out = out.replace(/;\s*samesite=[^;]*/gi, "");
    if (!/;\s*path=/i.test(out)) out += "; Path=/";
    return out + "; SameSite=Lax; Secure";
  });
}

export default async (req: Request) => {
  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/api/, "") || "/";
  const cookie = req.headers.get("cookie") ?? "";

  if (path === "/_cookie") {
    const m = cookie.match(/\.ROBLOSECURITY=([^;]+)/);
    return Response.json({ cookie: m ? decodeURIComponent(m[1]) : null });
  }
  if (req.method === "OPTIONS") return new Response(null, { status: 204 });

  const body = req.method === "GET" || req.method === "HEAD" ? undefined : await req.text();
  const target = `${AUTH}${path}${url.search}`;
  const send = (csrf: string) => fetch(target, { method: req.method, headers: h(cookie, csrf), body });

  let csrf = req.headers.get("x-csrf-token") ?? "";
  if (!csrf && req.method === "POST") csrf = await getCsrf(cookie);

  let res = await send(csrf);
  if (res.status === 403) {
    const fresh = res.headers.get("x-csrf-token");
    if (fresh && fresh !== csrf) res = await send(fresh);
  }

  const headers = new Headers();
  headers.set("content-type", res.headers.get("content-type") ?? "application/json");
  headers.set("cache-control", "no-store");
  for (const c of fixCookies(res)) headers.append("set-cookie", c);

  return new Response(await res.text(), { status: res.status, headers });
};
