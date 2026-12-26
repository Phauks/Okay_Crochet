/** How fast you crochet, for the time estimates, the same for every pattern. */
import { PACES, USUAL_PACE } from '#lib/core/crochet/effort.ts';

const KEY = 'pace';
function stored(): number {
	try {
		const rate = Number(localStorage.getItem(KEY));
		return PACES.some((p) => p.rate === rate) ? rate : USUAL_PACE;
	} catch {
		return USUAL_PACE;
	}
}

class Pace {
	#rate = $state(stored());
	get rate(): number {
		return this.#rate;
	}
	set rate(now: number) {
		this.#rate = now;
		try {
			localStorage.setItem(KEY, String(now));
		} catch {
			// It still changes for this visit.
		}
	}
}
export const pace = new Pace();
