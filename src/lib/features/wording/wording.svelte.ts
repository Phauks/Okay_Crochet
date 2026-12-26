/** Whether instructions are shown in plain English or in abbreviations, the same in every pattern. */
import { sayLine } from '#lib/core/crochet/english.ts';
import type { Terms } from '#lib/core/crochet/parse.ts';
import type { Line, MadeRow } from '#lib/core/crochet/pattern.ts';
import { shortLine } from '#lib/core/crochet/short.ts';

export type Wording = 'plain' | 'short';
const KEY = 'wording';

function stored(): Wording {
	try {
		return localStorage.getItem(KEY) === 'short' ? 'short' : 'plain';
	} catch {
		return 'plain';
	}
}

class Choice {
	#is = $state<Wording>(stored());
	get is(): Wording {
		return this.#is;
	}
	set is(now: Wording) {
		this.#is = now;
		try {
			localStorage.setItem(KEY, now);
		} catch {
			// It still changes for this visit.
		}
	}
}
export const wording = new Choice();

export const sayIn = (w: Wording, line: Line, rows: readonly MadeRow[], terms: Terms) =>
	w === 'short' ? shortLine(line, rows, terms) : sayLine(line, rows);
