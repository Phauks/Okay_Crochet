import type { Stitch } from './pattern.ts';

export const STITCH_NAMES: Record<Stitch, [one: string, many: string]> = {
	ch: ['chain', 'chains'],
	slst: ['slip stitch', 'slip stitches'],
	sc: ['single crochet', 'single crochets'],
	hdc: ['half double crochet', 'half double crochets'],
	dc: ['double crochet', 'double crochets'],
	tr: ['treble crochet', 'treble crochets']
};
