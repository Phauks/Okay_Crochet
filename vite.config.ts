import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import fs from 'node:fs';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/**
 * The text reader's own files, served beside the app and only downloaded when a photo or PDF is
 * read (the same way Grimbinder does it). Nothing is fetched from anyone else's server.
 */
const READER_FILES: Record<string, string> = {
	'worker.min.js': 'node_modules/tesseract.js/dist/worker.min.js',
	'tesseract-core-lstm.wasm.js': 'node_modules/tesseract.js-core/tesseract-core-lstm.wasm.js',
	'tesseract-core-simd-lstm.wasm.js':
		'node_modules/tesseract.js-core/tesseract-core-simd-lstm.wasm.js',
	'tesseract-core-relaxedsimd-lstm.wasm.js':
		'node_modules/tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js',
	'eng.traineddata.gz': 'node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz',
	'pdf.min.js': 'node_modules/pdfjs-dist/build/pdf.min.mjs',
	'pdf.worker.min.js': 'node_modules/pdfjs-dist/build/pdf.worker.min.mjs'
};
const versionOf = (name: string): string =>
	JSON.parse(fs.readFileSync(`node_modules/${name}/package.json`, 'utf8')).version;
/** Carries both versions, so a device keeps these files until one of them changes. */
const READER = `reader/${versionOf('tesseract.js')}-${versionOf('pdfjs-dist')}`;

function readerFiles(): Plugin {
	let ssr = false;
	return {
		name: 'okay-crochet-reader-files',
		configResolved(config) {
			ssr = !!config.build.ssr;
		},
		configureServer(server) {
			server.middlewares.use(`/${READER}/`, (req, res, next) => {
				const file = READER_FILES[(req.url ?? '').replace(/^\//, '').split('?')[0]];
				if (!file) return next();
				res.setHeader(
					'Content-Type',
					file.endsWith('js') ? 'text/javascript' : 'application/octet-stream'
				);
				fs.createReadStream(file).pipe(res);
			});
		},
		generateBundle() {
			if (ssr) return;
			for (const [name, file] of Object.entries(READER_FILES))
				this.emitFile({
					type: 'asset',
					fileName: `${READER}/${name}`,
					source: fs.readFileSync(file)
				});
		}
	};
}

export default defineConfig({
	define: { __READER__: JSON.stringify(`/${READER}`) },
	plugins: [
		sveltekit({
			compilerOptions: {
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter({ fallback: 'index.html' }),
			csp: {
				mode: 'hash',
				directives: {
					'default-src': ['self'],
					// The text reader is WebAssembly; this allows no `eval` of script text.
					'script-src': ['self', 'wasm-unsafe-eval'],
					'style-src': ['self', 'unsafe-inline'],
					// Real photos, when asked for, come straight from Wikimedia Commons (library/photos.ts).
					'img-src': ['self', 'data:', 'blob:', 'https://upload.wikimedia.org'],
					'font-src': ['self', 'data:'],
					'connect-src': ['self', 'data:', 'blob:', 'https://commons.wikimedia.org'],
					'worker-src': ['self', 'blob:'],
					'object-src': ['none'],
					'base-uri': ['self'],
					'form-action': ['self']
				}
			}
		}),
		readerFiles()
	],
	test: { include: ['src/**/*.test.ts', 'worker/**/*.test.ts'] }
});
