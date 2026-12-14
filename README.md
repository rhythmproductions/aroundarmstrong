# Around Armstrong

The weekly show about what's going on around Armstrong and Spallumcheen. New episode every Monday.

This is the show's website, aroundarmstrong.ca. Plain HTML and CSS, no build step. Netlify deploys the repo root.

## Updating

- **New episode:** in `index.html`, find the `Update this Facebook video URL every Monday` comment in the Latest episode section and change the `data-href` on the `fb-post` div to the new post's URL.
- **Mailing list:** the sign-up form posts to Buttondown (username `AroundArmstrong`). The submission form's checkbox is handled by `netlify/functions/submission-created.js`, which needs `BUTTONDOWN_API_KEY` set in Netlify's environment variables.
- **Submission form:** the type picker comes first and `form.js` shows only that type's fields. Hidden fields are disabled, so they keep what was typed but aren't sent. Pet of the week has its own fields (`pet_name`, `pet_about`). Photo of the week uses the standard fields, with the photo required. Every type has the consent box right above the photo upload; the upload stays locked until it's ticked. Each submission saves `consent`, `consent_text` and `consent_at`. Netlify's own timestamp on the submission is the server-side record of when it arrived.
- **Christmas lights (seasonal):** a submission type with its own fields. The helper line and deadline are in `index.html`. Each one is sent with a hidden `tag` of `christmas-lights`, plus `lights_address` and `lights_show_address`. The address is only sent when the box under it is ticked, and that box arrives as `lights_show_address: yes`, so only show an address that comes with that yes. The weekly email box is hidden for this type. To take the type down after the deadline, remove its `<option>` from the dropdown in `index.html`.
- **Site metrics:** `stats.js` sends page visits, outside-link clicks and form sends to `/api/ping` (`netlify/functions/ping.mjs`), which saves them in Netlify Blobs. The admin page at `/admin/` asks for a passcode, which `/api/stats` checks against the `ADMIN_PASSCODE` setting in Netlify (it is not in this repo). No names, IP addresses or cookies are stored. A browser that has opened the admin page stops counting itself.
- **Short links:** `/follow`, `/card`, `/board` and `/chamber` go through `netlify/functions/qr.mjs`, which counts the scan and then sends people to the Facebook page.
- **Copy:** edit `index.html`. Bios and tagline match the social accounts; keep them in sync.
- **Colours and type:** `styles.css`. Green `#1F5F3A`, cream `#F2EAD3`, Anton for headings, Barlow Semi Condensed for body.
- **Logo files:** `assets/`. The pin SVGs are recolourable.

Produced by Rhythm Productions.

## Credits

Footer platform icons from Simple Icons (simpleicons.org), CC0.
