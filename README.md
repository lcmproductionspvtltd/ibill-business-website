# IBILL Software & Consultancy FZ-LLC website

English and Arabic site with a 3D scroll journey: through a gateway, across the Emirates, over a sea of ledgers and data, into Kerala.
Plain Node.js (20 or newer). No database, no packages to install, nothing loaded from other websites.

## Run on your computer

Double-click `Start website.command` (Mac) or `Start website.bat` (Windows), or run `node server.js`.
Site: http://localhost:3000. Admin panel: http://localhost:3000/admin

## First login to the admin panel

- Username: `admin`
- Password: not written here, because this repository is public. It is in the README of the private `ibill-gateway-website` repository.

This login only opens one page, where you choose your own username and password. After that it stops working. You can change both again
under Settings and backup. The first login is set in `lib/auth.js`. It is stored there in scrambled form only.

On Render's free plan the new login is also cleared by a restart, and the first login works again. Turn on the GitHub backup below to keep it.

## Where things are

| Path | What it holds |
| --- | --- |
| `data/content.json` | All English text |
| `data/content-ar.json` | All Arabic text, in the same shape |
| `data/enquiries.json` | Messages from the contact and careers forms |
| `data/admin.json` | Admin username and scrambled password, once chosen |
| `images/` | All pictures. Admin uploads go to `images/uploads/` |
| `lib/pages.js` | Page templates |
| `lib/*.default.json` | Fallback text for fields missing from the files in `data/` |
| `public/` | Styles, scripts and fonts |
| `src/world.js`, `src/site.js` | 3D world and page behaviour, before building |
| `admin/` | Admin panel |

After editing `src/`, run `npm i --no-save three@0.188.0 lenis@1.3.32 esbuild && npm run build`.
The `images/poster-*.webp` stills show while the 3D loads, and on devices that cannot run it.

## Keep admin edits on Render

Render's free plan clears saved files on every restart or deploy. Set these environment variables and every save is also
committed to a `site-data` branch, then loaded back on start:

- `GITHUB_TOKEN`: a fine-grained token for this repository with Contents read and write
- `GITHUB_REPO`: `owner/repository`

Optional: `SITE_URL` (your own domain), `ADMIN_PASSWORD` (replaces the saved password), `SESSION_SECRET` (keeps admins signed in across restarts).

## Search engines

Every page has its own title, description, canonical address, language links and structured data. The site also serves `/sitemap.xml`, `/robots.txt`,
`/feed.xml` (blog), `/site.webmanifest` and `/llms.txt`. Titles and descriptions can be changed in the admin panel under Search (SEO).

## Forgot the admin password

    node -e "require('./lib/auth').reset()"

This brings back the first login above.

Copyright IBILL Software & Consultancy FZ-LLC. All rights reserved.
three.js and Lenis are used under the MIT licence. Bricolage Grotesque, Instrument Serif, Manrope and Noto Kufi Arabic are used under the SIL Open Font License.
