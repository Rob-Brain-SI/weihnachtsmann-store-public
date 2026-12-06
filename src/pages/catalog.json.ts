// /catalog.json: maschinenlesbarer Katalog (Räume, Geschenke, Preise, Marken) für Agenten, Tools und den Geschenk-Finder.
import type { APIRoute } from 'astro';
import { catalog } from '../lib/agent';
export const GET: APIRoute = () => new Response(JSON.stringify(catalog(), null, 1), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
