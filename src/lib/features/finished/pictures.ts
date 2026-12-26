/** Pictures of finished pieces, drawn one at a time so the screen stays quick. */
import type { SavedPattern } from '#lib/core/library/saved.ts';
import { library } from '../library/library.svelte.ts';

/** Goes up when the drawing changes, so older pictures are drawn again. */
const DRAWING = 1;
let last: Promise<unknown> = Promise.resolve();

/** The finished piece of a saved pattern, from the store or drawn now. */
export function pictureOf(
	{ id, text, terms }: Pick<SavedPattern, 'id' | 'text' | 'terms'>,
	wanted: () => boolean
): Promise<Blob | undefined> {
	const next = last.then(async () => {
		if (!wanted()) return undefined;
		const of = `${DRAWING}|${terms}|${text}`;
		const kept = await library.drawn(id, of);
		if (kept) return kept;
		// Lets the screen draw between pieces.
		await new Promise((r) => setTimeout(r, 30));
		if (!wanted()) return undefined;
		const { drawFinished } = await import('./draw.ts');
		const blob = await drawFinished({ text, terms });
		if (blob) await library.keepDrawn(id, of, blob);
		return blob;
	});
	last = next.catch(() => {});
	return next;
}
