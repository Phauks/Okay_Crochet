/** How a finished piece looks: where each part goes once it's sewn, for drawing its picture. */
import type { Vec } from '../shape.ts';

/** Lengths are in stitches, turns in degrees. Each part starts out centred, with its first round on top. */
export interface Put {
	at?: Vec;
	turn?: Vec;
	/** Pressed flat or drawn in, as a share of its own size each way. */
	squash?: Vec;
}
export interface Bead {
	at: Vec;
	size: number;
	colour: string;
}
export interface Finished {
	/** One for each part, in order, counting every copy. */
	parts?: Put[];
	/** Eyes, buttons and the like. */
	beads?: Bead[];
	/** Where it's looked at from. */
	from?: Vec;
}
