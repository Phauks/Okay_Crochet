import type { Pattern } from '#lib/core/crochet/pattern.ts';

/** What still has to be chosen before starting, if anything. */
export const toChoose = ({ sizes, options }: Pick<Pattern, 'sizes' | 'options'>) =>
	sizes && !sizes.chosen
		? 'Choose a size first'
		: options.some((o) => !o.chosen)
			? 'Choose an option first'
			: undefined;

/** What was chosen, such as "Size M, Folded brim", or an empty string. */
export const choiceWords = ({ sizes, options }: Pick<Pattern, 'sizes' | 'options'>) =>
	[
		sizes?.chosen &&
			(/\bsize\b/i.test(sizes.names[sizes.on]) ? '' : 'Size ') + sizes.names[sizes.on],
		...options.map((o) => o.chosen && o.names[o.on])
	]
		.filter(Boolean)
		.join(', ');
