// /index.md: Startseite als Markdown für KI-Assistenten.
import type { APIRoute } from 'astro';
import { homeMarkdown } from '../lib/agent';
export const GET: APIRoute = () => new Response(homeMarkdown(), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
