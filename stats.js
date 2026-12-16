// Counts visits, button clicks and form sends for the admin page.
// No cookies, no names, no IP addresses. Each browser gets a random id so repeat visits
// aren't counted as new people. Visits from a browser that has opened the admin page are skipped.
(function () {
  var store;
  try { store = window.localStorage; } catch (e) { store = null; }
  try { if (store && store.getItem("aa_admin") === "1") return; } catch (e) {}

  var vid = "";
  try {
    vid = store && store.getItem("aa_vid");
    if (!vid) {
      vid = Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
      if (store) store.setItem("aa_vid", vid);
    }
  } catch (e) { vid = ""; }

  function send(data) {
    data.v = vid;
    var body = JSON.stringify(data);
    try {
      if (navigator.sendBeacon && navigator.sendBeacon("/api/ping", new Blob([body], { type: "text/plain" }))) return;
    } catch (e) {}
    try { fetch("/api/ping", { method: "POST", body: body, keepalive: true }).catch(function () {}); } catch (e) {}
  }

  // The visit
  var q = new URLSearchParams(location.search);
  send({
    t: "v",
    p: location.pathname,
    r: document.referrer || "",
    u: q.get("utm_source") || q.get("ref") || (q.has("fbclid") ? "facebook" : ""),
    d: window.matchMedia && window.matchMedia("(max-width: 768px)").matches ? "m" : "d"
  });

  // Clicks on links that leave the page: Follow buttons, footer icons, email, Chamber, and so on.
  function platform(a) {
    var href = a.getAttribute("href") || "";
    if (/^mailto:/i.test(href)) return "email";
    if (/^tel:/i.test(href)) return "phone";
    var u;
    try { u = new URL(href, location.href); } catch (e) { return null; }
    if (u.hostname === location.hostname) return null;
    var host = u.hostname.replace(/^(www|m)\./, "");
    if (/facebook\.com$/.test(host)) return /your-country-news/i.test(u.pathname) ? "yourcountrynews" : "facebook";
    if (/youtube\.com$|youtu\.be$/.test(host)) return "youtube";
    if (/instagram\.com$/.test(host)) return "instagram";
    if (/tiktok\.com$/.test(host)) return "tiktok";
    if (/^x\.com$|twitter\.com$/.test(host)) return "x";
    if (/aschamber\.com$/.test(host)) return "chamber";
    if (/rhythmproductions\.ca$/.test(host)) return "rhythm";
    return host.split(".")[0].slice(0, 20);
  }
  function area(a) {
    if (a.closest("header")) return "top";
    if (a.closest("footer")) return "footer";
    if (a.closest("#latest")) return "video";
    var s = a.closest("section[id]");
    return s ? s.id.slice(0, 15) : "page";
  }
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest && e.target.closest("a[href]");
    if (!a) return;
    var p = platform(a);
    if (p) send({ t: "c", x: area(a) + "-" + p });
  }, true);

  // Form sends. This runs after the form's own checks, so blocked sends aren't counted.
  document.addEventListener("submit", function (e) {
    if (e.defaultPrevented) return;
    var f = e.target;
    if (f.id === "submission-form") {
      var type = f.querySelector('[name="type"]');
      send({ t: "f", x: "form " + ((type && type.value) || "unknown").toLowerCase().replace(/[^a-z0-9 -]/g, "") });
      var nl = f.querySelector('[name="newsletter"]');
      // Disabled means the box is switched off for this type, so a leftover tick doesn't count.
      if (nl && nl.checked && !nl.disabled) send({ t: "f", x: "email signup checkbox" });
    } else if (f.classList.contains("signup__form")) {
      send({ t: "f", x: "email signup form" });
    } else if (f.id === "waitlist-form") {
      send({ t: "f", x: "form sponsor wait list" });
    }
  });
})();
