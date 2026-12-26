/**
 * Finds the instructions among everything else on a web page: the story before them, adverts
 * between them and links after them. Takes the page's text as lines; knows no particular craft
 * beyond rounds, rows and starting chains being numbered.
 */
const STEP = /^\W*(?:(?:rnds?|rounds?|rows?|r)\.?\s*\d|(?:foundation )?(?:ch|chain)\s*\d+\b)/i;
/** What people do between and after the numbered lines. */
const DOING =
	/\b(?:fasten off|weave in|stuff|sew|cut (?:the )?yarn|leav(?:e|ing) (?:a |an )?(?:\w+ )?tail|attach|embroider|finish off|do not (?:turn|join)|turn)\b/i;
const FINISHING =
	/^\W*(?:assembly|finishing|to finish|making up|joining|to assemble|put(?:ting)? (?:it )?together)\b/i;
/** A part's name: short, with no end to its sentence. */
const heading = (l: string) => l.length > 2 && l.length < 40 && !/[.!?,;]$|\d/.test(l);
/** Words that sit between parts on a page and never name one. */
const CLUTTER =
	/^(?:advertisement|ad|sponsored|share|save|pin(?: it)?|print|jump to|read more|you may|related|materials|abbreviations|instructions|pattern)\b/i;
/** How far from a numbered line something still belongs to it. */
const NEAR = 3;
const MOST_FINISHING = 30;

/** The lines that belong to the pattern, or none when the page has no numbered instructions. */
export function patternLines(all: readonly string[]): string[] {
	const lines = all.map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
	const steps = lines.flatMap((l, i) => (STEP.test(l) ? [i] : []));
	if (steps.length < 2) return [];
	const keep = new Set(steps);
	steps.forEach((at, n) => {
		const next = steps[n + 1] ?? lines.length;
		for (let i = at + 1; i < next && i <= at + NEAR; i++) if (DOING.test(lines[i])) keep.add(i);
		// The nearest name above a first round is the part's, whatever adverts sit between.
		const before = steps[n - 1] ?? -1;
		if (/\D1\b/.test(lines[at].slice(0, 14)) || n === 0 || /^\W*(?:ch|chain)\b/i.test(lines[at]))
			for (let i = at - 1; i > before && i >= at - NEAR; i--)
				if (heading(lines[i]) && !DOING.test(lines[i]) && !CLUTTER.test(lines[i])) {
					keep.add(i);
					break;
				}
	});
	const end = lines.findIndex((l, i) => i > steps.at(-1)! && l.length < 40 && FINISHING.test(l));
	if (end > 0) {
		keep.add(end);
		for (let i = end + 1; i < lines.length && i <= end + MOST_FINISHING; i++) {
			if (!DOING.test(lines[i]) && !/^\W*(?:\d+[.)]|[•*·-])\s/.test(lines[i])) break;
			keep.add(i);
		}
	}
	return lines.filter((_, i) => keep.has(i));
}
