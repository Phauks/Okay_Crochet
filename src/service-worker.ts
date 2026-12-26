/// <reference no-default-lib="true"/>
/// <reference lib="esnext" />
/// <reference lib="webworker" />

// Keeps the whole app on the device, so it opens with no connection. A new build is stored
// beside the old one and takes over only when asked (UpdateNote), or when the app next starts.
import { version } from '$app/env';
import { assets, immutable } from '$app/manifest';
import { self as sw } from '$app/service-worker';

/** Where the text reader's files are, set in vite.config.ts. */
declare const __READER__: string;

const CACHE = `build-${version}`;
/** The photo and PDF reader, 8 MB, stored the first time it's used. Its address holds its version. */
const READER_CACHE = 'reader';
const FILES = [...immutable, ...assets]
	.map((file) => new URL(file.path, sw.location.href).pathname)
	.filter(
		(path) => !path.startsWith('/reader/') && path !== '/_headers' && !path.endsWith('.woff')
	);

sw.addEventListener('install', (event) => {
	event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(['/', ...FILES])));
});

sw.addEventListener('activate', (event) => {
	event.waitUntil(
		(async () => {
			for (const name of await caches.keys())
				if (name !== CACHE && name !== READER_CACHE) await caches.delete(name);
			const reader = await caches.open(READER_CACHE);
			for (const request of await reader.keys())
				if (!new URL(request.url).pathname.startsWith(`${__READER__}/`))
					await reader.delete(request);
			await sw.clients.claim();
		})()
	);
});

sw.addEventListener('message', (event) => {
	if (event.data === 'SKIP_WAITING') void sw.skipWaiting();
});

async function answer(request: Request, path: string): Promise<Response> {
	const cache = await caches.open(CACHE);
	if (request.mode === 'navigate') return (await cache.match('/')) ?? fetch(request);
	if (path.startsWith(`${__READER__}/`)) {
		const reader = await caches.open(READER_CACHE);
		const kept = await reader.match(path);
		if (kept) return kept;
		const got = await fetch(request);
		if (got.ok) await reader.put(path, got.clone());
		return got;
	}
	return (await cache.match(path)) ?? fetch(request);
}

sw.addEventListener('fetch', (event) => {
	const { pathname, origin } = new URL(event.request.url);
	if (event.request.method !== 'GET' || origin !== sw.location.origin) return;
	event.respondWith(answer(event.request, pathname));
});
