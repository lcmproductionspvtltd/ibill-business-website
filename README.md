# IBILL Software & Consultancy FZ-LLC website

Multi-page site in English and Arabic with a three.js scroll journey through space between India and the UAE, a light and a dark theme, plus an admin panel.
The site opens in the dark theme. The sun and moon button in the header switches the page sections (space itself is always dark), and the choice is remembered on that device.
Pages: home, about, services (one page each), products (one page each), projects (shown once the first one is added), maintenance charges, blog, careers, questions, privacy and contact. Arabic pages live under `/ar`.
Plain Node.js (20 or newer). No database and no packages to install.

## Run on your computer, without internet

Double-click `Start website.command` (Mac) or `Start website.bat` (Windows), or run `node server.js`. Everything the
site uses is in this folder: fonts, pictures, 3D and text. It loads nothing from any other website.

Open http://localhost:3000 for the site and http://localhost:3000/admin for the admin panel.

To get a copy that opens by double-clicking `index.html`, with nothing installed, run `node tools/offline.js`. It has every
page and the 3D. The admin panel and the forms are not part of it, because they need the running site.

## Where things are

| Path | What it holds |
| --- | --- |
| `data/content.json` | All English text |
| `data/content-ar.json` | All Arabic text, in the same shape |
| `data/enquiries.json` | Messages from the contact and careers forms |
| `data/admin.json` | Admin username and scrambled password |
| `images/` | All pictures. Admin uploads go to `images/uploads/` |
| `lib/pages.js` | Page templates |
| `lib/lists.js` | Services, products, projects, clients, team, blog and roles: ids and copying new entries to Arabic |
| `public/` | Styles, scripts, fonts |
| `src/world.js` | 3D scene source. After editing it, run `npm i --no-save three@0.188.0 esbuild && npm run build:3d` |
| `admin/` | Admin panel |
| `images/poster-*.webp` | Stills of the tour and the nine service scenes, shown while the 3D loads, or on devices without 3D |

## Keep admin edits on Render

Render's free plan clears saved files on every restart or deploy. Set these environment variables and every
save is also committed to a `site-data` branch, then loaded back on start:

- `GITHUB_TOKEN`: a fine-grained token for this repository with Contents read and write
- `GITHUB_REPO`: `owner/repository`

Optional: `SITE_URL` is the public address (for example `https://www.example.com`). Set it when you connect your own
domain, so search engines get the right links. `ADMIN_PASSWORD` replaces the saved password. `SESSION_SECRET` keeps admins signed in across restarts.

## Forgot the admin password

    node -e "require('./lib/auth').setPassword('your-new-password')"

Copyright IBILL Software & Consultancy FZ-LLC. All rights reserved.
