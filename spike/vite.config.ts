import fs from 'node:fs';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import type { Plugin } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { defineConfig } from 'vitest/config';

/**
 * The text reader's own files, served beside the page and only downloaded when a photo or PDF is
 * read (the same way Grimbinder does it). Nothing is fetched from anyone else's server.
 */
const READER_FILES: Record<string, string> = {
	'worker.min.js': 'node_modules/tesseract.js/dist/worker.min.js',
	'tesseract-core-lstm.wasm.js': 'node_modules/tesseract.js-core/tesseract-core-lstm.wasm.js',
	'tesseract-core-simd-lstm.wasm.js': 'node_modules/tesseract.js-core/tesseract-core-simd-lstm.wasm.js',
	'tesseract-core-relaxedsimd-lstm.wasm.js': 'node_modules/tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js',
	'pdf.min.js': 'node_modules/pdfjs-dist/build/pdf.min.mjs',
	'pdf.worker.min.js': 'node_modules/pdfjs-dist/build/pdf.worker.min.mjs'
};

/** The English letter shapes, as text inside JSON, because some hosts won't serve a .gz file to a page. */
const LETTERS = 'eng.json';
const letters = () => JSON.stringify({ gz: fs.readFileSync('node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz', 'base64') });

/**
 * tesseract.js 7 names a language handed over as data by its bytes instead of its code, so it never
 * finds it again. This puts the code back, and stops the build if a new version changes the line.
 */
const BUG = '"string"==typeof t?t:t.data})).join("+")';
function readerFile(name: string): Buffer | string {
	const file = fs.readFileSync(READER_FILES[name]);
	if (name !== 'worker.min.js') return file;
	const code = file.toString();
	if (!code.includes(BUG)) throw new Error('tesseract.js has changed: check whether its language bug still needs mending.');
	return code.replace(BUG, () => BUG.replace('t.data', 't.code'));
}

function readerFiles(): Plugin {
	return {
		name: 'okay-crochet-reader-files',
		configureServer(server) {
			server.middlewares.use('/reader/', (req, res, next) => {
				const name = (req.url ?? '').replace(/^\//, '').split('?')[0];
				if (name === LETTERS) return void res.setHeader('Content-Type', 'application/json').end(letters());
				if (!READER_FILES[name]) return next();
				res.setHeader('Content-Type', 'text/javascript');
				res.end(readerFile(name));
			});
		},
		generateBundle() {
			for (const name of Object.keys(READER_FILES)) this.emitFile({ type: 'asset', fileName: `reader/${name}`, source: readerFile(name) });
			this.emitFile({ type: 'asset', fileName: `reader/${LETTERS}`, source: letters() });
		}
	};
}

export default defineConfig({
	base: './',
	plugins: [svelte(), viteSingleFile(), readerFiles()],
	test: { include: ['src/**/*.test.ts'] }
});
