/** A file holding every saved pattern, to keep somewhere safe or move to another device. */
import { FORMAT, readSaved, type SavedPattern } from './saved.ts';

export interface Copy {
	patterns: SavedPattern[];
	/** Each pattern's page picture as a data address, by the pattern's id. */
	pictures: Record<string, string>;
}

export const writeCopy = (copy: Copy): string =>
	JSON.stringify({ app: 'okay-crochet', format: FORMAT, ...copy });

/** What a file holds, or undefined when it isn't one of these copies. */
export function readCopy(text: string): Copy | undefined {
	let json: unknown;
	try {
		json = JSON.parse(text);
	} catch {
		return undefined;
	}
	if (typeof json !== 'object' || json === null) return undefined;
	const { app, patterns, pictures } = json as Record<string, unknown>;
	if (app !== 'okay-crochet' || !Array.isArray(patterns)) return undefined;
	const all = typeof pictures === 'object' && pictures !== null ? Object.entries(pictures) : [];
	return {
		patterns: patterns.map(readSaved).filter((p) => p !== undefined),
		pictures: Object.fromEntries(
			all.filter(
				(e): e is [string, string] =>
					typeof e[1] === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(e[1])
			)
		)
	};
}

/**
 * The patterns in a copy that aren't here yet. Nothing here is ever replaced: one that has
 * changed since comes in beside it under a new id.
 */
export function newOnes(
	here: readonly SavedPattern[],
	copy: Copy,
	makeId: () => string
): { pattern: SavedPattern; picture?: string }[] {
	return copy.patterns.flatMap((p) => {
		if (here.some((h) => h.text === p.text && h.name === p.name)) return [];
		const taken = here.some((h) => h.id === p.id);
		return [{ pattern: taken ? { ...p, id: makeId() } : p, picture: copy.pictures[p.id] }];
	});
}
