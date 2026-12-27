/**
 * The pattern as data. Every way in (photo, PDF, link, pasted text) ends here, and everything
 * people see (plain English, the count check, the 3D piece) is worked out from here.
 * Stitches are always held in US terms; UK patterns are converted as they are read.
 */
import type { Choice, Sizes } from './sizes.ts';

/** Of the two loops on top of a stitch, the back one is farther from you. */
export type Loop = 'back' | 'front';
/** Which side of the work a stitch stands out on, when it goes around the post of the one below. */
export type Post = 'front' | 'back';
export type Stitch = 'ch' | 'slst' | 'sc' | 'hdc' | 'dc' | 'tr';

/** So many stitches begun in one place and drawn together into a bump, which counts as one. */
export interface Bunch {
	kind: 'bobble' | 'puff' | 'popcorn' | 'cluster';
	of: number;
}

/** What a stitch is worked into, when the pattern names it. Without this it's the next stitch, whatever it is. */
export type Into =
	/** `together` is for one made of several, such as "dc2tog". */
	| { stitch: Stitch; together?: boolean; post?: Post }
	/** Around a chain space, of so many chains when it says, or into one chain of it, counted from 1. */
	| {
			space: number | 'any';
			chain?: number;
			/** Only a corner of a square will do. */
			corner?: true;
			/** The one the round began in. */
			back?: true;
	  }
	| { bunch: Bunch['kind'] }
	/** Between two stitches worked into different places, where there's no chain. */
	| { gap: true };

/** One thing the hook does. `over` is how many stitches below it uses up; `make` is how many it leaves. */
export interface Action {
	stitch: Stitch | 'skip';
	bunch?: Bunch;
	make: number;
	over: number;
	/** Goes in the stitch just worked rather than the next one. */
	same?: boolean;
	/** A starting chain that stands in for a stitch ("ch 3, counts as first dc"). */
	standsFor?: Stitch;
	/** How many chains that is. */
	chains?: number;
	into?: Into;
	/** Skips every one of these in a row, as in "sk scs and slsts". */
	run?: Stitch[];
	/** Only moves along to where the round starts, so it isn't one of its stitches. */
	travel?: boolean;
	/** Under only this loop at the top of the stitch below, rather than both. */
	loop?: Loop;
	/** Around the upright part of the stitch below, rather than into its top. */
	post?: Post;
	/** A different stitch for each kind below, as in "fpdc around each fpdc and bpdc around each bpdc". */
	by?: { into: { stitch: Stitch; post?: Post }; stitch: Stitch; post?: Post }[];
	/** With yarn that's joined here, rather than carried from the last stitch. */
	fresh?: boolean;
}

export type Step =
	| { act: Action; times: number | 'each' }
	/** `to-end` repeats until `leave` stitches are left below. */
	| {
			group: Step[];
			times: number | 'to-end';
			leave?: number;
			/** Printed as "5 more times", so `times` is one more than that. */
			more?: boolean;
			/** Repeats only as far as the next corner of a square. */
			until?: 'corner';
	  };

/** One entry of a count such as "(12 dcs, 6 ch-1 spaces)". */
export type Counted = { count: number } & (
	| { stitch: Stitch; together?: boolean; post?: Post }
	| { space: number }
	| { bunch: Bunch['kind'] }
	/** Of any kind, as in "12 sts". */
	| { any: true }
);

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
	/** What was taken as usual, because the pattern doesn't say. */
	assumed?: string;
	/** Rounds or rows before this that are only for other sizes or options. */
	passed?: number[];
	kind: 'round' | 'row' | 'chain' | 'note';
	/** What the pattern calls its rounds, when that's "Row". */
	word?: 'Row';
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
	/** The yarn to change to once this is made. */
	yarnAfter?: Line['yarn'];
	/** Chains passed over at the start of the first row. */
	skipFirst: number;
	/** The stitch those chains count as, when the pattern says they do. */
	skipCounts?: Stitch;
	/** Chains made at the very end, for the height of the next row. */
	chainAfter?: number;
	/** Only a number, such as "3.", with no word for what it is. */
	numbered?: true;
	/** The stitch count the designer printed, when there is one. */
	stated?: number;
	/** The count, when it lists each kind of stitch. */
	tally?: Counted[];
	/** The printed count was there but too faint to read. */
	faint?: boolean;
	turn: boolean;
	join: boolean;
	/** The last stitch of all is left out, because the join takes its place. */
	joinsLast?: boolean;
	/** Turning chain that doesn't count as a stitch. */
	turningChain: number;
	/** Repeat these earlier rows in order. */
	copies?: number[];
	/** Not numbered itself: "Repeat for the second leg, ending on Row 66". */
	again?: boolean;
	/** The name of a stretch of one piece, such as "Legs". */
	section?: boolean;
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
	bunch?: Bunch;
	/** Indexes into the row below. */
	into: number[];
	kind: 'plain' | 'increase' | 'decrease' | 'chain';
	/** Which printed repeat this stitch is in, such as 2 of 6. */
	repeat?: { at: number; of: number };
	/** Which stitch of its increase this is, such as 1 of 2. */
	share?: { at: number; of: number };
	/** Which chain of its length this is. */
	chain?: { at: number; of: number };
	/** Worked around a chain space of this many chains. `into` is then the middle one. */
	space?: number;
	/** Worked between two stitches. `into` is the one either side. */
	gap?: boolean;
	/** In the same place as the stitch before it. */
	same?: boolean;
	/** How many chains stand in for it, at the start of a round. */
	chains?: number;
	/** Those chains are ones of the starting chain that were passed over, so they're already made. */
	passed?: boolean;
	/** Worked under only this loop. */
	loop?: Loop;
	/** Worked around the post of the one below, standing out on this side as you make it. */
	post?: Post;
	/** A slip stitch that only moves along to where the round starts. */
	travel?: boolean;
	/** Made with yarn joined here. */
	fresh?: boolean;
}

export interface MadeRow {
	/** Set when it starts from joined chains or a single chain rather than a magic ring. */
	ring?: Line['ring'];
	/** Its number as printed. */
	number: number;
	line: number;
	kind: 'round' | 'row' | 'chain';
	word?: 'Row';
	/** The line it repeats, when it's worked from another one. */
	copyOf?: number;
	/** And the number of the row there. */
	sameAs?: number;
	start: Start;
	turned: boolean;
	made: Made[];
	below: number;
	used: number;
}
