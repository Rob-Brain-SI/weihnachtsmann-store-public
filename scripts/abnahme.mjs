// Abnahme-Check des fertigen Builds (dist/). Läuft automatisch nach npm run build:release.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const dist = fileURLToPath(new URL('../dist/', import.meta.url));
if (!existsSync(dist)) { console.error('dist/ fehlt. Erst bauen.'); process.exit(1); }
const files = []; (function walk(d) { for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : files.push(p); } })(dist);
const html = files.filter((f) => f.endsWith('.html'));
const errors = [];
const must = ['index.html', 'impressum/index.html', 'datenschutz/index.html', 'werbehinweis/index.html', 'ueber-uns/index.html', 'llms.txt', 'llms-full.txt', 'catalog.json', 'robots.txt', '_redirects', '_headers', 'sitemap-index.xml'];
for (const m of must) if (!existsSync(join(dist, m))) errors.push(`Datei fehlt: ${m}`);
const release = process.env.RELEASE === '1';
for (const f of html) {
  const s = readFileSync(f, 'utf8'), name = f.slice(dist.length);
  if (/\bPLACEHOLDER\b|\[(MARKE|RAUM|TODO)|Lorem ipsum/.test(s)) errors.push(`${name}: Platzhalter-Text`); // Großschreibung zählt: das HTML-Attribut placeholder= ist erlaubt
  if (/href="https?:\/\/[^"]*(amazon\.|amzn\.)/i.test(s)) errors.push(`${name}: Amazon-Link`);
  if (release && />Entwurf</.test(s)) errors.push(`${name}: Entwurf in der Live-Version`);
  if (release && !name.startsWith('go/') && !name.startsWith('meine-geschenkliste') && !name.startsWith('404') && /noindex/.test(s)) errors.push(`${name}: noindex in der Live-Version`);
}
const imp = existsSync(join(dist, 'impressum/index.html')) ? readFileSync(join(dist, 'impressum/index.html'), 'utf8') : '';
for (const need of ['Daniel Schindler', 'Manacor', 'post@weihnachtsmann.store']) if (!imp.includes(need)) errors.push(`Impressum: "${need}" fehlt`);
console.log(`abnahme: ${html.length} Seiten geprüft (${release ? 'Live-Version' : 'Vorschau'})`);
if (errors.length) { console.error(errors.map((e) => '  ✗ ' + e).join('\n')); process.exit(1); }
console.log('  ✓ keine Platzhalter, keine Amazon-Links, Pflichtseiten vorhanden');
