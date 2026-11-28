// Sends the metrics report to the admin page. The passcode is checked here, on the server,
// against the ADMIN_PASSCODE setting in Netlify. It is never in the site's code.
import { metricsStore, buildReport, sameText } from "../lib/metrics.mjs";

const json = (status, data) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

export default async (req) => {
  if (req.method !== "POST") return json(405, { error: "Use POST." });

  const passcode = process.env.ADMIN_PASSCODE;
  if (!passcode) return json(503, { error: "The admin passcode isn't set up yet." });

  let body;
  try { body = await req.json(); } catch { return json(400, { error: "Bad request." }); }

  if (!sameText(body.code, passcode)) {
    await new Promise((r) => setTimeout(r, 800)); // slows down guessing
    return json(401, { error: "That passcode didn't work." });
  }

  const days = [7, 30, 90].includes(body.days) ? body.days : 30;
  try {
    return json(200, await buildReport(metricsStore(), days));
  } catch (err) {
    console.log("Report failed:", err.message);
    return json(500, { error: "Couldn't load the numbers. Try again in a minute." });
  }
};

export const config = { path: "/api/stats" };
