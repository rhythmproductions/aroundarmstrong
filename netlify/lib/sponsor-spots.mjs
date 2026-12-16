// Shared rules for the sponsor spots, used by netlify/functions/sponsor-availability.mjs.

const LINK_ID = /^plink_[A-Za-z0-9]+$/;

function isHttpsAddress(text) {
  try {
    return new URL(text).protocol === "https:";
  } catch {
    return false;
  }
}

// Picks out the spots that are ready to show. sponsor-spots.json holds either an object
// with a "spots" list or just the list. A spot that still has a REPLACE placeholder, or
// that is missing its segment name, link ID or address, is left out. The price is only a
// label for the page, so a spot without one is still shown.
export function usableSpots(file) {
  const list = Array.isArray(file) ? file : file && Array.isArray(file.spots) ? file.spots : [];
  const ready = [];
  for (const spot of list) {
    if (!spot || typeof spot !== "object") continue;
    const segment = typeof spot.segment === "string" ? spot.segment.trim() : "";
    const linkId = typeof spot.linkId === "string" ? spot.linkId.trim() : "";
    const url = typeof spot.url === "string" ? spot.url.trim() : "";
    if (!segment || !linkId || !url) continue;
    if (linkId.includes("REPLACE") || url.includes("REPLACE")) continue;
    if (!LINK_ID.test(linkId) || !isHttpsAddress(url)) continue;
    const price = typeof spot.price === "string" ? spot.price.trim().slice(0, 40) : "";
    ready.push({ segment, linkId, url, price });
  }
  return ready;
}

// A spot is open while its payment link is active. Stripe switches a link off by itself
// once it reaches its payment limit. The count is checked as well, in case the switch
// lags behind the payment.
export function isOpen(link) {
  if (!link || link.active !== true) return false;
  const sessions = link.restrictions && link.restrictions.completed_sessions;
  if (sessions && typeof sessions.limit === "number" && typeof sessions.count === "number" && sessions.count >= sessions.limit) {
    return false;
  }
  return true;
}

// Keeps anything that looks like a Stripe key out of the logs.
export function withoutKeys(text) {
  return String(text).replace(/\b[rs]k_(live|test)_[A-Za-z0-9]+/g, "[key hidden]");
}
