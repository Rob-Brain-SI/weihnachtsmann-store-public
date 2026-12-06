// Erzeugt die Programm-Tabelle in docs/BEWERBUNGEN.md aus src/data/brands.json (zwischen den Markern).
//   npm run bewerbungen
import { readFileSync, writeFileSync } from 'node:fs';
import { read, root } from './lib.mjs';
const brands = read('brands'), products = read('products');
const file = new URL('docs/BEWERBUNGEN.md', root);
const net = { awin: 'Awin', adcell: 'Adcell', webgains: 'Webgains', tradedoubler: 'Tradedoubler', belboon: 'belboon', uppromote: 'UpPromote', '': 'kein Programm gefunden' };
const rank = (b) => { const a = b.affiliate; const m = /(\d+(?:,\d+)?)\s*%/.exec(a.rate || ''); return (a.network === 'awin' ? 0 : a.network ? 1 : 2) * 100 - (m ? parseFloat(m[1].replace(',', '.')) : 0); };
const status = { 'not-applied': 'offen', applied: 'beworben', approved: 'zugelassen', rejected: 'abgelehnt', none: 'kein Programm' };
const rows = [...brands].sort((a, b) => rank(a) - rank(b)).map((b) => {
  const a = b.affiliate, n = products.filter((p) => p.brand === b.slug).length;
  const link = a.network === 'awin' && a.programId ? `[Profil ${a.programId}](https://ui.awin.com/merchant-profile/${a.programId})` : a.source ? `[Quelle](${a.source})` : '–';
  const netz = a.network ? (net[a.network] ?? a.network) : a.source ? 'Netzwerk offen' : 'kein Programm gefunden';
  return `| ${b.name} | ${netz} | ${a.rate || 'ungeprüft'} | ${a.cookieDays ? a.cookieDays + ' T.' : '?'} | ${a.sourceType} | ${link} | ${n} | ${status[a.status]} |`;
});
const table = ['| Marke | Netzwerk | Provision | Cookie | Datenlage | Link | Geschenke | Stand |', '|---|---|---|---|---|---|---|---|', ...rows].join('\n');
const s = readFileSync(file, 'utf8');
const out = s.replace(/<!-- TABELLE:START -->[\s\S]*<!-- TABELLE:ENDE -->/, `<!-- TABELLE:START -->\n${table}\n<!-- TABELLE:ENDE -->`);
writeFileSync(file, out);
console.log(`bewerbungen: ${rows.length} Marken in docs/BEWERBUNGEN.md`);
