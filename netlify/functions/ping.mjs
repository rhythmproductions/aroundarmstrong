// Receives one visit, click or form event from stats.js and stores it.
import { metricsStore, recordEvent, sourceOf, cleanPath, BOT_UA } from "../lib/metrics.mjs";

const reply = (status) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

export default async (req) => {
  if (req.method !== "POST") return reply(405);
  if (BOT_UA.test(req.headers.get("user-agent") || "")) return reply(204);

  let body;
  try {
    const text = await req.text();
    if (text.length > 2000) return reply(413);
    body = JSON.parse(text);
  } catch {
    return reply(400);
  }

  const str = (v, n) => (typeof v === "string" ? v.slice(0, n) : "");
  const visitor = /^[a-z0-9]{6,40}$/.test(body.v) ? body.v : "";
  let event;

  if (body.t === "v") {
    event = { t: "v", v: visitor, p: cleanPath(body.p), s: sourceOf(str(body.r, 300), str(body.u, 40)), d: body.d === "m" ? "m" : "d" };
  } else if (body.t === "c" || body.t === "f") {
    const x = str(body.x, 40).toLowerCase();
    if (!/^[a-z0-9 -]{1,40}$/.test(x)) return reply(400);
    event = { t: body.t, v: visitor, x };
  } else {
    return reply(400);
  }

  try {
    await recordEvent(metricsStore(), event);
  } catch (err) {
    console.log("Could not save metric:", err.message);
  }
  return reply(204);
};

export const config = { path: "/api/ping" };
