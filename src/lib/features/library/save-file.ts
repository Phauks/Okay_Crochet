/** Hands the person a file to keep. */
export function saveFile(name: string, text: string, type: string): void {
	const url = URL.createObjectURL(new Blob([text], { type }));
	const a = document.createElement('a');
	a.href = url;
	a.download = name;
	a.click();
	setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** A name any device takes as a file name. */
export const fileName = (name: string): string =>
	name
		.replace(/[^\p{L}\p{N} _-]+/gu, '')
		.trim()
		.slice(0, 60) || 'Pattern';
