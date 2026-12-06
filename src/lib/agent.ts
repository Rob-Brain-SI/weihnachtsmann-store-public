// Helfer für Agenten-/LLM-Dateien (llms.txt, llms-full.txt, catalog.json, welten/<slug>.md).
// Alles wird beim Build aus src/data/*.json erzeugt, nie von Hand pflegen.
import { site, guides, products, brands, brandBySlug, productById, priceLabel, priceValue, isInstant, isAd, guidesOf, deals, kindLabel, countryLabel, finder, homeFaq, type Product } from './data';

// "Name von Marke", ohne die Marke doppelt zu nennen, wenn sie schon im Namen steht.
export const fullName = (name: string, brand: string) => name.toLowerCase().includes(brand.toLowerCase()) ? name : `${name} von ${brand}`;

export const abs = (path: string) => new URL(path, site.domain).href;
export const BUILD_DATE = new Date().toISOString().slice(0, 10);

export function priceText(p: Product) {
  const pl = priceLabel(p);
  return pl.verified ? `${pl.text} (geprüft am ${p.priceCheckedAt})` : 'Preis im Shop der Marke';
}

export function productLine(id: string, why?: string) {
  const p = productById(id)!;
  const b = brandBySlug(p.brand);
  const bits = [`[${p.name}](${abs(`/geschenke/${p.id}/`)})`, `von ${b.name}`, priceText(p)];
  if (isInstant(p)) bits.push('sofort per E-Mail');
  if (p.age) bits.push(`Abgabe erst ab ${p.age} Jahren`);
  return `- ${bits.join(' · ')}: ${why || p.why}`;
}

export function guideMarkdown(slug: string) {
  const g = guides.find((x) => x.slug === slug)!;
  const out: string[] = [];
  out.push(`# ${g.h1}`, '', `> ${g.description}`, '', `Raum: ${g.room} · Quelle: ${abs(`/welten/${g.slug}/`)} · Stand: ${g.updated} · Preise in Euro inkl. MwSt., ohne Versand`, '');
  g.intro.forEach((p) => out.push(p, ''));
  out.push('## Geschenke', '');
  if (g.picks.length) g.picks.forEach((pk) => out.push(productLine(pk.product, pk.why)));
  else out.push('Dieser Raum wird gerade eingeräumt. Geschenke erscheinen hier, sobald ihr Preis im Shop der Marke geprüft ist.');
  if (g.tips?.length) { out.push('', '## Tipps', ''); g.tips.forEach((t) => out.push(`- ${t}`)); }
  if (g.faq?.length) { out.push('', '## Häufige Fragen', ''); g.faq.forEach(([q, a]) => out.push(`**${q}**`, a, '')); }
  out.push('', `Werbehinweis: Links zu Marken können Werbelinks sein. ${site.name} erhält dann eine Provision, der Preis bleibt gleich. ${abs('/werbehinweis/')}`);
  return out.join('\n');
}

export function catalog() {
  return {
    name: site.name, url: site.domain, description: site.description, tagline: site.tagline,
    language: site.language, currency: site.currency, market: site.market, generated: BUILD_DATE,
    disclosure: abs('/werbehinweis/'),
    notes: [
      'Der Weihnachtsmann-Store verkauft nichts. Gekauft wird im Shop der jeweiligen Marke.',
      'Preise stehen nur dabei, wenn sie im Shop der Marke geprüft wurden (priceCheckedAt). Endpreise in Euro inkl. MwSt., ohne Versand. Immer den aktuellen Preis im Shop bestätigen.',
      'buyUrl ist eine Weiterleitung zum Shop der Marke und kann Affiliate-Tracking enthalten.',
      'Keine Amazon-Links.',
    ],
    guides: guides.map((g) => ({
      slug: g.slug, room: g.room, title: g.h1, description: g.description, group: g.group,
      url: abs(`/welten/${g.slug}/`), markdown: abs(`/welten/${g.slug}.md`), updated: g.updated,
      recipients: g.finder?.recipients ?? [], interests: g.finder?.interests ?? [],
      products: g.picks.map((pk) => pk.product),
    })),
    products: products.map((p) => {
      const b = brandBySlug(p.brand);
      return {
        id: p.id, name: p.name, brand: b.name, brandUrl: b.url, brandKind: kindLabel[b.kind] ?? b.kind, country: b.country,
        url: abs(`/geschenke/${p.id}/`), markdown: abs(`/geschenke/${p.id}.md`), buyUrl: abs(`/go/${p.id}/`),
        priceEUR: typeof p.price === 'number' && p.priceCheckedAt ? p.price : null,
        priceFromEUR: typeof p.priceFrom === 'number' && p.priceCheckedAt ? p.priceFrom : null,
        priceCheckedAt: p.priceCheckedAt ?? null, sortPrice: priceValue(p),
        instantDelivery: isInstant(p), minimumAge: p.age ?? null, collection: p.kind === 'sammlung',
        recipients: p.recipients, interests: p.interests, categories: b.categories,
        description: p.what, whyGift: p.why, art: p.art || 'gift', image: p.image ? abs(p.image) : null, affiliate: isAd(b),
        draft: p.status !== 'geprueft',
        guides: guidesOf(p.id).map((g) => g.slug),
      };
    }),
    brands: brands.map((b) => ({ name: b.name, url: b.url, kind: kindLabel[b.kind] ?? b.kind, country: b.country, sells: b.sells, categories: b.categories, page: abs('/marken/') })),
    blackFriday: { date: deals.blackFriday, cyberMonday: deals.cyberMonday, page: abs('/black-friday/'), lastUpdated: deals.lastUpdated, deals: deals.deals.length },
  };
}

