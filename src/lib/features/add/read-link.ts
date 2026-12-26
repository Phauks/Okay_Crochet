/** Gets a pattern from a web address. The Worker fetches the page; the rest happens on the device. */
import { patternLines } from '#lib/core/reading/web-page.ts';
import type { Refusal } from '../../../../worker/link.ts';

/** Something to tell the person, in words. */
export class LinkProblem extends Error {}

const PASTE = 'You can copy the words from the page and paste them below.';
const SAY: Record<Refusal, string> = {
	address: "That doesn't look like a web address. It should start with https://",
	refused: `That site won't let the app read its page. It may need you to sign in. ${PASTE}`,
	missing: "There's no page at that address. Check it for a missing piece.",
	kind: "That link isn't a web page, a PDF or a picture.",
	big: 'That file is too big to read.',
	slow: `That site took too long to answer. Try again, or paste the words below.`,
	failed: `I couldn't open that page. ${PASTE}`
};

export type FromLink = { file: File; link: string } | { text: string; name?: string; link: string };

/** A pasted address, with the https:// people leave off. */
export const addressIn = (typed: string) => {
	const t = typed.trim();
	return /^https?:\/\//i.test(t) ? t : `https://${t}`;
};

export async function readLink(typed: string): Promise<FromLink> {
	const link = addressIn(typed);
	let got: Response;
	try {
		got = await fetch(`/link?url=${encodeURIComponent(link)}`);
	} catch {
		throw new LinkProblem('Reading a link needs a connection. Try again when you have one.');
	}
	if (!got.ok) {
		const { why } = (await got.json().catch(() => ({}))) as { why?: Refusal };
		throw new LinkProblem(SAY[why ?? 'failed'] ?? SAY.failed);
	}
	const kind = got.headers.get('X-Kind') ?? '';
	const bytes = await got.arrayBuffer().catch(() => {
		throw new LinkProblem(SAY.big);
	});
	if (/^(application\/pdf|image\/)/i.test(kind)) {
		const type = kind.split(';')[0].trim();
		return { file: new File([bytes], type.endsWith('pdf') ? 'page.pdf' : 'page', { type }), link };
	}
	const text = decode(bytes, kind);
	const page = /^text\/plain/i.test(kind) ? { lines: text.split(/\r?\n/) } : linesOf(text);
	const lines = patternLines(page.lines);
	if (!lines.length)
		throw new LinkProblem(`I couldn't find any numbered rounds or rows on that page. ${PASTE}`);
	return { text: lines.join('\n'), name: page.name, link };
}

function decode(bytes: ArrayBuffer, kind: string): string {
	const start = new TextDecoder('latin1').decode(bytes.slice(0, 2048));
	const set = /charset=["']?([\w-]+)/i.exec(kind)?.[1] ?? /charset=["']?([\w-]+)/i.exec(start)?.[1];
	try {
		return new TextDecoder(set ?? 'utf-8').decode(bytes);
	} catch {
		return new TextDecoder().decode(bytes);
	}
}

const NOT_PATTERN =
	'script,style,noscript,template,svg,iframe,form,nav,footer,aside,button,select,[hidden],[id*="comment" i],[class*="comment" i],[class*="related" i]';
const BLOCK =
	/^(ADDRESS|ARTICLE|BLOCKQUOTE|BR|DD|DIV|DL|DT|FIGCAPTION|H[1-6]|HR|LI|MAIN|OL|P|PRE|SECTION|TABLE|TD|TH|TR|UL)$/;

/** The words a page shows, a line for each block. The page is never run or drawn. */
function linesOf(html: string): { lines: string[]; name?: string } {
	const doc = new DOMParser().parseFromString(html, 'text/html');
	const title =
		doc.querySelector('meta[property="og:title"]')?.getAttribute('content') ||
		doc.querySelector('h1')?.textContent ||
		doc.title;
	for (const e of doc.querySelectorAll(NOT_PATTERN))
		// Some sites put "comment" on the whole page's wrapper.
		if (!e.matches('html,body,main,article') && !e.querySelector('main,article')) e.remove();
	let text = '';
	const walk = (node: Node) => {
		if (node.nodeType === Node.TEXT_NODE)
			text += node.parentElement?.closest('pre')
				? node.textContent
				: (node.textContent ?? '').replace(/\s+/g, ' ');
		const block = BLOCK.test(node.nodeName);
		if (block) text += '\n';
		node.childNodes.forEach(walk);
		if (block) text += '\n';
	};
	walk(doc.body);
	const name = title
		?.split(/\s+[|–—-]\s+/)[0]
		.replace(/\s+/g, ' ')
		.trim()
		.slice(0, 60);
	return { lines: text.split('\n'), name: name || undefined };
}
