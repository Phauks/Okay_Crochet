import { describe, expect, it } from 'vitest';
import { newOnes, readCopy, writeCopy } from './copy.ts';
import { nameOf, newSaved, readSaved } from './saved.ts';

const one = newSaved({ text: 'Little Bear\nRnd 1: 6 sc in MR (6)', terms: 'US' }, 'a', 5);

describe('a saved pattern', () => {
	it('is named after its title', () => {
		expect(one.name).toBe('Little Bear');
		expect(nameOf('Rnd 1: 6 sc in MR (6)')).toBe('My pattern');
	});
	it('reads back as it was', () => {
		expect(readSaved(JSON.parse(JSON.stringify(one)))).toEqual(one);
	});
	it.each([
		null,
		'x',
		{},
		{ ...one, format: 2 },
		{ ...one, craft: 'origami' },
		{ ...one, text: 4 }
	])('turns down what it cannot read', (json) => expect(readSaved(json)).toBeUndefined());
	it('keeps its categories and favorite, and drops what is not one', () => {
		const kept = { ...one, favorite: true, groups: ['Toys', 'For Sam'], from: 'bear' };
		expect(readSaved(JSON.parse(JSON.stringify(kept)))).toEqual(kept);
		expect(readSaved({ ...one, favorite: 'yes', groups: [' Toys ', 'Toys', '', 4] })).toEqual({
			...one,
			groups: ['Toys']
		});
	});
	it('survives a damaged place', () => {
		expect(readSaved({ ...one, part: -1, places: [3, 'x', null] })).toMatchObject({
			part: 0,
			places: [3, 0, 0]
		});
	});
});

describe('a copy', () => {
	const copy = { patterns: [one], pictures: { a: 'data:image/jpeg;base64,AA' } };
	it('reads back as it was', () => expect(readCopy(writeCopy(copy))).toEqual(copy));
	it('turns down other files', () => {
		expect(readCopy('not json')).toBeUndefined();
		expect(readCopy('{"patterns":[]}')).toBeUndefined();
	});
	it('leaves out a picture that is not one', () => {
		const odd = writeCopy({ ...copy, pictures: { a: 'https://example.com/x.png' } });
		expect(readCopy(odd)?.pictures).toEqual({});
	});
	it('never replaces what is already here', () => {
		expect(newOnes([one], copy, () => 'b')).toEqual([]);
		const changed = { ...one, text: 'Changed' };
		expect(newOnes([changed], copy, () => 'b')[0].pattern.id).toBe('b');
		expect(newOnes([], copy, () => 'b')[0]).toEqual({ pattern: one, picture: copy.pictures.a });
	});
});
