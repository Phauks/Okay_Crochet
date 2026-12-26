import { fetchLink } from './link.ts';

/**
 * Answers addresses with no file of their own. Every route is the same page, so they get that,
 * except a missing build file: answered with the page, a browser would keep the page in the
 * file's place (Grimbinder's worker/app-page.ts does the same).
 */
export default {
	async fetch(request, env) {
		const url = new URL(request.url);
		if (/^\/(_app|reader)\//.test(url.pathname))
			return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } });
		if (url.pathname === '/link') return fetchLink(request);
		return env.ASSETS.fetch(new Request(new URL('/', url), request));
	}
} satisfies ExportedHandler<{ ASSETS: Fetcher }>;
