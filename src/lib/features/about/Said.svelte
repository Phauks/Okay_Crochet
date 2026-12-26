<script lang="ts">
	// A line of the pattern as it's read before starting: laid out in plain English, or abbreviated.
	import type { Terms } from '#lib/core/crochet/parse.ts';
	import type { Line, MadeRow } from '#lib/core/crochet/pattern.ts';
	import { setOut } from '#lib/core/crochet/set-out.ts';
	import SetOutShort from '../instructions/SetOutShort.svelte';
	import { sayIn, wording } from '../wording/wording.svelte.ts';

	let { line, rows, terms }: { line: Line; rows: readonly MadeRow[]; terms: Terms } = $props();
	const blocks = $derived(setOut(line, terms));
	/** Several rounds in one line name themselves. */
	const name = $derived(
		blocks.some((b) => 'is' in b && b.is === 'which') ||
			(line.kind !== 'round' && line.kind !== 'row') ||
			line.again ||
			!line.from
			? ''
			: `${line.word ?? (line.kind === 'round' ? 'Round' : 'Row')} ${line.from}`
	);
</script>

{#if wording.is === 'short'}
	{sayIn('short', line, rows, terms)}
{:else if line.section}
	<b>{line.source}</b>
{:else}
	{#if name}<b>{name}</b>{/if}
	<SetOutShort {blocks} />
{/if}

<style>
	b {
		display: block;
	}
</style>
