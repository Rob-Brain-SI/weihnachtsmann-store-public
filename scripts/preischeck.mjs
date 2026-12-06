// Vergleicht die eingetragenen Preise mit dem, was die Shops gerade anzeigen (JSON-LD / Meta-Tags).
// Ändert KEINE Daten. Schreibt docs/PREISCHECK.md; Daniel bzw. die KI entscheiden, was übernommen wird
// (npm run add -- price <id> <preis>). Rabattpreise nie übernehmen.
// Läuft in GitHub Actions (.github/workflows/preise.yml) oder auf dem Mac: npm run preischeck
import { writeFileSync } from 'node:fs';
import { read, root, today } from './lib.mjs';
const products = read('products').filter((p) => p.status === 'geprueft' && (p.price != null || p.priceFrom != null));
const UA = 'Mozilla/5.0 (compatible; weihnachtsmann.store price check; +https://www.weihnachtsmann.store/ueber-uns/)';
const num = (s) => { const n = parseFloat(String(s).replace(/\s/g, '').replace(/\.(?=\d{3}\b)/g, '').replace(',', '.')); return isFinite(n) ? n : null; };
function prices(html) {
  const found = [];
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const walk = (o) => { if (!o || typeof o !== 'object') return; if (Array.isArray(o)) return o.forEach(walk);
        if (o.price != null) found.push(num(o.price)); if (o.lowPrice != null) found.push(num(o.lowPrice)); Object.values(o).forEach(walk); };
      walk(JSON.parse(m[1]));
    } catch {}
  }
  for (const m of html.matchAll(/<meta[^>]+(?:product:price:amount|og:price:amount)[^>]+content="([^"]+)"/gi)) found.push(num(m[1]));
  return [...new Set(found.filter((n) => n != null && n > 0))].sort((a, b) => a - b);
}
const sale = (html) => /(statt|UVP|regulärer preis|sale price|compare-at|line-through|<s>|<del>)/i.test(html);
const rows = [];
const queue = [...products];
await Promise.all(Array.from({ length: 5 }, async () => { while (queue.length) {
  const p = queue.shift(); const want = p.price ?? p.priceFrom;
  try {
    const res = await fetch(p.url, { headers: { 'User-Agent': UA, Accept: 'text/html' }, signal: AbortSignal.timeout(20000) });
    if (!res.ok) { rows.push({ p, want, status: `HTTP ${res.status}` }); continue; }
    const html = await res.text(); const got = prices(html);
    if (!got.length) rows.push({ p, want, status: 'kein Preis lesbar' });
    else if (got.includes(want)) rows.push({ p, want, got, status: 'ok' });
    else rows.push({ p, want, got, status: sale(html) ? 'abweichend, evtl. Rabatt' : 'abweichend' });
  } catch (e) { rows.push({ p, want, status: 'Fehler ' + (e.cause?.code || e.name) }); }
} }));
const diff = rows.filter((r) => r.status !== 'ok');
const fmt = (n) => n.toFixed(2).replace('.', ',') + ' €';
const md = [`# Preis-Check ${today()}`, '', `${rows.length} Preise geprüft, ${rows.length - diff.length} unverändert, ${diff.length} auffällig.`,
  'Nur Hinweise. Übernehmen mit `npm run add -- price <id> <preis>`, Rabattpreise nie übernehmen, dann lieber Preis entfernen.', '',
  '| Produkt | eingetragen | im Shop gelesen | Befund |', '|---|---|---|---|',
  ...diff.sort((a, b) => a.status.localeCompare(b.status)).map((r) => `| [${r.p.id}](${r.p.url}) | ${fmt(r.want)}${r.p.priceFrom != null ? ' (ab)' : ''} | ${r.got ? r.got.map(fmt).join(', ') : '–'} | ${r.status} |`)].join('\n');
writeFileSync(new URL('docs/PREISCHECK.md', root), md + '\n');
console.log(`preischeck: ${rows.length} geprüft, ${diff.length} auffällig → docs/PREISCHECK.md`);
