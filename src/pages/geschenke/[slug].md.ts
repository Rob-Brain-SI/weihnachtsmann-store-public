// /geschenke/<id>.md: Markdown-Fassung jedes Geschenks (llms.txt-Konvention: gleiche URL + .md).
import type { APIRoute } from 'astro';
import { products } from '../../lib/data';
import { productMarkdown } from '../../lib/agent';
export function getStaticPaths() { return products.map((p) => ({ params: { slug: p.id } })); }
export const GET: APIRoute = ({ params }) => new Response(productMarkdown(params.slug!), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
