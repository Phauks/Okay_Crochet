/**
 * Fetches the page behind a link, because a browser may not read another site's pages itself.
 * It only passes the page along: the app reads it on the device, and nothing is kept here.
 * Only this app's own pages can ask, and only for public pages, PDFs and pictures.
 */
const MOST_BYTES = 15_000_000;
const SLOWEST = 12_000;
const MOST_HOPS = 5;
const KINDS =
	/^(text\/html|application\/xhtml\+xml|text\/plain|application\/pdf|image\/(jpeg|png|webp))\b/i;

/** Why a page couldn't be fetched, for the app to put into words. */
export type Refusal = 'address' | 'refused' | 'missing' | 'kind' | 'big' | 'slow' | 'failed';

const no = (why: Refusal, status: number) =>
	Response.json({ why }, { status, headers: { 'Cache-Control': 'no-store' } });

/** A public web address, or undefined for anything that could point inside a network. */
export function publicAddress(text: string, base?: string): URL | undefined {
	const url = URL.parse(text, base);
	if (!url || !/^https?:$/.test(url.protocol) || url.port || url.username || url.password)
		return undefined;
	const host = url.hostname.replace(/\.$/, '');
	// A name with a dot whose last part has a letter, so no "localhost" and no bare IP address.
	if (
		!/\.[a-z][a-z0-9-]*$/i.test(host) ||
		/\.(local|localhost|internal|lan|home|arpa)$/i.test(host)
	)
		return undefined;
	return url;
}

export async function fetchLink(request: Request): Promise<Response> {
	const from = request.headers.get('Sec-Fetch-Site');
	if (request.method !== 'GET' || (from && from !== 'same-origin')) return no('refused', 403);
	let url = publicAddress(new URL(request.url).searchParams.get('url') ?? '');
	if (!url) return no('address', 400);
	try {
		const signal = AbortSignal.timeout(SLOWEST);
		let got: Response | undefined;
		for (let hop = 0; hop < MOST_HOPS; hop++) {
			got = await fetch(url.href, {
				redirect: 'manual',
				signal,
				headers: {
					'User-Agent': 'Mozilla/5.0 (compatible; OkayCrochet)',
					Accept: 'text/html,application/pdf,text/plain,image/*;q=0.8',
					'Accept-Language': 'en'
				}
			});
			const to = got.status >= 300 && got.status < 400 ? got.headers.get('Location') : null;
			if (!to) break;
			await got.body?.cancel();
			// Each step is checked, so a public page can't send this somewhere private.
			url = publicAddress(to, url.href);
			if (!url) return no('address', 400);
			got = undefined;
		}
		if (!got) return no('failed', 502);
		if (!got.ok || !got.body) {
			await got.body?.cancel();
			if (got.status === 404 || got.status === 410) return no('missing', 404);
			return no([401, 402, 403, 429, 451].includes(got.status) ? 'refused' : 'failed', 502);
		}
		const kind = got.headers.get('Content-Type') ?? '';
		if (!KINDS.test(kind)) return (await got.body.cancel(), no('kind', 415));
		if (+(got.headers.get('Content-Length') ?? 0) > MOST_BYTES)
			return (await got.body.cancel(), no('big', 413));
		let bytes = 0;
		const capped = got.body.pipeThrough(
			new TransformStream<Uint8Array, Uint8Array>({
				transform(chunk, out) {
					bytes += chunk.byteLength;
					if (bytes > MOST_BYTES) out.error(new Error('Too big'));
					else out.enqueue(chunk);
				}
			})
		);
		// Never sent as a web page, so someone else's page can't run as part of this site.
		return new Response(capped, {
			headers: {
				'Content-Type': 'application/octet-stream',
				'Content-Disposition': 'attachment',
				'Content-Security-Policy': "default-src 'none'; sandbox",
				'X-Content-Type-Options': 'nosniff',
				'X-Kind': kind,
				'Cache-Control': 'no-store'
			}
		});
	} catch (error) {
		return error instanceof Error && error.name === 'TimeoutError'
			? no('slow', 504)
			: no('failed', 502);
	}
}
