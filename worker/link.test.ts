import { afterEach, expect, it, vi } from 'vitest';
import { fetchLink, publicAddress } from './link.ts';

const ask = (url: string, headers = {}) =>
	fetchLink(new Request(`https://app.test/link?url=${encodeURIComponent(url)}`, { headers }));
const answers = (...all: Response[]) => {
	const fake = vi.fn(async (_: string) => all.shift()!);
	vi.stubGlobal('fetch', fake);
	return fake;
};
const html = (text: string) => new Response(text, { headers: { 'Content-Type': 'text/html' } });
afterEach(() => vi.unstubAllGlobals());

it.each([
	'http://localhost/a',
	'http://127.0.0.1/',
	'http://2130706433/',
	'http://[::1]/',
	'http://router.lan/',
	'https://yarn.test:8080/',
	'https://a:b@yarn.test/',
	'file:///etc/passwd',
	'nonsense'
])('turns away %s', (url) => expect(publicAddress(url)).toBeUndefined());

it('passes a page along, never as a page of this site', async () => {
	answers(html('<p>Rnd 1</p>'));
	const got = await ask('https://yarn.example/bear');
	expect(await got.text()).toBe('<p>Rnd 1</p>');
	expect(got.headers.get('Content-Type')).toBe('application/octet-stream');
	expect(got.headers.get('X-Kind')).toBe('text/html');
});
it('follows a redirect, but not to somewhere private', async () => {
	const to = (Location: string) => new Response(null, { status: 302, headers: { Location } });
	const fake = answers(to('/new'), html('ok'));
	expect((await ask('https://yarn.example/old')).status).toBe(200);
	expect(fake.mock.calls[1][0]).toBe('https://yarn.example/new');
	answers(to('http://169.254.169.254/'));
	expect(await (await ask('https://yarn.example/old')).json()).toEqual({ why: 'address' });
});
it('says why it could not', async () => {
	expect((await ask('https://yarn.example/', { 'Sec-Fetch-Site': 'cross-site' })).status).toBe(403);
	const why = async (r: Response) => (answers(r), (await ask('https://yarn.example/')).json());
	expect(await why(new Response('', { status: 403 }))).toEqual({ why: 'refused' });
	expect(await why(new Response('', { status: 404 }))).toEqual({ why: 'missing' });
	expect(await why(new Response('x', { headers: { 'Content-Type': 'video/mp4' } }))).toEqual({
		why: 'kind'
	});
});
