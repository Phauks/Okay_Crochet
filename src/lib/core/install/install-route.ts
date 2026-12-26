/**
 * How this browser saves the app to the device, taken from Grimbinder's install-route.ts, which
 * gives the sources. `prompt` shows the browser's own question. The rest need steps, and `null`
 * is already installed, or a desktop browser that can't.
 */
export type InstallRoute = 'prompt' | 'ios' | 'android' | 'in-app' | null;

export interface BrowserInfo {
	userAgent: string;
	/** An iPad asking for the desktop site says "Macintosh" but has touch points. */
	maxTouchPoints: number;
	standalone: boolean;
}

export function installRoute(browser: BrowserInfo, hasPrompt: boolean): InstallRoute {
	const { userAgent: ua, maxTouchPoints, standalone } = browser;
	if (standalone) return null;
	if (hasPrompt) return 'prompt';
	if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && maxTouchPoints > 1))
		return /CriOS|FxiOS|EdgiOS|Version\/[\d.]+.*Safari\//.test(ua) ? 'ios' : 'in-app';
	if (/Android/.test(ua)) return /; wv\)/.test(ua) ? 'in-app' : 'android';
	return null;
}
