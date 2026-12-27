/**
 * Stitches worked around the post of the one below, which is its upright part, rather than into its
 * top. Side by side, front ones and back ones make ribbing.
 *
 * How they're made and written was checked against yarnspirations.com (Ultimate Guide to Crochet
 * Post Stitches), christacodesign.com, hearthookhome.com and dummies.com on 2026-12-27.
 */
import type { Post, Stitch } from './pattern.ts';

/** One of them as a single word, for the parser, always in US terms. */
export const POST_TOKENS = '[fb]p_(?:sc|hdc|dc|tr)';
export function fromPost(word: string): { stitch: Stitch; post: Post } | undefined {
	const m = /^([fb])p_(sc|hdc|dc|tr)$/.exec(word);
	return m ? { stitch: m[2] as Stitch, post: m[1] === 'f' ? 'front' : 'back' } : undefined;
}

/** Turns "FPdc", "front post double crochet" and "raised treble front" into that word, in small letters. */
export function postTokens(text: string, names: Record<string, Stitch>): string {
	const st = Object.keys(names)
		.filter((n) => names[n] !== 'ch' && names[n] !== 'slst')
		.sort((a, b) => b.length - a.length)
		.join('|');
	const word = (side: string, name: string) => `${side[0]}p_${names[name]}`;
	return (
		text
			.replace(/\b(front|back)[- ]post\b/g, (_, w: string) => `${w[0]}p`)
			.replace(new RegExp(`\\braised (${st}) (front|back)\\b`, 'g'), (_, n, w) => word(w, n))
			.replace(new RegExp(`\\br(${st})([fb])\\b`, 'g'), (_, n, w) => word(w, n))
			.replace(new RegExp(`\\b(${st})/r([fb])\\b`, 'g'), (_, n, w) => word(w, n))
			.replace(
				new RegExp(`(\\d+ ?)?(?<![a-z])([fb])p[- ]?(${st})s?(?= ?\\d+ ?tog|\\b)`, 'g'),
				(_, n: string | undefined, w: string, name: string) =>
					`${n ? `${n.trim()} ` : ''}${word(w, name)}`
			)
			.replace(
				new RegExp(`(?<![a-z_])(${st}) around (?:the )?([fb])p of\\b`, 'g'),
				(_, n, w) => `${word(w, n)} around post of`
			)
			// "Around" one stitch is where it goes. "Around" with nothing after it is all the way round.
			.replace(
				new RegExp(
					`(${POST_TOKENS}(?: ?\\d+ ?tog)?)(?: st)? (?:in|around) (?:(?:the )?posts? of )?(?:the )?(?=(?:next|each|every|same|first|last|st|${POST_TOKENS}|${st})\\b)`,
					'g'
				),
				'$1 in '
			)
			.replace(
				new RegExp(
					`(${POST_TOKENS} in [^,;()[\\]*]*?) (?:in|of|from) (?:the )?prev(?:ious)? (?:row|rnd|round)\\b`,
					'g'
				),
				'$1'
			)
	);
}

export const POST_NAMES = { front: 'front post', back: 'back post' };
