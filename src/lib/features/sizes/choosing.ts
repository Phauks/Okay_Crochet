import type { Pattern } from '#lib/core/crochet/pattern.ts';

/** What still has to be chosen before starting, if anything. */
export const toChoose = ({ sizes, options }: Pick<Pattern, 'sizes' | 'options'>) =>
	sizes && !sizes.chosen
		? 'Choose a size first'
		: options.some((o) => !o.chosen)
			? 'Choose an option first'
			: undefined;

/** Brings the choices into view, for a button that can't do anything until they're made. */
export function showChoices() {
	const picker = document.getElementById('choices');
	picker?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
	picker?.focus({ preventScroll: true });
}
