// Prüft src/data/*.json auf Regeln aus CLAUDE.md und erzeugt public/_redirects. Läuft vor jedem Build (prebuild).
// Fehler brechen den Build ab. Warnungen sind Hinweise (z. B. Entwürfe).
import { writeFileSync } from 'node:fs';
import { read, root } from './lib.mjs';
import { productDest, brandDest } from '../src/lib/links.mjs';

const site = read('site'), brands = read('brands'), products = read('products'), guides = read('guides'), finder = read('finder'), deals = read('deals'), homeFaq = read('home-faq');
const errors = [], warnings = [];
const err = (m) => errors.push(m), warn = (m) => warnings.push(m);
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
const isUrl = (s) => /^https:\/\/[^\s]+$/.test(s || '');
const noAmazon = (u, where) => { if (/(^|\.)(amazon\.[a-z.]+|amzn\.(to|eu))(\/|$)/i.test(String(u).replace(/^https?:\/\//, ''))) err(`${where}: Amazon-Link ist nicht erlaubt (${u})`); };
const rKeys = new Set(finder.recipients.map((r) => r.key)), iKeys = new Set(finder.interests.map((i) => i.key));

// Marken
const bSlugs = new Set();
for (const b of brands) {
  if (bSlugs.has(b.slug)) err(`Marke doppelt: ${b.slug}`); bSlugs.add(b.slug);
  if (!isUrl(b.url)) err(`Marke ${b.slug}: url muss mit https:// beginnen`);
  noAmazon(b.url, `Marke ${b.slug}`);
  if (!b.sells) err(`Marke ${b.slug}: sells fehlt`);
  const a = b.affiliate || {};
  if (!['not-applied', 'applied', 'approved', 'rejected', 'none'].includes(a.status)) err(`Marke ${b.slug}: affiliate.status ungültig`);
  if (a.status === 'approved' && a.network === 'uppromote' && !String(a.deeplink || '').includes('sca_ref=')) err(`Marke ${b.slug}: UpPromote braucht einen direkten Ref-Link mit sca_ref`);
  if (a.status === 'approved' && a.network === 'uppromote' && a.deeplink) {
    const dest = brandDest(b, site);
    if (new URL(dest).href !== new URL(a.deeplink).href) err(`Marke ${b.slug}: Markenlink muss exakt der Ref-Link sein (${dest})`);
  }
  if (a.status === 'approved' && !a.deeplink && !(a.network === 'awin' && a.programId && site.affiliate.awinId) && a.network !== 'uppromote') warn(`Marke ${b.slug}: zugelassen, aber kein Werbelink baubar (deeplink oder awinId fehlt)`);
}

// Produkte
const pIds = new Set();
for (const p of products) {
  const w = `Produkt ${p.id}`;
  if (!/^[a-z0-9-]+$/.test(p.id || '')) err(`${w}: id nur a–z, 0–9, Bindestrich`);
  if (pIds.has(p.id)) err(`${w}: id doppelt`); pIds.add(p.id);
  if (!bSlugs.has(p.brand)) err(`${w}: Marke ${p.brand} fehlt in brands.json`);
  if (!isUrl(p.url)) err(`${w}: url muss mit https:// beginnen`);
  noAmazon(p.url, w); if (p.affiliateUrl) noAmazon(p.affiliateUrl, w);
  if (!Array.isArray(p.recipients) || !p.recipients.length) err(`${w}: recipients ist Pflicht (sonst liefert der Finder unpassende Treffer)`);
  for (const r of p.recipients || []) if (!rKeys.has(r)) err(`${w}: unbekannter Empfänger "${r}"`);
  for (const i of p.interests || []) if (!iKeys.has(i)) err(`${w}: unbekanntes Interesse "${i}"`);
  if (!p.what || !p.why) err(`${w}: what und why sind Pflicht (eigener Text)`);
  if (!['entwurf', 'geprueft'].includes(p.status)) err(`${w}: status muss entwurf oder geprueft sein`);
  if (!['produkt', 'sammlung'].includes(p.kind)) err(`${w}: kind muss produkt oder sammlung sein`);
  if ((p.price != null || p.priceFrom != null) && !isDate(p.priceCheckedAt)) err(`${w}: Preis ohne priceCheckedAt (JJJJ-MM-TT) ist nicht erlaubt`);
  if (p.price != null && typeof p.price !== 'number') err(`${w}: price muss eine Zahl sein`);
  if (p.age != null && ![16, 18].includes(p.age)) err(`${w}: age muss 16 oder 18 sein`);
  if (p.image && !/^\/images\//.test(p.image)) err(`${w}: image muss unter /images/ liegen (kein Hotlinking)`);
  if (p.status === 'geprueft' && !isDate(p.urlCheckedAt)) err(`${w}: geprueft braucht urlCheckedAt (Link im Shop der Marke geprüft)`);
  if (p.instant && !(p.interests || []).includes('sofort')) warn(`${w}: instant=true, aber Interesse "sofort" fehlt`);
  const brand = brands.find((b) => b.slug === p.brand);
  const aff = brand?.affiliate || {};
  if (aff.status === 'approved' && aff.network === 'uppromote') {
    const dest = productDest(p, brand, site);
    const want = new URL(aff.deeplink).searchParams.get('sca_ref');
    let got = null;
    try { got = new URL(dest); } catch { /* dest bleibt ungültig */ }
    const shop = new URL(p.url);
    if (!got || got.searchParams.get('sca_ref') !== want || got.hostname !== shop.hostname || got.pathname !== shop.pathname)
      err(`${w}: UpPromote-Link muss die Produkt-URL mit sca_ref sein (${dest})`);
  }
}

// Räume
const gSlugs = new Set();
for (const g of guides) {
  const w = `Raum ${g.slug}`;
  if (gSlugs.has(g.slug)) err(`${w}: slug doppelt`); gSlugs.add(g.slug);
  for (const k of ['room', 'short', 'h1', 'title', 'description', 'icon', 'color', 'updated']) if (!g[k]) err(`${w}: ${k} fehlt`);
  if (!['empfaenger', 'budget', 'thema'].includes(g.group)) err(`${w}: group ungültig`);
  if (!Array.isArray(g.intro) || g.intro.length < 1) err(`${w}: intro fehlt`);
  if (!Array.isArray(g.faq) || g.faq.length < 3) err(`${w}: mindestens 3 FAQ`);
  const seen = new Set();
  for (const pk of g.picks || []) {
    if (!pIds.has(pk.product)) err(`${w}: Pick ${pk.product} fehlt in products.json`);
    if (seen.has(pk.product)) err(`${w}: Pick ${pk.product} doppelt`); seen.add(pk.product);
  }
  const live = (g.picks || []).filter((pk) => products.find((p) => p.id === pk.product)?.status === 'geprueft').length;
  if (!g.auto && live < 10) warn(`${w}: ${live} geprüfte Geschenke (Ziel 10–15)`);
}

// Deals: nur mit Quelle und Prüfdatum
for (const d of deals.deals || []) {
  if (!bSlugs.has(d.brand)) err(`Deal: Marke ${d.brand} unbekannt`);
  if (!isUrl(d.source) || !isDate(d.checkedAt) || !d.text) err(`Deal ${d.brand}: text, source (https) und checkedAt sind Pflicht`);
}
if (!Array.isArray(homeFaq.faq) || homeFaq.faq.length < 5) err('home-faq.json: mindestens 5 Fragen');

// Verbotene Platzhalter und Sätze
const all = JSON.stringify({ site, brands, products, guides, deals, homeFaq });
for (const bad of ['PLACEHOLDER', 'TODO', 'Lorem', 'von Menschen, nicht von Algorithmen', 'handverlesen']) if (all.includes(bad)) err(`Verbotener Text in den Daten: "${bad}"`);

// _redirects für Cloudflare Pages (echte 302 statt Meta-Refresh)
const lines = ['# Automatisch erzeugt von scripts/validate.mjs. Nicht von Hand ändern.'];
for (const p of products) lines.push(`/go/${p.id}/ ${productDest(p, brands.find((b) => b.slug === p.brand), site)} 302`);
for (const b of brands) lines.push(`/go/marke-${b.slug}/ ${brandDest(b, site)} 302`);
writeFileSync(new URL('public/_redirects', root), lines.join('\n') + '\n');

const drafts = products.filter((p) => p.status !== 'geprueft').length;
console.log(`validate: ${products.length} Produkte (${drafts} Entwürfe), ${brands.length} Marken, ${guides.length} Räume, ${lines.length - 1} Weiterleitungen`);
if (warnings.length) console.log(`\n${warnings.length} Hinweise:\n` + warnings.map((w) => '  · ' + w).join('\n'));
if (errors.length) { console.error(`\n${errors.length} Fehler:\n` + errors.map((e) => '  ✗ ' + e).join('\n')); process.exit(1); }
