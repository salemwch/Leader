# Salem Wachwacha: portfolio

Two pages (home and story) in English, French and Arabic. No packages to install, only Node.js.

- `text/en.json`, `text/fr.json`, `text/ar.json`: every word on the site. Edit these to change the text.
- `pages/`: the structure of the two pages
- `site/`: styles, animations and the portrait
- `build.mjs`: puts them together into `dist/`, and stops if a translation is missing

To see it: run `node build.mjs`, then open `dist/index.html`.
On Vercel: import the repository and deploy. `vercel.json` holds the settings.
