// Builds the site: each page in pages/ is filled with each language in text/, and written to dist/.
// It stops with an error if a text is missing, so an untranslated page can never be published.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const LANGUAGES = [
  { code: 'en', dir: 'ltr', folder: '', short: 'EN', name: 'English' },
  { code: 'fr', dir: 'ltr', folder: 'fr/', short: 'FR', name: 'Français' },
  { code: 'ar', dir: 'rtl', folder: 'ar/', short: 'ع', name: 'العربية' },
];
const PAGES = [
  { template: 'home', file: 'index.html' },
  { template: 'story', file: 'story.html' },
];
const ARABIC_FONTS =
  '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=IBM+Plex+Sans+Arabic:wght@300;400;500;600&display=swap">\n';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const texts = Object.fromEntries(LANGUAGES.map((l) => [l.code, JSON.parse(read(`text/${l.code}.json`))]));

// Every language must have exactly the same keys as English.
const problems = [];
const expected = Object.keys(texts.en);
for (const { code } of LANGUAGES) {
  for (const key of expected) if (!(key in texts[code])) problems.push(`${code}.json is missing "${key}"`);
  for (const key of Object.keys(texts[code])) if (!expected.includes(key)) problems.push(`${code}.json has an unknown "${key}"`);
}

// Search engines need full addresses to link the languages; Vercel gives the domain at build time.
const domain = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const address = (language, file) => `https://${domain}/${language.folder}${file === 'index.html' ? '' : file}`;
const alternates = (language, file) =>
  domain
    ? `<link rel="canonical" href="${address(language, file)}">\n` +
      LANGUAGES.map((l) => `<link rel="alternate" hreflang="${l.code}" href="${address(l, file)}">\n`).join('') +
      `<link rel="alternate" hreflang="x-default" href="${address(LANGUAGES[0], file)}">\n`
    : '';

const switcher = (current, base, file) =>
  '<span class="langs">' +
  LANGUAGES.map(
    (l) =>
      `<a href="${base}${l.folder}${file}" lang="${l.code}" hreflang="${l.code}" aria-label="${l.name}"${l === current ? ' aria-current="page"' : ''}>${l.short}</a>`,
  ).join('') +
  '</span>';

const used = new Set();
const output = [];
for (const language of LANGUAGES) {
  const base = language.folder ? '../' : '';
  for (const { template, file } of PAGES) {
    const values = {
      base,
      lang: language.code,
      dir: language.dir,
      languages: switcher(language, base, file),
      arabicFonts: language.code === 'ar' ? ARABIC_FONTS : '',
      alternates: alternates(language, file),
    };
    const html = read(`pages/${template}.html`)
      // A line marked data-skip="ar" repeats in translation what the Arabic page already says.
      .replace(new RegExp(`^.*data-skip="${language.code}".*\\r?\\n`, 'gm'), '')
      .replace(/ data-skip="\w+"/g, '')
      .replace(/\{\{(url:)?([\w.]+)\}\}/g, (_, url, key) => {
        if (key in values) return values[key];
        used.add(key);
        const text = texts[language.code][key];
        if (!text) problems.push(`${language.code}.json has no text for "${key}" (pages/${template}.html)`);
        return url ? encodeURIComponent(text) : text;
      });
    output.push({ folder: language.folder, file, html });
  }
}
for (const key of expected) if (!used.has(key)) problems.push(`"${key}" is not used on any page`);

if (problems.length) {
  console.error([...new Set(problems)].join('\n'));
  process.exit(1);
}

const dist = new URL('dist/', import.meta.url);
rmSync(dist, { recursive: true, force: true });
cpSync(new URL('site/', import.meta.url), dist, { recursive: true });
for (const { folder, file, html } of output) {
  mkdirSync(new URL(folder, dist), { recursive: true });
  writeFileSync(new URL(folder + file, dist), html);
}
console.log(`Built ${output.length} pages into dist/`);
