/** Slips a text reader makes that can only mean one thing in a crochet pattern. */
export function mend(line: string): string {
	return line
		.replace(/[“”]|''/g, '"')
		.replace(/[‘’]/g, "'")
		.replace(/\bR(?:[a-z]d|nc)(s?)(?= ?\d)/g, 'Rnd$1')
		.replace(/\b(?:tum|tun|umn|wrn|tur|hum|turm)\b/gi, 'turn')
		.replace(/(^|[\s([*\d])(?:s¢|[sS85930o][c¢]|SC|sC)(?=[\s,);\]]|$)/g, '$1sc')
		.replace(/, (?:wn|um|urn|mn|tm)\b/g, ', turn')
		.replace(/\{(?=\s*(?:sc|\d+ sc)\b)/g, '[')
		.replace(/(\(\d+ )(?:do|de|d¢)\)/g, '$1dc)')
		.replace(/\b([Ss])cin\b/g, '$1c in')
		.replace(/\bstin\b/g, 'st in')
		.replace(/\b(sc|dc|hdc) next (?=\d+ st|st\b)/g, '$1 in next ')
		.replace(/\bsl (?=\d(?:nd|rd|th) ch)/g, 'sl st in ')
		.replace(/\bs[/|\\I1] ?st\b/g, 'sl st')
		.replace(/\baring\b/g, 'a ring')
		.replace(/\b(?:limes|timas|tirnes|tmes|umes)\b/g, 'times')
		.replace(/\bs[il]s\b/g, 'sts')
		.replace(/\bsc2to[qn]\b/g, 'sc2tog')
		.replace(/\b([Cc]h)(\d)/g, '$1 $2')
		.replace(/\b(\d)(sc|dc|hdc)(?=\b|in\b)/g, '$1 $2')
		.replace(/^((?:Rnds?|Rows?) [\d-]+:) 1, (?=\[|\d|sc|dc|inc|dec)/, '$1 Ch 1, ')
		.replace(/\s+(?:STEP|Step)(?: \d+)?$/, '')
		.replace(/^[^\w([*]+(?=(?:rnd|row|round)s?\b)/i, '')
		.replace(
			/\b(rnds?|rows?|rounds?)\s*([\dlIO]+)(\s*-\s*[\dlIO]+)?\s*[:;.](?=\s*\S)/i,
			(_, w: string, a: string, b = '') => `${w} ${digits(a)}${digits(b)}:`
		)
		.replace(/^[([{]?\s*(\d+)(\s*(?:sts?|sc|hdc|dc|tr))?\s*[)\]}]\.?$/i, '($1$2)')
		.replace(/\{(\s*\d+[^(){}]*)[)}]/g, '($1)')
		.replace(/\[([^[\]()]*)\)/g, '[$1]')
		.replace(/\(([^[\]()]*)\]/g, '($1)')
		.replace(/\(\s+/g, '(')
		.replace(/\s+/g, ' ')
		.trim();
}
const digits = (s: string) => s.replace(/[lI]/g, '1').replace(/O/g, '0');
