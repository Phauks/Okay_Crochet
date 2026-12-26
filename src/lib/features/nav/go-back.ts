/** The part of the browser's Navigation API used here. Older browsers don't have it. */
interface Entries {
	entries(): { url: string | null; index: number }[];
	currentEntry: { index: number } | null;
}

/**
 * Goes back to the last time you were on this page, so it's scrolled to where you left it. False
 * when you haven't been there, or the browser can't say, and the page should simply be opened.
 */
export function goBackTo(path: string): boolean {
	const seen = (globalThis as { navigation?: Partial<Entries> }).navigation;
	const now = seen?.currentEntry?.index;
	if (!seen?.entries || now === undefined) return false;
	const last = seen
		.entries()
		.findLast((e) => e.index < now && e.url && new URL(e.url).pathname === path);
	if (!last) return false;
	history.go(last.index - now);
	return true;
}
