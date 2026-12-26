import { installRoute, type InstallRoute } from '#lib/core/install/install-route.ts';

/** Chromium's own install question. It isn't in the DOM types. */
interface InstallPromptEvent extends Event {
	prompt(): Promise<void>;
	userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

class Install {
	#prompt = $state.raw<InstallPromptEvent>();
	#done = $state(false);

	/** How to install here, or null when it's done or can't be. */
	get route(): InstallRoute {
		if (this.#done) return null;
		const { userAgent, maxTouchPoints } = navigator;
		const standalone =
			matchMedia('(display-mode: standalone)').matches ||
			(navigator as { standalone?: boolean }).standalone === true;
		return installRoute({ userAgent, maxTouchPoints, standalone }, !!this.#prompt);
	}

	/** Browsers offer the question once, early, so this starts with the app. */
	listen(): () => void {
		const held = (e: Event) => {
			e.preventDefault();
			this.#prompt = e as InstallPromptEvent;
		};
		const done = () => (this.#done = true);
		addEventListener('beforeinstallprompt', held);
		addEventListener('appinstalled', done);
		return () => {
			removeEventListener('beforeinstallprompt', held);
			removeEventListener('appinstalled', done);
		};
	}

	/** The question can be asked once; after a no, the browser offers a new one later. */
	async ask(): Promise<void> {
		const event = this.#prompt;
		if (!event) return;
		this.#prompt = undefined;
		await event.prompt();
		if ((await event.userChoice).outcome === 'accepted') this.#done = true;
	}
}
export const install = new Install();
