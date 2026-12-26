import { describe, expect, it } from 'vitest';
import { search } from './search.ts';

const item = (name: string, groups: string[], about = '') => ({ name, groups, about });
const all = [
	item('Simple beanie', ['To wear'], 'winter head double crochet'),
	item('Sitting bear', ['Toys', 'Baby'], 'teddy animal'),
	item('Baby blanket', ['Baby', 'Home'], 'soft throw'),
	item('Café coaster', ['Home'], 'mug bear')
];
const names = (typed: string) => search(all, typed).map((i) => i.name);

describe('search', () => {
	it('gives everything, in order, with nothing typed', () => {
		expect(names('  ')).toEqual(all.map((i) => i.name));
	});
	it('finds half-typed words, whatever the capitals or accents', () => {
		expect(names('BEAN')).toEqual(['Simple beanie']);
		expect(names('cafe')).toEqual(['Café coaster']);
	});
	it('needs every word, in any place', () => {
		expect(names('baby toys')).toEqual(['Sitting bear']);
		expect(names('baby hat')).toEqual([]);
	});
	it('puts a match in the name first', () => {
		expect(names('bear')).toEqual(['Sitting bear', 'Café coaster']);
		expect(names('baby')).toEqual(['Baby blanket', 'Sitting bear']);
	});
	it('knows words that mean the same', () => {
		expect(names('hats')).toEqual(['Simple beanie']);
		expect(names('afghan')).toEqual(['Baby blanket']);
	});
});
