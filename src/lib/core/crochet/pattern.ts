/**
 * The pattern as data. Every way in (photo, PDF, link, pasted text) ends here, and everything
 * people see (plain English, the count check, the 3D piece) is worked out from here.
 * Stitches are always held in US terms; UK patterns are converted as they are read.
 */
import type { Choice, Sizes } from './sizes.ts';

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

export interface Strand {
	chain: number;
	skipFirst: number;
	steps: Step[];
}

export interface Line {
	/** The designer's own words, untouched but for the numbers of other sizes. */
	source: string;
	/** The whole line as printed, when it holds more than your size. */
	printed?: string;
	/** Its place in the pattern's `printed` lines. */
	at?: number;
	/** Why it isn't clear what this line is for. */
	unclear?: string;
	/** Rounds or rows before this that are only for other sizes or options. */
	passed?: number[];
	kind: 'round' | 'row' | 'chain' | 'note';
	from: number;
	to: number;
	start: Start;
	/** Chains made at the start of this same line, before it's worked into. */
	chain?: number;
	/** A ring made of joined chains, or stitches all worked into one chain, instead of a magic ring. */
	ring?: { chain: number; joined: boolean };
	steps: Step[];
	/** Worked back along the other side of the starting chain, which makes an oval. */
	back?: Step[];
	/** More lengths, each with a chain of its own, grown from where the first one ended. */
	strands?: Strand[];
	/** The yarn it's made in: the pattern's code for it, and its colour when the pattern says. */
	yarn?: { code: string; colour?: string };
	/** Chains passed over at the start of the first row. */
	skipFirst: number;
	/** The stitch count the designer printed, when there is one. */
	stated?: number;
	/** The printed count was there but too faint to read. */
	faint?: boolean;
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
	/** Which one this is, when the pattern asks for several the same. */
	copy?: { at: number; of: number };
}

/** Something printed before the first round that you need to know, such as the hook. */
export interface About {
	kind: 'gauge' | 'needs' | 'measures';
	text: string;
	/** The whole line, when it holds more than your size. */
	printed?: string;
	at: number;
}

export interface Pattern {
	/** Every line as printed, in order, with those that wrapped put back together. */
	printed: string[];
	/** Where each finishing step is in `printed`. */
	finishingAt: number[];
	/** The sizes it comes in, and the one these lines are for. */
	sizes?: Sizes;
	/** Other choices it gives, such as two kinds of edge. */
	options: Choice[];
	about: About[];
	parts: Part[];
	/** General advice given before the first part. */
	notes: string[];
	/** How the finished parts go together. */
	finishing: string[];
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
	/** Set when it starts from joined chains or a single chain rather than a magic ring. */
	ring?: Line['ring'];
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
