// Gemeinsame Helfer für die Node-Skripte: Daten lesen und schreiben.
import { readFileSync, writeFileSync } from 'node:fs';
export const root = new URL('../', import.meta.url);
export const file = (name) => new URL(`src/data/${name}.json`, root);
export const read = (name) => JSON.parse(readFileSync(file(name), 'utf8'));
export const write = (name, data) => writeFileSync(file(name), JSON.stringify(data, null, 1) + '\n');
export const today = () => new Date().toISOString().slice(0, 10);
export const slugify = (s) => String(s).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
