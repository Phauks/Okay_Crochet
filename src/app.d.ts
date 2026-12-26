declare global {
	/** Where the text reader's files are, set in vite.config.ts. */
	const __READER__: string;
	namespace App {
		interface PageState {
			/** The camera is open over the page, so going back closes it. */
			camera?: boolean;
			/** Your place in a part before you jumped to another step of it. */
			was?: { part: number; at: number };
		}
	}
}
export {};