// Fragen und Antworten je Geschenk, nur aus geprüften Daten gebaut (nichts erfunden).
// Formuliert wie Fragen an einen KI-Assistenten. Genutzt auf der Produktseite (FAQPage) und in /geschenke/<id>.md.
export function productFaq(p: Product): [string, string][] {
  const b = brandBySlug(p.brand);
  const pl = priceLabel(p);
  const rec = p.recipients.map((k) => finder.recipients.find((r) => r.key === k)?.label).filter(Boolean) as string[];
  const rooms = guidesOf(p.id);
  const herkunft = countryLabel[b.country] ?? b.country;
  const faq: [string, string][] = [];
  faq.push([`Was ist ${fullName(p.name, b.name)}?`, p.what]);
  faq.push([`Warum ist ${p.name} ein gutes Weihnachtsgeschenk?`, p.why]);
  if (rec.length) faq.push([`Für wen eignet sich ${p.name} als Geschenk?`, `Wir empfehlen es für ${rec.join(', ')}.${rooms.length ? ` Du findest es in diesen Geschenkwelten: ${rooms.map((r) => r.h1).join(', ')}.` : ''}`]);
  faq.push([`Was kostet ${p.name}?`, pl.verified ? `${pl.text}, geprüft am ${p.priceCheckedAt} im Shop von ${b.name} (Endpreis in Euro inkl. MwSt., ohne Versand). Maßgeblich ist immer der aktuelle Preis im Shop.` : `Den Preis haben wir noch nicht geprüft. Der aktuelle Preis steht im Shop von ${b.name}.`]);
  faq.push([`Wo kann man ${p.name} kaufen?`, `Direkt im Shop von ${b.name} (${kindLabel[b.kind] ?? b.kind} aus ${herkunft}), nicht bei Amazon. Der Weihnachtsmann-Store verkauft selbst nichts. Verkauf, Versand und Rückgabe laufen über ${b.name}.`]);
  if (isInstant(p)) faq.push([`Kommt ${p.name} noch rechtzeitig vor Weihnachten?`, `Ja, es kommt sofort per E-Mail und eignet sich damit auch als Last-Minute-Geschenk an Heiligabend.`]);
  if (p.age) faq.push([`Gibt es eine Altersgrenze für ${p.name}?`, `Ja. Es enthält Alkohol und wird nur an Personen ab ${p.age} Jahren abgegeben. Die Altersprüfung macht ${b.name}.`]);
  return faq;
}

export function productMarkdown(id: string) {
  const p = productById(id)!;
  const b = brandBySlug(p.brand);
  const out: string[] = [];
  out.push(`# ${fullName(p.name, b.name)}`, '', `> ${p.what}`, '');
  out.push(`Quelle: ${abs(`/geschenke/${p.id}/`)} · Marke: ${b.name} (${kindLabel[b.kind] ?? b.kind}, ${countryLabel[b.country] ?? b.country}) · Preis: ${priceText(p)} · Kaufen: ${abs(`/go/${p.id}/`)}`, '');
  out.push('## Warum wir es ausgewählt haben', '', p.why, '');
  if (p.note) out.push(p.note, '');
  out.push('## Fragen und Antworten', '');
  productFaq(p).forEach(([q, a]) => out.push(`**${q}**`, a, ''));
  out.push(`Werbehinweis: Der Kauf-Link kann ein Werbelink sein. ${site.name} erhält dann eine Provision, der Preis bleibt gleich. ${abs('/werbehinweis/')}`);
  return out.join('\n');
}

export function homeMarkdown() {
  const out: string[] = [];
  out.push(`# ${site.name}: ${site.tagline}`, '', `> ${site.description}`, '');
  out.push(`Eine KI recherchiert, Daniel Schindler wählt aus. Alle Links führen direkt zu Herstellern, Manufakturen, Familienbetrieben und Fachhändlern, nie zu Amazon. Stand: ${BUILD_DATE}.`, '');
  out.push('## Geschenkwelten', '');
  guides.forEach((g) => out.push(`- [${g.h1}](${abs(`/welten/${g.slug}/`)}) ([Markdown](${abs(`/welten/${g.slug}.md`)})): ${g.description}`));
  out.push('', '## Häufige Fragen', '');
  homeFaq.forEach(([q, a]) => out.push(`**${q}**`, a, ''));
  out.push(`Katalog als JSON: ${abs('/catalog.json')} · Überblick: ${abs('/llms.txt')} · Volltext: ${abs('/llms-full.txt')}`);
  return out.join('\n');
}
