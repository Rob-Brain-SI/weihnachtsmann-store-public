// Schnelle Pflege der Daten von der Kommandozeile (für Daniel oder eine KI-Sitzung). Danach: npm run validate
//
//   npm run add -- product --brand zotter --name "Schoko-Adventskalender" --url https://www.zotter.at/... \
//       --recipients mama,partnerin --interests genuss --what "…" --why "…" [--art chocolate] [--kind produkt|sammlung] \
//       [--price 24.9 --checked 2026-11-12] [--instant] [--age 18] [--rooms feinkost-geschenke,geschenke-fuer-mama]
//   npm run add -- brand --name "Beispiel Manufaktur" --url https://… --country DE --kind manufaktur --sells "…" --categories "Feinkost,Tee" \
//       [--network awin --programId 12345 --rate "10 %" --cookieDays 30 --source https://…]
//   npm run add -- price <produkt-id> <preis|-> [JJJJ-MM-TT]     Preis setzen (- = Preis entfernen)
//   npm run add -- check <produkt-id> [JJJJ-MM-TT]               Link im Shop geprüft → status geprueft
//   npm run add -- approve <marke> [deeplink-vorlage mit {url}]  Partnerprogramm zugelassen
//   npm run add -- pick <raum-slug> <produkt-id> ["Begründung"]  Produkt in einen Raum legen
//   npm run add -- deal --brand zotter --text "…" --source https://… [--until 2026-11-30]
import { read, write, today, slugify } from './lib.mjs';

const [cmd, ...rest] = process.argv.slice(2);
const opts = {}, pos = [];
for (let i = 0; i < rest.length; i++) {
  if (rest[i].startsWith('--')) { const k = rest[i].slice(2); const v = rest[i + 1] && !rest[i + 1].startsWith('--') ? rest[++i] : true; opts[k] = v; }
  else pos.push(rest[i]);
}
const list = (v) => (v ? String(v).split(',').map((s) => s.trim()).filter(Boolean) : []);
const need = (...keys) => { const miss = keys.filter((k) => !opts[k]); if (miss.length) { console.error('Es fehlt: ' + miss.map((k) => '--' + k).join(', ')); process.exit(1); } };
const done = (msg) => console.log('✓ ' + msg + '\n  Jetzt: npm run validate');

if (cmd === 'product') {
  need('brand', 'name', 'url', 'recipients', 'what', 'why');
  const products = read('products'), guides = read('guides');
  const id = opts.id || slugify(`${opts.brand}-${opts.name}`);
  if (products.some((p) => p.id === id)) { console.error(`Produkt ${id} gibt es schon.`); process.exit(1); }
  const price = opts.price ? Number(String(opts.price).replace(',', '.')) : null;
  products.push({
    id, brand: opts.brand, name: opts.name, kind: opts.kind || 'produkt', url: opts.url,
    price, priceFrom: opts.priceFrom ? Number(opts.priceFrom) : null, priceCheckedAt: price != null || opts.priceFrom ? opts.checked || today() : null,
    recipients: list(opts.recipients), interests: list(opts.interests), art: opts.art || 'gift', image: opts.image || '',
    instant: !!opts.instant, age: opts.age ? Number(opts.age) : null,
    status: opts.checked ? 'geprueft' : 'entwurf', ...(opts.checked ? { urlCheckedAt: opts.checked } : {}),
    what: opts.what, why: opts.why,
  });
  write('products', products);
  for (const slug of list(opts.rooms)) { const g = guides.find((x) => x.slug === slug); if (!g) { console.error(`Raum ${slug} unbekannt (übersprungen)`); continue; } g.picks.push({ product: id }); g.updated = today(); }
  if (opts.rooms) write('guides', guides);
  done(`Produkt ${id} angelegt (${opts.checked ? 'geprüft' : 'Entwurf'})`);
} else if (cmd === 'brand') {
  need('name', 'url', 'sells');
  const brands = read('brands'); const slug = opts.slug || slugify(opts.name);
  if (brands.some((b) => b.slug === slug)) { console.error(`Marke ${slug} gibt es schon.`); process.exit(1); }
  brands.push({ slug, name: opts.name, url: opts.url, country: opts.country || 'DE', kind: opts.kind || 'hersteller', sells: opts.sells, categories: list(opts.categories),
    affiliate: { network: opts.network || '', programId: opts.programId || '', rate: opts.rate || 'ungeprüft', cookieDays: opts.cookieDays ? Number(opts.cookieDays) : null, sourceType: opts.source ? 'offiziell' : 'unbekannt', source: opts.source || '', checkedAt: today(), status: 'not-applied' } });
  write('brands', brands); done(`Marke ${slug} angelegt`);
} else if (cmd === 'price') {
  const [id, value, date] = pos; const products = read('products'); const p = products.find((x) => x.id === id);
  if (!p) { console.error(`Produkt ${id} unbekannt`); process.exit(1); }
  if (value === '-') { p.price = null; p.priceFrom = null; p.priceCheckedAt = null; }
  else { p.price = Number(String(value).replace(',', '.')); p.priceCheckedAt = date || today(); }
  write('products', products); done(`Preis für ${id}: ${p.price ?? 'entfernt'}`);
} else if (cmd === 'check') {
  const [id, date] = pos; const products = read('products'); const p = products.find((x) => x.id === id);
  if (!p) { console.error(`Produkt ${id} unbekannt`); process.exit(1); }
  p.urlCheckedAt = date || today(); p.status = 'geprueft'; write('products', products); done(`${id} ist geprüft`);
} else if (cmd === 'approve') {
  const [slug, deeplink] = pos; const brands = read('brands'); const b = brands.find((x) => x.slug === slug);
  if (!b) { console.error(`Marke ${slug} unbekannt`); process.exit(1); }
  b.affiliate.status = 'approved'; b.affiliate.approvedAt = today(); if (deeplink) b.affiliate.deeplink = deeplink;
  write('brands', brands); done(`${slug} zugelassen. Awin: awinId in site.json eintragen. Andere Netzwerke: Deeplink-Vorlage mit {url} angeben.`);
} else if (cmd === 'pick') {
  const [slug, id, why] = pos; const guides = read('guides'); const g = guides.find((x) => x.slug === slug);
  if (!g) { console.error(`Raum ${slug} unbekannt`); process.exit(1); }
  if (g.picks.some((pk) => pk.product === id)) { console.error('Liegt schon in diesem Raum.'); process.exit(1); }
  g.picks.push(why ? { product: id, why } : { product: id }); g.updated = today(); write('guides', guides); done(`${id} liegt jetzt in ${slug}`);
} else if (cmd === 'deal') {
  need('brand', 'text', 'source');
  const deals = read('deals'); deals.deals.push({ brand: opts.brand, text: opts.text, source: opts.source, until: opts.until || null, checkedAt: opts.checked || today() });
  deals.lastUpdated = today(); write('deals', deals); done(`Deal für ${opts.brand} eingetragen`);
} else {
  console.log('Befehle: product, brand, price, check, approve, pick, deal. Beispiele stehen oben in scripts/add.mjs und in CLAUDE.md.');
}
