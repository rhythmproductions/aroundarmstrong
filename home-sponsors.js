// Home page: the thank-you strip of sponsor logos. Shows a card for each segment that has
// a sponsor in sponsor-spots.json, and stays hidden while there are none.
(function () {
  var box = document.getElementById("sponsor-thanks");
  var cards = document.getElementById("sponsor-cards");
  if (!box || !cards || !window.fetch || !window.AASponsor) return;

  fetch("/sponsor-spots.json").then(function (res) {
    if (!res.ok) throw new Error("no spots file");
    return res.json();
  }).then(function (file) {
    var spots = Array.isArray(file) ? file : (file && Array.isArray(file.spots) ? file.spots : []);
    var shown = 0;
    spots.forEach(function (spot) {
      var sponsor = window.AASponsor.sponsorOf(spot);
      if (!sponsor || typeof spot.segment !== "string" || !spot.segment.trim()) return;
      var card = document.createElement("li");
      card.className = "sponsor-card";
      var title = document.createElement("span");
      title.className = "sponsor-card__segment";
      title.textContent = spot.segment.trim();
      card.appendChild(title);
      card.appendChild(window.AASponsor.logoBox(sponsor));
      cards.appendChild(card);
      shown += 1;
    });
    if (shown > 0) box.hidden = false;
  }).catch(function () { /* the strip just stays hidden */ });
})();
