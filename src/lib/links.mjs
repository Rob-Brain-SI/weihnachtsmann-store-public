// Ziel ausgehender Links. Wird vom Build (src/lib/data.ts) und von scripts/validate.mjs (public/_redirects) benutzt, damit beide dasselbe Ziel liefern.
// UpPromote hängt den Ref (sca_ref) an die Produkt-URL. Awin wickelt die URL weiter über awin1.com.
function withDirectRef(target, refLink) {
  const ref = new URL(refLink);
  const dest = new URL(target);
  for (const [key, value] of ref.searchParams) dest.searchParams.set(key, value);
  return dest.toString();
}

export function affiliateUrl(target, brand, site) {
  const a = (brand && brand.affiliate) || {};
  if (a.status !== 'approved') return '';
  if (a.network === 'uppromote' && a.deeplink && !String(a.deeplink).includes('{url}')) return withDirectRef(target, a.deeplink);
  if (a.deeplink) return String(a.deeplink).replace('{url}', encodeURIComponent(target));
  if (a.network === 'awin' && a.programId && site.affiliate.awinId)
    return `https://www.awin1.com/cread.php?awinmid=${a.programId}&awinaffid=${site.affiliate.awinId}&ued=${encodeURIComponent(target)}`;
  return '';
}
export const productDest = (p, brand, site) => (p.affiliateUrl || '').trim() || affiliateUrl(p.url, brand, site) || p.url;
export const brandDest = (brand, site) => affiliateUrl(brand.url, brand, site) || brand.url;
