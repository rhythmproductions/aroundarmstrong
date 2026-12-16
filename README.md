# Around Armstrong

The weekly show about what's going on around Armstrong and Spallumcheen. New episode every Monday.

This is the show's website, aroundarmstrong.ca. Plain HTML and CSS, no build step. Netlify deploys the repo root.

## Updating

- **New episode:** in `index.html`, find the `Update this Facebook video URL every Monday` comment in the Latest episode section and change the `data-href` on the `fb-post` div to the new post's URL.
- **Mailing list:** the sign-up form posts to Buttondown (username `AroundArmstrong`). The submission form's checkbox is handled by `netlify/functions/submission-created.js`, which needs `BUTTONDOWN_API_KEY` set in Netlify's environment variables.
- **Submission form:** the type picker comes first and `form.js` shows only that type's fields. Hidden fields are disabled, so they keep what was typed but aren't sent. Pet of the week has its own fields (`pet_name`, `pet_about`). Photo of the week uses the standard fields, with the photo required. Every type has the consent box right above the photo upload; the upload stays locked until it's ticked. Each submission saves `consent`, `consent_text` and `consent_at`. Netlify's own timestamp on the submission is the server-side record of when it arrived.
- **Christmas lights (seasonal):** a submission type with its own fields. The helper line and deadline are in `index.html`. Each one is sent with a hidden `tag` of `christmas-lights`, plus `lights_address` and `lights_show_address`. The address is only sent when the box under it is ticked, and that box arrives as `lights_show_address: yes`, so only show an address that comes with that yes. The weekly email box is hidden for this type. To take the type down after the deadline, remove its `<option>` from the dropdown in `index.html`.
- **Sponsor page:** `/sponsor/` (`sponsor/index.html` and `sponsor.js`) lists the segment spots in `sponsor-spots.json`. Each spot has its own Stripe payment link, limited to one payment, and Stripe switches a link off once it has been paid. `netlify/functions/sponsor-availability.mjs` (served at `/api/sponsor-availability`) asks Stripe whether each link is still active, and the page shows the count, a button for each open spot and Taken for the rest. The answer is kept for 60 seconds. If the check fails, the page shows every spot with its button and no count. A spot that still has a `REPLACE` placeholder in `sponsor-spots.json` is left off the page. Each spot's `price` in that file is only the label shown beside it; the amount charged is whatever its Stripe link is set to. The function needs `STRIPE_RESTRICTED_KEY` in Netlify's environment variables: a restricted key with read access to Payment Links and nothing else. Never put a Stripe key in this repo. After a payment, Stripe should send people to `/sponsor/thanks`. The blue strip above the footer on the home page and the footer link both point to `/sponsor/`; the strip has a comment in `index.html` that says how to take it down.
- **Sponsor wait list:** the form under the spots on `/sponsor/` is a second Netlify form, named `sponsor-waitlist`, with `name`, `email`, `segment` and `comment`. People land on `/sponsor/waitlist-thanks` after sending it. The segment names in its pulldown are typed by hand, so keep them the same as `sponsor-spots.json`. `submission-created.js` leaves these entries alone, since the form has no consent box and no weekly email tick.
- **Site metrics:** `stats.js` sends page visits, outside-link clicks and form sends to `/api/ping` (`netlify/functions/ping.mjs`), which saves them in Netlify Blobs. The admin page at `/admin/` asks for a passcode, which `/api/stats` checks against the `ADMIN_PASSCODE` setting in Netlify (it is not in this repo). No names, IP addresses or cookies are stored. A browser that has opened the admin page stops counting itself.
- **Short links:** `/follow`, `/card`, `/board` and `/chamber` go through `netlify/functions/qr.mjs`, which counts the scan and then sends people to the Facebook page.
- **Copy:** edit `index.html`. Bios and tagline match the social accounts; keep them in sync.
- **Colours and type:** `styles.css`. Green `#1F5F3A`, cream `#F2EAD3`, Anton for headings, Barlow Semi Condensed for body.
- **Logo files:** `assets/`. The pin SVGs are recolourable.

Produced by Rhythm Productions.

## Credits

Footer platform icons from Simple Icons (simpleicons.org), CC0.
