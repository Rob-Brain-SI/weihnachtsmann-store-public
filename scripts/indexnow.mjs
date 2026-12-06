// Meldet alle URLs aus dist/sitemap-0.xml an IndexNow (Bing u. a.; Bing speist ChatGPT-Suche und Copilot).
// Nutzung NACH dem Deploy: npm run indexnow. Der Schlüssel steht in src/data/site.json (indexNowKey) und muss als
// public/<schlüssel>.txt (Inhalt = Schlüssel) öffentlich erreichbar sein.
import { readFileSync } from 'node:fs';
import { read, root } from './lib.mjs';
const site = read('site'); const KEY = site.indexNowKey; const HOST = new URL(site.domain).host;
if (!KEY) { console.error('indexNowKey in src/data/site.json ist leer. Schlüssel anlegen (32 Hex-Zeichen), als public/<schlüssel>.txt speichern, deployen, dann erneut.'); process.exit(1); }
const xml = readFileSync(new URL('dist/sitemap-0.xml', root), 'utf8');
const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
['/llms.txt', '/llms-full.txt', '/catalog.json'].forEach((p) => urlList.push('https://' + HOST + p));
const res = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList }) });
console.log('IndexNow:', res.status, res.statusText, '–', urlList.length, 'URLs gemeldet (200/202 = OK)');
