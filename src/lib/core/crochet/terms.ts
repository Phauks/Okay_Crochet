/**
 * Works out whether a pattern is written in US or UK terms. The same abbreviation can mean a
 * different stitch in each, so it goes by what only one of them would write, and says so when
 * nothing settles it.
 */
import type { Terms } from './parse.ts';

/** Words whose stitch depends on the terms. Without one of these, the terms change nothing. */
const DIFFERS = /\b(?:dc|tr|dtr|htr)(?:\d ?tog)?\b|\b(?:double|treble)s?\b(?! knit)/i;

const SAYS = {
	US: /\b(?:US|U\.S\.|USA|American)\b[^.\n]{0,20}\b(?:terms?|terminology|abbreviations?|notation)\b/i,
	UK: /\b(?:UK|U\.K\.|British)\b[^.\n]{0,20}\b(?:terms?|terminology|abbreviations?|notation)\b/i
};
/** Stitches with a name of their own in one set of terms, which the other never uses. */
const ONLY = {
	US: /\b(?:sc|hdc|fsc|fdc)(?:\d ?tog)?\b|\bsingle crochets?\b|\bhalf[- ]double\b/gi,
	UK: /\b(?:htr)(?:\d ?tog)?\b|\bhalf[- ]treble\b/gi
};
/** How each stitch sits: the chains it stands on, or where it goes in the first round. */
const TALL: Record<Terms, RegExp[]> = {
	US: [
		/\bch(?:ain)? ?[23]\b[^.\n]{0,45}?\bdc\b/gi,
		/\bch(?:ain)? ?[45]\b[^.\n]{0,45}?\btr\b/gi,
		/\bdc in (?:the )?(?:3rd|4th) ch\b/gi,
		/\btr in (?:the )?5th ch\b/gi
	],
	UK: [
		/\bch(?:ain)? ?1\b[^.\n\d]{0,30}?\bdc\b/gi,
		/\bch(?:ain)? ?3\b[^.\n]{0,45}?\btr\b/gi,
		/\bdc in (?:the )?2nd ch\b/gi,
		/\btr in (?:the )?4th ch\b/gi,
		/(?:\b[5-8] dc in(?:to)? (?:a |the )?(?:magic |adjustable )?(?:ring|circle|loop|mr)\b|\bmr[,:]? [5-8] dc\b)/gi
	]
};
/** Everyday words that lean one way. */
const LEANS = {
	US: /\b(?:skip|sk|gauge|colors?|gray|fasten off|worsted|bind off)\b/gi,
	UK: /\b(?:miss|tension|colours?|grey|yoh|yrh|ss|double knitting|cast off)\b/gi
};

const found = (text: string, ...looks: RegExp[]) =>
	looks.reduce((n, look) => n + (text.match(look)?.length ?? 0), 0);

/** Whether the choice of terms could change a stitch. Names that only one of them uses settle it. */
export const termsMatter = (text: string): boolean =>
	DIFFERS.test(text) && !(found(text, ONLY.US) && !found(text, ONLY.UK));

/** The terms a pattern is in, or undefined when it could be either. */
export function findTerms(text: string): Terms | undefined {
	const says = { US: SAYS.US.test(text), UK: SAYS.UK.test(text) };
	if (says.US !== says.UK) return says.US ? 'US' : 'UK';
	const only = { US: found(text, ONLY.US), UK: found(text, ONLY.UK) };
	// A page that explains both names lists each of the other's stitches once or twice.
	if (only.US > only.UK * 2) return 'US';
	if (only.UK > only.US * 2) return 'UK';
	const score = (t: Terms) => 3 * found(text, ...TALL[t]) + Math.min(2, found(text, LEANS[t]));
	const [us, uk] = [score('US'), score('UK')];
	if (us >= 2 * uk + 2) return 'US';
	if (uk >= 2 * us + 2) return 'UK';
	return undefined;
}
