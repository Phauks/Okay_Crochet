import { svelte } from '@sveltejs/vite-plugin-svelte';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { defineConfig } from 'vitest/config';

// One HTML file, so the mockup can be opened or published anywhere.
export default defineConfig({
	plugins: [svelte(), viteSingleFile()],
	test: { include: ['src/**/*.test.ts'] }
});
