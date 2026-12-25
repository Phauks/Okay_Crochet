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
	'eng.traineddata.gz': 'node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz',
	'pdf.min.js': 'node_modules/pdfjs-dist/build/pdf.min.mjs',
	'pdf.worker.min.js': 'node_modules/pdfjs-dist/build/pdf.worker.min.mjs'
};

function readerFiles(): Plugin {
	return {
		name: 'okay-crochet-reader-files',
		configureServer(server) {
			server.middlewares.use('/reader/', (req, res, next) => {
				const file = READER_FILES[(req.url ?? '').replace(/^\//, '').split('?')[0]];
				if (!file) return next();
				res.setHeader('Content-Type', file.endsWith('js') ? 'text/javascript' : 'application/octet-stream');
				fs.createReadStream(file).pipe(res);
			});
		},
		generateBundle() {
			for (const [name, file] of Object.entries(READER_FILES)) this.emitFile({ type: 'asset', fileName: `reader/${name}`, source: fs.readFileSync(file) });
		}
	};
}

export default defineConfig({
	base: './',
	plugins: [svelte(), viteSingleFile(), readerFiles()],
	test: { include: ['src/**/*.test.ts'] }
});
