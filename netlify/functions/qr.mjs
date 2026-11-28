// The printed QR codes point at these short links. Count the scan, then send people to the
// Facebook Page. The redirect always happens, even if counting fails.
import { metricsStore, recordEvent, BOT_UA } from "../lib/metrics.mjs";

const DESTINATION = "https://www.facebook.com/aroundarmstrong";

export default async (req) => {
  const code = new URL(req.url).pathname.replace(/\//g, "").toLowerCase().slice(0, 20);
  if (!BOT_UA.test(req.headers.get("user-agent") || "")) {
    try {
      await Promise.race([
        recordEvent(metricsStore(), { t: "q", x: code }),
        new Promise((resolve) => setTimeout(resolve, 1500)),
      ]);
    } catch (err) {
      console.log("Could not count QR scan:", err.message);
    }
  }
  return new Response(null, { status: 302, headers: { Location: DESTINATION, "Cache-Control": "no-store" } });
};

export const config = {
  path: ["/follow", "/follow/", "/card", "/card/", "/board", "/board/", "/chamber", "/chamber/"],
};
