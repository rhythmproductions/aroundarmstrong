// Tells the sponsor page which segment spots are still open.
//
// Each spot in sponsor-spots.json has its own Stripe payment link, limited to one payment.
// Stripe switches a link off once it has been paid, so an inactive link means the spot is
// taken. There are no webhooks and no database: this asks Stripe about each link when the
// page loads, and the answer is kept for 60 seconds so Stripe isn't asked on every visit.
//
// The Stripe key comes from the STRIPE_RESTRICTED_KEY setting in Netlify. It is never in
// this repo, never logged and never sent to the browser. It only needs read access to
// Payment Links.
import spotsFile from "../../sponsor-spots.json";
import { usableSpots, isOpen, withoutKeys } from "../lib/sponsor-spots.mjs";

const STRIPE_PAYMENT_LINKS = "https://api.stripe.com/v1/payment_links/";
const STRIPE_TIMEOUT_MS = 8000;

// Browsers and Netlify's own cache both keep a good answer for 60 seconds. The last line
// stops made-up query strings from getting around that cache.
const KEEP_60_SECONDS = {
  "Cache-Control": "public, max-age=60",
  "Netlify-CDN-Cache-Control": "public, durable, max-age=60",
  "Netlify-Vary": "query=v",
};

const reply = (status, data, headers) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", ...headers } });

// An error status tells the page to fall back to showing every spot with its button.
const fail = (status, error) => reply(status, { error }, { "Cache-Control": "no-store" });

async function checkSpot(spot, key) {
  const res = await fetch(STRIPE_PAYMENT_LINKS + encodeURIComponent(spot.linkId), {
    headers: { Authorization: "Bearer " + key },
    signal: AbortSignal.timeout(STRIPE_TIMEOUT_MS),
  });
  if (!res.ok) {
    // Only the status and Stripe's short error code go in the log. Stripe's full message
    // can quote part of the key.
    let code = "";
    try {
      const body = await res.json();
      code = (body && body.error && (body.error.code || body.error.type)) || "";
    } catch {
      code = "";
    }
    throw new Error("Stripe answered " + res.status + (code ? " (" + code + ")" : "") + ' for "' + spot.segment + '"');
  }
  const link = await res.json();
  const answer = { segment: spot.segment, url: spot.url, open: isOpen(link) };
  if (spot.price) answer.price = spot.price;
  return answer;
}

export default async (req) => {
  if (req.method !== "GET") return fail(405, "use_get");

  const spots = usableSpots(spotsFile);
  if (spots.length === 0) return reply(200, [], KEEP_60_SECONDS);

  const key = process.env.STRIPE_RESTRICTED_KEY;
  if (!key) return fail(503, "not_configured");

  try {
    const answer = await Promise.all(spots.map((spot) => checkSpot(spot, key)));
    return reply(200, answer, KEEP_60_SECONDS);
  } catch (err) {
    console.error("Sponsor availability check failed: " + withoutKeys(err && err.message));
    return fail(502, "stripe_unavailable");
  }
};

export const config = { path: "/api/sponsor-availability", method: "GET" };
