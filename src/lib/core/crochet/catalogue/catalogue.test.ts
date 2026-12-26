import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { parsePattern } from '../parse.ts';
import { workPart } from '../work.ts';
import { CATALOGUE } from './catalogue.ts';
import { FINISHED } from './own.ts';
import { rounds } from './rounds.ts';

describe('the patterns that come with the app', () => {
	it.each(CATALOGUE.map((e) => [e.id, e] as const))('%s adds up, stitch by stitch', (id, entry) => {
		const { parts } = parsePattern(entry.text, entry.terms);
		expect(parts.length).toBeGreaterThan(0);
		for (const part of parts) {
			const { rows, problems } = workPart(part);
			expect(problems).toEqual([]);
			expect(rows.length).toBeGreaterThan(0);
			expect(part.lines.find((l) => l.yarn)?.yarn?.colour ?? 'one yarn').toBeTruthy();
		}
		const put = FINISHED[id]?.parts;
		if (put) expect(put).toHaveLength(parts.length);
		expect(existsSync(`static/finished/${id}.webp`)).toBe(true);
	});
	it.each(CATALOGUE.map((e) => [e.id, e] as const))(
		'%s adds up in every size and with every option',
		(_, { text, terms }) => {
			const { sizes, options } = parsePattern(text, terms);
			for (const size of sizes?.names ?? [undefined])
				for (const { key, names } of options.length ? options : [{ key: '', names: [''] }])
					for (const name of names) {
						const { parts } = parsePattern(text, terms, { size, options: { [key]: name } });
						expect(parts.flatMap((p) => workPart(p).problems)).toEqual([]);
					}
		}
	);
	it('has one of each id, and a source for every one', () => {
		expect(new Set(CATALOGUE.map((e) => e.id)).size).toBe(CATALOGUE.length);
		for (const e of CATALOGUE) {
			expect(e.source).toBeTruthy();
			expect(e.text).toBeTruthy();
		}
	});
	it('refuses a change that cannot be spread evenly', () => {
		expect(() => rounds([6, 10])).toThrow();
	});
});
