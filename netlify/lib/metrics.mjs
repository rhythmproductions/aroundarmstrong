// Shared code for the site's own visit counter.
// Stores one tiny record per event in Netlify Blobs (built into Netlify, no account needed).
// No names, IP addresses or cookies are stored. A visitor is a random id kept in the browser.

import { getStore } from "@netlify/blobs";

export const metricsStore = () => getStore({ name: "metrics", consistency: "strong" });

const dayFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Vancouver",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

// "2026-11-28", in Armstrong time.
export const dayKey = (date = new Date()) => dayFormat.format(date);

// Last `n` days ending today, oldest first.
export function lastDays(n, now = new Date()) {
  const days = [];
  for (let i = 0; days.length < n && i < n + 3; i++) {
    const d = dayKey(new Date(now.getTime() - i * 86400000));
    if (!days.includes(d)) days.push(d);
  }
  return days.reverse();
}

export const BOT_UA = /bot|crawl|spider|slurp|facebookexternalhit|facebot|preview|headless|lighthouse|pingdom|monitor|curl|wget|python|axios|node-fetch|go-http/i;

const encode = (obj) => Buffer.from(JSON.stringify(obj)).toString("base64url");
const decode = (s) => JSON.parse(Buffer.from(s, "base64url").toString());

// The event lives in the key itself, so a day can be read with one list call.
export async function recordEvent(store, event, now = new Date()) {
  const id = now.getTime().toString(36) + Math.random().toString(36).slice(2, 8);
  await store.set(`e/${dayKey(now)}/${id}.${encode(event)}`, "1");
}

export function sourceOf(referrer, utm) {
  if (utm) {
    const u = utm.toLowerCase();
    if (/^(fb|facebook)/.test(u)) return "Facebook";
    if (/^(ig|instagram)/.test(u)) return "Instagram";
    if (/^(qr|card|board|chamber)/.test(u)) return "QR code";
    return utm.slice(0, 30);
  }
  if (!referrer) return "Direct or typed in";
  let host;
  try { host = new URL(referrer).hostname.replace(/^(www|m|l|lm|mbasic)\./, ""); } catch { return "Direct or typed in"; }
  if (/aroundarmstrong\.(ca|com)$|netlify\.app$/.test(host)) return "Within the site";
  if (/facebook\.com$|fb\.com$|fb\.me$/.test(host)) return "Facebook";
  if (/instagram\.com$/.test(host)) return "Instagram";
  if (/google\./.test(host)) return "Google";
  if (/bing\.com$|duckduckgo\.com$|yahoo\.com$|ecosia\.org$/.test(host)) return "Other search";
  if (/youtube\.com$|youtu\.be$/.test(host)) return "YouTube";
  if (/tiktok\.com$/.test(host)) return "TikTok";
  if (/^t\.co$|x\.com$|twitter\.com$/.test(host)) return "X";
  if (/buttondown/.test(host)) return "Email";
  return host.slice(0, 40);
}

// Clean a path so "/index.html", "/" and "/thanks" vs "/thanks.html" count together.
export function cleanPath(p) {
  if (typeof p !== "string" || !/^\/[a-z0-9/._-]*$/i.test(p)) return "/";
  let out = p.toLowerCase().replace(/\.html$/, "").replace(/\/index$/, "/");
  if (out.length > 1) out = out.replace(/\/$/, "");
  return out.slice(0, 60) || "/";
}

const bump = (map, key, by = 1) => { map[key] = (map[key] || 0) + by; };

function emptyDay() {
  return { views: 0, ids: [], sources: {}, pages: {}, devices: {}, clicks: {}, forms: {}, qr: {} };
}

export async function summarizeDay(store, day) {
  const { blobs } = await store.list({ prefix: `e/${day}/` });
  const out = emptyDay();
  const ids = new Set();
  for (const { key } of blobs) {
    let ev;
    try { ev = decode(key.slice(key.indexOf(".") + 1)); } catch { continue; }
    if (ev.t === "v") {
      out.views++;
      if (ev.v) ids.add(ev.v);
      bump(out.sources, ev.s || "Direct or typed in");
      bump(out.pages, ev.p || "/");
      bump(out.devices, ev.d === "m" ? "Phone" : "Computer or tablet");
    } else if (ev.t === "c") {
      bump(out.clicks, ev.x);
    } else if (ev.t === "f") {
      bump(out.forms, ev.x);
    } else if (ev.t === "q") {
      bump(out.qr, ev.x);
    }
  }
  out.ids = [...ids];
  return out;
}

// Finished days are summed once and saved, so they never need listing again.
export async function getDay(store, day, today) {
  if (day !== today) {
    const saved = await store.get(`r/${day}`, { type: "json" });
    if (saved) return saved;
  }
  const summary = await summarizeDay(store, day);
  if (day !== today) await store.setJSON(`r/${day}`, summary);
  return summary;
}

export async function buildReport(store, nDays, now = new Date()) {
  const days = lastDays(nDays, now);
  const today = dayKey(now);
  const perDay = await Promise.all(days.map((d) => getDay(store, d, today)));
  const total = emptyDay();
  const everyone = new Set();
  const series = perDay.map((s, i) => {
    total.views += s.views;
    s.ids.forEach((id) => everyone.add(id));
    for (const k of ["sources", "pages", "devices", "clicks", "forms", "qr"]) {
      for (const [name, n] of Object.entries(s[k])) bump(total[k], name, n);
    }
    return { day: days[i], views: s.views, visitors: s.ids.length };
  });
  delete total.ids;
  total.visitors = everyone.size;
  return { from: days[0], to: today, days: nDays, series, total };
}

export function sameText(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const ab = Buffer.from(a), bb = Buffer.from(b);
  let diff = ab.length ^ bb.length;
  for (let i = 0; i < Math.max(ab.length, bb.length); i++) diff |= (ab[i] || 0) ^ (bb[i] || 0);
  return diff === 0;
}
