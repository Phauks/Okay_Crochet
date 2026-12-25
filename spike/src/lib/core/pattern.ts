/**
 * The pattern as data. Every way in (photo, PDF, link, pasted text) ends here, and everything
 * people see (plain English, the count check, the 3D piece) is worked out from here.
 * Stitches are always held in US terms; UK patterns are converted as they are read.
 */
export type Stitch = 'ch' | 'slst' | 'sc' | 'hdc' | 'dc' | 'tr';

/** One thing the hook does. `over` is how many stitches below it uses up; `make` is how many it leaves. */
export interface Action {
	stitch: Stitch | 'skip';
	make: number;
	over: number;
	/** Goes in the stitch just worked rather than the next one. */
	same?: boolean;
	/** A starting chain that stands in for a stitch ("ch 3, counts as first dc"). */
	standsFor?: Stitch;
}

export type Step =
	| { act: Action; times: number | 'each' }
	/** `to-end` repeats until `leave` stitches are left below. */
	| { group: Step[]; times: number | 'to-end'; leave?: number };

export type Start = 'ring' | 'chain' | 'previous';

export interface Line {
	/** The designer's own words, untouched. */
	source: string;
	kind: 'round' | 'row' | 'chain' | 'note';
	from: number;
	to: number;
	start: Start;
	steps: Step[];
	/** Chains passed over at the start of the first row. */
	skipFirst: number;
	/** The stitch count the designer printed, when there is one. */
	stated?: number;
	turn: boolean;
	join: boolean;
	/** Turning chain that doesn't count as a stitch. */
	turningChain: number;
	/** Repeat these earlier rows in order. */
	copies?: number[];
	/** Extra sentences such as "Fasten off". */
	notes: string[];
	/** Words that couldn't be read as crochet. */
	unread?: string;
}

export interface Part {
	name: string;
	lines: Line[];
}

export interface Pattern {
	parts: Part[];
}

/** One stitch in the finished piece, and the stitches below that it's worked into. */
export interface Made {
	stitch: Stitch;
	/** Indexes into the row below. */
	into: number[];
	kind: 'plain' | 'increase' | 'decrease' | 'chain';
	/** Which printed repeat this stitch is in, such as 2 of 6. */
	repeat?: { at: number; of: number };
	/** Which stitch of its increase this is, such as 1 of 2. */
	share?: { at: number; of: number };
}

export interface MadeRow {
	/** Its number as printed. */
	number: number;
	line: number;
	kind: 'round' | 'row' | 'chain';
	start: Start;
	turned: boolean;
	made: Made[];
	below: number;
	used: number;
}
