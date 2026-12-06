// /welten/<slug>.md: Markdown-Fassung jedes Raums (llms.txt-Konvention: gleiche URL + .md).
import type { APIRoute } from 'astro';
import { guides } from '../../lib/data';
import { guideMarkdown } from '../../lib/agent';
export function getStaticPaths() { return guides.map((g) => ({ params: { slug: g.slug } })); }
export const GET: APIRoute = ({ params }) => new Response(guideMarkdown(params.slug!), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
