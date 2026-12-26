/**
 * Real photos of crocheted things from Wikimedia Commons, whose files are all free to reuse with
 * credit. It costs nothing, needs no key, and a browser may ask it directly with `origin=*`
 * (mediawiki.org/wiki/API:Cross-site_requests). Only the words looked for are sent.
 */
export interface Photo {
	title: string;
	src: string;
	/** Its page, which says more about it. */
	page: string;
	by: string;
	license: string;
	licenseLink?: string;
}

const MOST = 18;
/** One of the widths Commons keeps ready. */
const WIDTH = 500;

export async function findPhotos(wanted: string): Promise<Photo[]> {
	const ask = new URLSearchParams({
		action: 'query',
		format: 'json',
		formatversion: '2',
		origin: '*',
		generator: 'search',
		gsrnamespace: '6',
		gsrsearch: `crochet ${wanted} filetype:bitmap`,
		gsrlimit: String(MOST),
		prop: 'imageinfo',
		iiprop: 'url|extmetadata',
		iiextmetadatafilter: 'Artist|LicenseShortName|LicenseUrl',
		iiurlwidth: String(WIDTH)
	});
	const got = await fetch(`https://commons.wikimedia.org/w/api.php?${ask}`, {
		signal: AbortSignal.timeout(12_000),
		referrerPolicy: 'no-referrer'
	});
	if (!got.ok) throw new Error(`Commons answered ${got.status}`);
	return readPhotos(await got.json());
}

const at = (json: unknown, ...path: (string | number)[]): unknown =>
	path.reduce<unknown>(
		(o, k) =>
			typeof o === 'object' && o !== null ? (o as Record<string | number, unknown>)[k] : undefined,
		json
	);
/** The page is only allowed to show pictures from this one address (vite.config.ts). */
const on = (site: 'upload' | 'commons', address: unknown): string | undefined =>
	typeof address === 'string' && address.startsWith(`https://${site}.wikimedia.org/`)
		? address
		: undefined;

/** The photos in an answer. One with no license to show is left out. */
export function readPhotos(json: unknown): Photo[] {
	const error = at(json, 'error', 'info');
	if (error) throw new Error(String(error));
	const pages = at(json, 'query', 'pages');
	return Object.values(pages ?? {})
		.sort((a, b) => Number(at(a, 'index')) - Number(at(b, 'index')))
		.flatMap((p: unknown): Photo[] => {
			const info = at(p, 'imageinfo', 0);
			const src = on('upload', at(info, 'thumburl'));
			const page = on('commons', at(info, 'descriptionurl'));
			const license = at(info, 'extmetadata', 'LicenseShortName', 'value');
			const link = at(info, 'extmetadata', 'LicenseUrl', 'value');
			if (!src || !page || typeof license !== 'string') return [];
			return [
				{
					title: String(at(p, 'title') ?? '')
						.replace(/^File:/, '')
						.replace(/\.\w+$/, '')
						.replace(/_/g, ' '),
					src,
					page,
					by: words(at(info, 'extmetadata', 'Artist', 'value')) || 'Unknown maker',
					license: words(license),
					...(typeof link === 'string' && /^https?:\/\//.test(link) && { licenseLink: link })
				}
			];
		});
}
/** Credits arrive as scraps of a web page. Only their words are kept. */
const words = (html: unknown) =>
	typeof html === 'string'
		? html
				.replace(/<[^>]*>/g, ' ')
				.replace(/&amp;/g, '&')
				.replace(/&(?:nbsp|#160);/g, ' ')
				.replace(/&quot;/g, '"')
				.replace(/&#0?39;/g, "'")
				.replace(/\s+/g, ' ')
				.trim()
				.slice(0, 80)
		: '';
