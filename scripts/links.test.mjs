// Awin darf nur Marken mit affiliate.status "approved" wickeln. Alle anderen Ziele bleiben die Shop-URL.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { affiliateUrl, brandDest, productDest } from '../src/lib/links.mjs';

const site = { affiliate: { awinId: '3156872', adcellId: '' } };
const shop = 'https://www.bellerei-shop.com/produkt/hundegeschirr/';
const awin = (status, extra = {}) => ({
  url: 'https://www.bellerei-shop.com',
  affiliate: { network: 'awin', programId: '56633', status, ...extra },
});

test('zugelassene Awin-Marke wird über awin1.com gewickelt', () => {
  const dest = productDest({ url: shop }, awin('approved'), site);
  assert.equal(dest, `https://www.awin1.com/cread.php?awinmid=56633&awinaffid=3156872&ued=${encodeURIComponent(shop)}`);
  assert.equal(brandDest(awin('approved'), site), `https://www.awin1.com/cread.php?awinmid=56633&awinaffid=3156872&ued=${encodeURIComponent('https://www.bellerei-shop.com')}`);
});

for (const status of ['not-applied', 'applied', 'rejected', 'none']) {
  test(`Awin-Marke mit status ${status} bleibt ein Direktlink`, () => {
    assert.equal(affiliateUrl(shop, awin(status), site), '');
    assert.equal(productDest({ url: shop }, awin(status), site), shop);
    assert.equal(brandDest(awin(status), site), 'https://www.bellerei-shop.com');
  });
}

test('ohne awinId gibt es auch bei approved keinen Awin-Link', () => {
  const bare = { affiliate: { awinId: '', adcellId: '' } };
  assert.equal(productDest({ url: shop }, awin('approved'), bare), shop);
});

test('UpPromote bleibt der direkte Ref-Link und wird nicht über Awin gewickelt', () => {
  const herb = {
    url: 'https://herbworld.com',
    affiliate: { network: 'uppromote', status: 'approved', deeplink: 'https://herbworld.com/?sca_ref=12262920.5y6wNtKB97&sca_source=weihnachtsmann' },
  };
  const url = 'https://herbworld.com/products/st-barth';
  const dest = productDest({ url }, herb, site);
  assert.equal(dest, 'https://herbworld.com/products/st-barth?sca_ref=12262920.5y6wNtKB97&sca_source=weihnachtsmann');
  assert.equal(dest.includes('awin1.com'), false);
});

test('die echten Daten wickeln nur zugelassene Marken', () => {
  const live = JSON.parse(readFileSync(new URL('../src/data/site.json', import.meta.url), 'utf8'));
  const brands = JSON.parse(readFileSync(new URL('../src/data/brands.json', import.meta.url), 'utf8'));
  const products = JSON.parse(readFileSync(new URL('../src/data/products.json', import.meta.url), 'utf8'));
  assert.equal(live.affiliate.awinId, '3156872');
  const bySlug = new Map(brands.map((b) => [b.slug, b]));
  for (const p of products) {
    const b = bySlug.get(p.brand);
    const dest = productDest(p, b, live);
    if (b.affiliate?.status === 'approved' && b.affiliate.network === 'awin') {
      assert.match(dest, /^https:\/\/www\.awin1\.com\/cread\.php\?/);
      assert.match(dest, /awinaffid=3156872/);
      assert.match(dest, new RegExp(`awinmid=${b.affiliate.programId}`));
      assert.match(dest, new RegExp(`ued=${encodeURIComponent(p.url).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`));
    } else if (b.affiliate?.status !== 'approved') {
      assert.equal(dest.includes('awin1.com'), false, p.id);
      assert.equal(dest, (p.affiliateUrl || '').trim() || p.url);
    }
  }
  const herb = products.find((p) => p.id === 'herb-st-barth-watch');
  assert.equal(productDest(herb, bySlug.get('herb-world'), live), 'https://herbworld.com/products/st-barth?sca_ref=12262920.5y6wNtKB97&sca_source=weihnachtsmann');
});
