import { describe, expect, it } from 'vitest';
import { readPhotos } from './photos.ts';

const page = (index: number, more: object = {}) => ({
	index,
	title: `File:Crochet hat ${index}.jpg`,
	imageinfo: [
		{
			thumburl: `https://upload.wikimedia.org/thumb/${index}.jpg`,
			descriptionurl: `https://commons.wikimedia.org/wiki/File:${index}.jpg`,
			extmetadata: {
				Artist: { value: '<a href="//x">Ann &amp; Bo</a>' },
				LicenseShortName: { value: 'CC BY-SA 4.0' },
				LicenseUrl: { value: 'https://creativecommons.org/licenses/by-sa/4.0' }
			},
			...more
		}
	]
});

describe('photos from Commons', () => {
	it('reads them best first, with plain credits', () => {
		const got = readPhotos({ query: { pages: [page(2), page(1)] } });
		expect(got.map((p) => p.title)).toEqual(['Crochet hat 1', 'Crochet hat 2']);
		expect(got[0]).toMatchObject({ by: 'Ann & Bo', license: 'CC BY-SA 4.0' });
	});
	it('leaves out one with no license, or a picture from anywhere else', () => {
		expect(
			readPhotos({
				query: {
					pages: [page(1, { extmetadata: {} }), page(2, { thumburl: 'https://evil.example/a.jpg' })]
				}
			})
		).toEqual([]);
	});
	it('copes with nothing found, and says when it was refused', () => {
		expect(readPhotos({ batchcomplete: true })).toEqual([]);
		expect(() => readPhotos({ error: { info: 'Too many' } })).toThrow('Too many');
	});
});
