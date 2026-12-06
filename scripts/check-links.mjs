// Prüft alle Marken- und Produkt-Links (HEAD, bei Bedarf GET). Braucht freien Internetzugang:
// läuft auf Daniels Mac oder in GitHub Actions (.github/workflows/pruefen.yml), nicht in der Claude-Sandbox.
//   npm run check-links            Bericht
//   npm run check-links -- --json  Bericht als JSON (für Automatisierung)
import { read } from './lib.mjs';
const brands = read('brands'), products = read('products');
const urls = new Map();
for (const b of brands) urls.set(b.url, [...(urls.get(b.url) || []), `Marke ${b.slug}`]);
for (const p of products) urls.set(p.url, [...(urls.get(p.url) || []), `Produkt ${p.id}`]);
const UA = 'Mozilla/5.0 (compatible; weihnachtsmann.store link check; +https://www.weihnachtsmann.store/ueber-uns/)';
async function check(url) {
  for (const method of ['HEAD', 'GET']) {
    try {
      const res = await fetch(url, { method, redirect: 'follow', headers: { 'User-Agent': UA, Accept: 'text/html' }, signal: AbortSignal.timeout(15000) });
      if (res.status < 400) return { ok: true, status: res.status, final: res.url };
      if (method === 'GET') return { ok: false, status: res.status, final: res.url };
    } catch (e) { if (method === 'GET') return { ok: false, status: 0, error: String(e.cause?.code || e.message) }; }
  }
}
const out = [];
const queue = [...urls.entries()];
await Promise.all(Array.from({ length: 6 }, async () => { while (queue.length) { const [url, used] = queue.shift(); out.push({ url, used, ...(await check(url)) }); } }));
const bad = out.filter((r) => !r.ok);
if (process.argv.includes('--json')) console.log(JSON.stringify({ checked: out.length, bad }, null, 1));
else {
  console.log(`${out.length} Links geprüft, ${bad.length} auffällig`);
  for (const r of bad) console.log(`  ✗ ${r.status || r.error}  ${r.url}  (${r.used.join(', ')})`);
  for (const r of out.filter((r) => r.ok && r.final && new URL(r.final).host !== new URL(r.url).host)) console.log(`  → leitet um: ${r.url} → ${r.final}`);
}
process.exit(bad.length ? 1 : 0);
