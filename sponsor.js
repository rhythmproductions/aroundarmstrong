// Sponsor page: shows which segment spots are still open.
// Plain JavaScript, no build step.
//
// It asks /api/sponsor-availability, which checks each spot's Stripe payment link.
// If that check fails, every spot is shown with its button and the count is hidden.
// Stripe itself refuses a link that has already been paid, so a spot can't be sold twice.
(function () {
  var list = document.getElementById("spot-list");
  var tally = document.getElementById("spot-tally");
  if (!list || !tally || !window.fetch || !window.Promise) return;

  var WAIT_MS = 9000;

  function isHttps(text) {
    return typeof text === "string" && /^https:\/\/\S+$/.test(text);
  }

  // Spots that are ready to show, straight from sponsor-spots.json. Anything still
  // holding a REPLACE placeholder is left off.
  function usable(file) {
    var spots = Array.isArray(file) ? file : (file && Array.isArray(file.spots) ? file.spots : []);
    return spots.filter(function (s) {
      return s && typeof s.segment === "string" && s.segment.trim() &&
        isHttps(s.url) && s.url.indexOf("REPLACE") === -1 &&
        typeof s.linkId === "string" && s.linkId.indexOf("REPLACE") === -1;
    });
  }

  // known is true when Stripe was reached, so "open" and "taken" can be trusted.
  function render(spots, known, file) {
    // Sponsor details come from the spots file, matched by each spot's payment address.
    var sponsors = {};
    // A spot marked closed in the file isn't for sale right now; it shows its message instead.
    var closed = {};
    (file || []).forEach(function (f) {
      var sp = window.AASponsor ? window.AASponsor.sponsorOf(f) : null;
      if (sp && typeof f.url === "string") sponsors[f.url] = sp;
      if (typeof f.closed === "string" && f.closed.trim() && typeof f.url === "string") closed[f.url] = f.closed.trim().slice(0, 200);
    });
    var shown = spots.filter(function (s) {
      return s && typeof s.segment === "string" && s.segment.trim() && isHttps(s.url);
    });

    while (list.firstChild) list.removeChild(list.firstChild);
    var open = 0;

    shown.forEach(function (s) {
      var sponsor = sponsors[s.url] || null;
      // Without a live answer from Stripe, a spot with a sponsor in the file counts as taken.
      var closedNote = sponsor ? "" : (closed[s.url] || "");
      var isOpen = !closedNote && (known ? s.open === true : !sponsor);
      var item = document.createElement("li");
      item.className = "spot" + (isOpen ? "" : " spot--taken");

      var segment = s.segment.trim();
      var price = typeof s.price === "string" ? s.price.trim() : "";

      var info = document.createElement("span");
      info.className = "spot__info";
      var name = document.createElement("span");
      name.className = "spot__name";
      name.textContent = segment;
      info.appendChild(name);
      // The price is only shown while the spot can still be bought.
      if (isOpen && price) {
        var cost = document.createElement("span");
        cost.className = "spot__price";
        cost.textContent = price;
        info.appendChild(cost);
      }
      item.appendChild(info);

      if (isOpen) {
        open += 1;
        var link = document.createElement("a");
        link.className = "btn btn--solid";
        link.href = s.url;
        link.textContent = "Sponsor this segment";
        // Every button reads the same, so screen readers get the segment name and price too.
        link.setAttribute("aria-label", "Sponsor this segment: " + segment + (price ? ", " + price : ""));
        item.appendChild(link);
      } else if (closedNote) {
        item.className += " spot--closed";
        var note = document.createElement("a");
        note.className = "spot__closed";
        note.href = "#wait-list";
        note.textContent = closedNote;
        item.appendChild(note);
      } else if (sponsor) {
        item.className += " spot--sponsored";
        var by = document.createElement("span");
        by.className = "spot__by";
        var label = document.createElement("span");
        label.className = "spot__by-label";
        label.textContent = "Sponsored by";
        by.appendChild(label);
        by.appendChild(window.AASponsor.logoBox(sponsor));
        item.appendChild(by);
      } else {
        var taken = document.createElement("span");
        taken.className = "spot__taken";
        taken.textContent = "Taken";
        item.appendChild(taken);
      }
      list.appendChild(item);
    });

    if (known && open > 0) {
      tally.textContent = open + " of " + shown.length + (shown.length === 1 ? " spot open" : " spots open");
      tally.hidden = false;
    } else {
      tally.textContent = "";
      tally.hidden = true;
    }
  }

  function getJson(url) {
    return fetch(url).then(function (res) {
      if (!res.ok) throw new Error("status " + res.status);
      return res.json();
    });
  }

  function withTimeLimit(promise, ms) {
    return new Promise(function (resolve, reject) {
      var timer = setTimeout(function () { reject(new Error("timed out")); }, ms);
      promise.then(
        function (value) { clearTimeout(timer); resolve(value); },
        function (err) { clearTimeout(timer); reject(err); }
      );
    });
  }

  // The spots file is read every time, so an old saved answer from the check can be spotted.
  var spotsFile = getJson("/sponsor-spots.json").then(usable, function () { return null; });

  withTimeLimit(Promise.all([getJson("/api/sponsor-availability"), spotsFile]), WAIT_MS)
    .then(function (both) {
      var spots = both[0], ready = both[1];
      if (!Array.isArray(spots)) throw new Error("unexpected answer");
      // If the check left out a spot that the file has ready, its answer is out of date
      // (for example the key isn't set yet), so show every spot with its button instead.
      if (ready) {
        var named = {};
        spots.forEach(function (s) { if (s && typeof s.url === "string") named[s.url] = true; });
        for (var i = 0; i < ready.length; i += 1) {
          if (!named[ready[i].url]) throw new Error("out of date");
        }
      }
      render(spots, true, ready);
    })
    .catch(function () {
      // The check failed. Show every spot with its button and no count.
      return spotsFile.then(function (ready) {
        if (!ready) throw new Error("no spots file");
        render(ready, false, ready);
      });
    })
    .catch(function () {
      // Nothing could be loaded. The list stays empty and the phone number is still on the page.
    });
})();
