/** Finds patterns by any words about them: name first, then category, then everything else. */
export interface Findable {
	name: string;
	groups: readonly string[];
	/** Everything else worth looking through. */
	about: string;
}

/** Words that mean the same thing to someone looking. */
const SAME = [
	['hat', 'beanie', 'cap'],
	['toy', 'toys', 'amigurumi', 'plush', 'stuffed', 'stuffie'],
	['bunny', 'rabbit'],
	['mushroom', 'toadstool'],
	['blanket', 'afghan', 'throw'],
	['christmas', 'xmas'],
	['dishcloth', 'washcloth', 'cloth'],
	['favorite', 'favourite']
];

export const fold = (text: string) =>
	text
		.normalize('NFD')
		.replace(/[\u0300-\u036f'’]/g, '')
		.toLowerCase();
const wordsOf = (text: string) => fold(text).match(/[\p{L}\p{N}]+/gu) ?? [];

/** 3 for a match in the name, 2 for a category, 1 for anything else, 0 for none. */
function rank(term: string, item: Findable): number {
	// Each word typed may be half finished. A word that means the same has to match whole.
	const same = SAME.filter((s) => s.includes(term) || s.includes(term.replace(/s$/, ''))).flat();
	const hit = (text: string) =>
		wordsOf(text).some((w) => w.startsWith(term) || same.includes(w) || `${w}s` === term);
	if (hit(item.name)) return 3;
	if (item.groups.some(hit)) return 2;
	return hit(item.about) ? 1 : 0;
}

/** The items that match every word typed, best first. With nothing typed, all of them as they came. */
export function search<T extends Findable>(items: readonly T[], typed: string): T[] {
	const terms = wordsOf(typed);
	return items
		.map((item) => ({ item, ranks: terms.map((t) => rank(t, item)) }))
		.filter(({ ranks }) => ranks.every(Boolean))
		.sort((a, b) => sum(b.ranks) - sum(a.ranks))
		.map(({ item }) => item);
}
const sum = (ns: number[]) => ns.reduce((a, b) => a + b, 0);
