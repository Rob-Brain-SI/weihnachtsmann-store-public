// Zentrale Datenzugriffe. Alle Inhalte liegen in src/data/*.json, hier wird nichts von Hand gepflegt.
import siteJson from '../data/site.json';
import guidesJson from '../data/guides.json';
import productsJson from '../data/products.json';
import brandsJson from '../data/brands.json';
import finderJson from '../data/finder.json';
import dealsJson from '../data/deals.json';
import homeFaqJson from '../data/home-faq.json';
// @ts-ignore (reines JS, wird auch von den Node-Skripten benutzt)
import { affiliateUrl as _affiliateUrl, productDest, brandDest } from './links.mjs';

export type Brand = (typeof brandsJson)[number] & { affiliate: Record<string, any> };
export type Product = (typeof productsJson)[number] & { note?: string; affiliateUrl?: string; hidden?: boolean };
export type Guide = (typeof guidesJson)[number] & { auto?: { maxPrice?: number; minPrice?: number; instant?: boolean } };

export const site = siteJson;
export const finder = finderJson;
export const deals = dealsJson;
export const homeFaq = homeFaqJson.faq as string[][];
export const brands = brandsJson as Brand[];

// RELEASE=1 (npm run build:release): Nur geprüfte Produkte gehen live. Ohne RELEASE (Vorschau) sind Entwürfe sichtbar und markiert.
// Mindestzahl geprüfter Geschenke, damit ein Raum in der Live-Version erscheint
export const MIN_PICKS = 6;
export const RELEASE = process.env.RELEASE === '1';
export const products = (productsJson as Product[]).filter((p) => p.hidden !== true && (!RELEASE || p.status === 'geprueft'));
export const draftCount = (productsJson as Product[]).filter((p) => p.status !== 'geprueft').length;

export const brandBySlug = (slug: string) => brands.find((b) => b.slug === slug)!;
export const productById = (id: string) => products.find((p) => p.id === id);
export const isDraft = (p: Product) => p.status !== 'geprueft';
export const isInstant = (p: Product) => !!p.instant;

const hasPrice = (p: Product) => typeof p.price === 'number' && !!p.priceCheckedAt;
const hasFrom = (p: Product) => typeof p.priceFrom === 'number' && !!p.priceCheckedAt;
export const priceValue = (p: Product) => (hasPrice(p) ? (p.price as number) : hasFrom(p) ? (p.priceFrom as number) : null);

export const eur = (n: number) => n.toLocaleString('de-DE', { style: 'currency', currency: 'EUR', minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
export const dateDE = (iso: string) => new Date(iso + 'T12:00:00Z').toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/** true ab dem Kalendertag nach Cyber Monday (Datum in deals.json), gerechnet in Europe/Berlin. */
export function afterCyberMonday(now = new Date()) {
  const berlin = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  return berlin > deals.cyberMonday;
}

// Preis nur mit Prüfdatum, sonst „Preis ansehen“ (Regel aus CLAUDE.md).
export function priceLabel(p: Product) {
  if (hasPrice(p)) return { text: eur(p.price as number), verified: true, note: `inkl. MwSt., zzgl. Versand · geprüft am ${dateDE(p.priceCheckedAt as string)}` };
  if (hasFrom(p)) return { text: `ab ${eur(p.priceFrom as number)}`, verified: true, note: `inkl. MwSt., zzgl. Versand · geprüft am ${dateDE(p.priceCheckedAt as string)}` };
  return { text: 'Preis ansehen', verified: false, note: '' };
}

// Guides: von Hand gewählte Picks plus automatische (Preis-Räume, Sofort-Gutscheine).
function autoPicks(g: Guide) {
  if (!g.auto) return [];
  const manual = new Set(g.picks.map((pk) => pk.product));
  const priced = products
    .filter((p) => !manual.has(p.id))
    .filter((p) => {
      const v = priceValue(p);
      if (g.auto!.maxPrice != null && (v == null || v > g.auto!.maxPrice)) return false;
      if (g.auto!.minPrice != null && (v == null || v < g.auto!.minPrice)) return false;
      if (g.auto!.instant && !p.instant) return false;
      return true;
    })
    .sort((a, b) => (priceValue(a) ?? 1e9) - (priceValue(b) ?? 1e9));
  // Herb World hat viele Farb- und Größenvarianten. In den automatischen Räumen reichen zwei, sonst verdrängen sie die anderen Marken.
  let herb = 0;
  return priced
    .filter((p) => p.brand !== 'herb-world' || herb++ < 2)
    .map((p) => ({ product: p.id, why: '' }));
}
const affiliateRank = (id: string) => (brandBySlug(productById(id)!.brand).affiliate?.status === 'approved' ? 0 : 1);
export const guides = (guidesJson as Guide[]).map((g) => {
  const picks = [...g.picks.filter((pk) => productById(pk.product)), ...autoPicks(g)] as { product: string; why?: string }[];
  picks.sort((a, b) => affiliateRank(a.product) - affiliateRank(b.product));
  const affiliate = picks.filter((pk) => affiliateRank(pk.product) === 0);
  // Stehen genug Werbelinks im Raum, bleiben die direkten Links unten weg.
  const shown = affiliate.length >= 6 ? affiliate : picks;
  return { ...g, picks: shown };
}).filter((g) => !RELEASE || g.auto || g.picks.length >= MIN_PICKS); // Live-Version: dünne Räume bleiben zu, bis sie gefüllt sind
export const guideBySlug = (slug: string) => guides.find((g) => g.slug === slug)!;
export const guidesOf = (id: string) => guides.filter((g) => g.picks.some((pk) => pk.product === id));
export const groupLabel: Record<string, string> = { empfaenger: 'Für wen?', budget: 'Nach Budget', thema: 'Nach Thema' };

// Ausgehende Links: immer über /go/<id>/. Ziel = Werbelink, sobald die Marke zugelassen ist, sonst die Seite der Marke.
export const affiliateUrl = (target: string, b: Brand) => _affiliateUrl(target, b, site);
export const goPath = (p: Product) => `/go/${p.id}/`;
export const goBrandPath = (b: Brand) => `/go/marke-${b.slug}/`;
export const goDest = (p: Product) => productDest(p, brandBySlug(p.brand), site);
export const goBrandDest = (b: Brand) => brandDest(b, site);
export const isAd = (b: Brand) => b.affiliate?.status === 'approved';

export const kindLabel: Record<string, string> = {
  hersteller: 'Hersteller', manufaktur: 'Manufaktur', familienbetrieb: 'Familienbetrieb', fachhaendler: 'Fachhändler', marktplatz: 'Marktplatz', secondhand: 'Second-Hand-Händler',
};
export const countryLabel: Record<string, string> = { DE: 'Deutschland', AT: 'Österreich', CH: 'Schweiz', NL: 'Niederlande', CZ: 'Tschechien' };
