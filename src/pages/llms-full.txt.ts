// /llms-full.txt: alle Räume als ein Markdown-Dokument.
import type { APIRoute } from 'astro';
import { site, guides } from '../lib/data';
import { abs, BUILD_DATE, guideMarkdown } from '../lib/agent';
export const GET: APIRoute = () => {
  const head = `# ${site.name}: alle Geschenkwelten (Volltext)\n\n> ${site.tagline}. Kuratierte Weihnachtsgeschenke direkt von Herstellern, Manufakturen, Familienbetrieben und Fachhändlern in Deutschland, Österreich und der Schweiz. Keine Amazon-Links. Preise in Euro inkl. MwSt., ohne Versand, nur mit Prüfdatum. ${site.name} verkauft nichts; Links können Werbelinks sein (${abs('/werbehinweis/')}).\n\nÜbersicht: ${abs('/llms.txt')} · Katalog: ${abs('/catalog.json')} · Erzeugt: ${BUILD_DATE}\n`;
  return new Response([head, ...guides.map((g) => guideMarkdown(g.slug))].join('\n\n---\n\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
