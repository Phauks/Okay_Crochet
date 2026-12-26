declare global {
	/** Where the text reader's files are, set in vite.config.ts. */
	const __READER__: string;
	namespace App {
		interface PageState {
			/** The camera is open over the page, so going back closes it. */
			camera?: boolean;
			/** The step to open a part at, just to look, when it was chosen from the whole pattern. */
			look?: { part: number; step: number };
		}
	}
}
export {};
