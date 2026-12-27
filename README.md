# IBILL Software & Consultancy FZ-LLC website

Company website in English and Arabic with a dark and a light theme, and an admin panel that controls every page.
Plain Node.js (20 or newer). No database, no packages to install, nothing loaded from other websites.

Pages: Home, About, Services, Products, Projects, Maintenance, Blog, Clients, Teams, Careers, Contact, plus a page for every
service, product, project and article, FAQ and privacy. Arabic pages live under `/ar`.

## Run on your computer

Double-click `Start website.command` (Mac) or `Start website.bat` (Windows), or run `node server.js`.
Site: http://localhost:3000. Admin: http://localhost:3000/admin

## Where things are

| Path | What it holds |
| --- | --- |
| `data/content.json` | All English text |
| `data/content-ar.json` | All Arabic text, in the same shape |
| `data/enquiries.json` | Messages from the contact and careers forms |
| `data/admin.json` | Admin username and scrambled password |
| `images/` | All pictures. Admin uploads go to `images/uploads/` |
| `lib/views.js` | Page templates |
| `lib/art.js` | Illustrations on the service pages |
| `lib/pages.js` | Addresses, search tags and the page frame |
| `public/css/site.css` | Styles and the 3D scroll animation |
| `public/js/fx.js` | Hero warp, particle drawings (also on the service cards) and falling stars (no libraries) |
| `public/js/site.js` | Menu, theme, sliders and forms |
| `admin/` | Admin panel |

## Keep admin edits on Render

Render's free plan clears saved files on every restart or deploy. Set these environment variables and every
save is also committed to a `site-data` branch, then loaded back on start:

- `GITHUB_TOKEN`: a fine-grained token for this repository with Contents read and write
- `GITHUB_REPO`: `lcmproductionspvtltd/ibill-business-website`

Optional: `SITE_URL` (your own domain, for search engines), `ADMIN_PASSWORD` (replaces the saved password),
`SESSION_SECRET` (keeps admins signed in across restarts).

## Forgot the admin password

    node -e "require('./lib/auth').setPassword('your-new-password')"

Copyright IBILL Software & Consultancy FZ-LLC. All rights reserved.
