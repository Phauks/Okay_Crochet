import { expect, it } from 'vitest';
import { patternLines } from './web-page.ts';

it('keeps the pattern and leaves the rest of the page', () => {
	const page = `My Little Acorn
Hello friends! Last autumn I walked 3 miles and found an acorn.
Materials
4mm hook
Cap
Advertisement
Rnd 1: 6 sc in MR (6)
Pin it for later!
Rnd 2: inc x 6 (12)
Fasten off, leaving a long tail.
You may also like
Nut
Rnd 1: 6 sc in MR (6)
Rnd 2: inc x 6 (12)
Assembly
Sew the cap to the nut.
Weave in the ends.
Share this
Sew many more ideas in my shop`;
	expect(patternLines(page.split('\n'))).toEqual([
		'Cap',
		'Rnd 1: 6 sc in MR (6)',
		'Rnd 2: inc x 6 (12)',
		'Fasten off, leaving a long tail.',
		'Nut',
		'Rnd 1: 6 sc in MR (6)',
		'Rnd 2: inc x 6 (12)',
		'Assembly',
		'Sew the cap to the nut.',
		'Weave in the ends.'
	]);
});
it('finds nothing on a page with no pattern', () => {
	expect(patternLines(['Ten best yarns', 'Row 5 was my favourite seat'])).toEqual([]);
});
