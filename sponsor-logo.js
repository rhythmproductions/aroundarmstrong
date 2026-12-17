// Sponsor logos, shared by the sponsor page and the thank-you strip on the home page.
// Plain JavaScript, no build step. The details come from the "sponsor" part of a spot in
// sponsor-spots.json: name, logo (a file in /assets/sponsors/) and website (optional).
(function () {
  function sponsorOf(spot) {
    var s = spot && spot.sponsor;
    if (!s || typeof s !== "object") return null;
    var name = typeof s.name === "string" ? s.name.trim() : "";
    var logo = typeof s.logo === "string" ? s.logo.trim() : "";
    var website = typeof s.website === "string" ? s.website.trim() : "";
    if (!name || !/^\/assets\/sponsors\/[A-Za-z0-9._-]+\.(svg|png|jpg|jpeg|webp)$/i.test(logo)) return null;
    if (!/^https:\/\/\S+$/.test(website)) website = "";
    return { name: name.slice(0, 80), logo: logo, website: website };
  }

  // The logo in a white box, linked to the sponsor's website when there is one.
  function logoBox(sponsor) {
    var box = document.createElement(sponsor.website ? "a" : "span");
    box.className = "sponsor-logo";
    if (sponsor.website) {
      box.href = sponsor.website;
      box.target = "_blank";
      box.rel = "noopener";
      box.setAttribute("aria-label", sponsor.name + " (opens their website)");
    }
    var img = document.createElement("img");
    img.src = sponsor.logo;
    img.alt = sponsor.name;
    img.loading = "lazy";
    box.appendChild(img);
    return box;
  }

  window.AASponsor = { sponsorOf: sponsorOf, logoBox: logoBox };
})();
