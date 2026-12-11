export const config = { path: "/api/*" };

const UPSTREAM = "https://auth.roblox.com";

export default async (req: Request, ctx: any) => {
  const url = new URL(req.url);
  const cors: Record<string, string> = {
    "access-control-allow-origin": url.origin,
    "access-control-allow-credentials": "true",
    "access-control-allow-headers": "content-type,accept",
    "access-control-allow-methods": "GET,POST,OPTIONS",
  };
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

  const headers = new Headers(req.headers);
  headers.delete("origin");
  headers.delete("referer");
  headers.set("host", "auth.roblox.com");

  const r = await fetch(UPSTREAM + url.pathname.replace(/^\/api/, "") + url.search, {
    method: req.method,
    headers,
    body: req.method === "GET" || req.method === "HEAD" ? undefined : req.body,
    redirect: "manual",
  });

  const out = new Headers();
  r.headers.forEach((v, k) => {
    if (!["set-cookie", "content-encoding", "content-length", "transfer-encoding"].includes(k)) out.set(k, v);
  });

  const jar: string[] =
    (r.headers as any).getSetCookie?.() ??
    (r.headers.get("set-cookie") ? [r.headers.get("set-cookie")!] : []);
  for (const c of jar) out.append("set-cookie", c.replace(/;\s*domain=[^;]+/gi, ""));

  for (const [k, v] of Object.entries(cors)) out.set(k, v);
  return new Response(r.body, { status: r.status, headers: out });
};
