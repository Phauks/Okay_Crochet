import { expect, it } from 'vitest';
import { installRoute } from './install-route.ts';

const at = (userAgent: string, rest = {}) => ({
	userAgent,
	maxTouchPoints: 5,
	standalone: false,
	...rest
});
const PIXEL =
	'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36';
const IPHONE =
	'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

it('knows how each browser installs the app', () => {
	expect(installRoute(at(PIXEL), true)).toBe('prompt');
	expect(installRoute(at(PIXEL), false)).toBe('android');
	expect(installRoute(at(PIXEL.replace('; K)', '; K; wv)')), false)).toBe('in-app');
	expect(installRoute(at(IPHONE), false)).toBe('ios');
	expect(installRoute(at(IPHONE.replace(/Version\S+ /, '')), false)).toBe('in-app');
	expect(installRoute(at(PIXEL, { standalone: true }), true)).toBeNull();
	expect(installRoute(at('Macintosh Firefox', { maxTouchPoints: 0 }), false)).toBeNull();
});
