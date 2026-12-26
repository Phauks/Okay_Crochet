/** Between two words of a line, which may run over the foot of a page. */
const GAP = '(?:\\s*\\n[ \\t]*(?:©|\\([cC]\\) )[^\\n]*\\n\\s*|\\s+)';

/**
 * Changes one line of a text. `lines` are all its lines in order as they were read, where one
 * that wrapped on the page is joined with spaces. Going through them in order finds the right one
 * of several the same, such as a "Rnd 1" that every part starts with.
 */
export function replaceLine(
	text: string,
	lines: readonly string[],
	index: number,
	now: string
): string {
	let from = 0;
	for (const [i, line] of lines.entries()) {
		const words = line.split(/\s+/).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
		const whole = new RegExp(`(?<=^[\\s•*·°-]*)${words.join(GAP)}(?=[ \\t\\r]*$)`, 'gm');
		whole.lastIndex = from;
		let found = whole.exec(text);
		if (!found && i === index) {
			whole.lastIndex = 0;
			found = whole.exec(text);
		}
		if (i === index)
			return found
				? text.slice(0, found.index) + now + text.slice(found.index + found[0].length)
				: text;
		if (found) from = found.index + found[0].length;
	}
	return text;
}
