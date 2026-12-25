<script lang="ts">
	import type { Terms } from './lib/core/parse.ts';
	import { parsePattern } from './lib/core/parse.ts';
	import samplePhoto from './assets/test-photo.jpg?inline';
	import { TOADSTOOL } from './lib/core/samples.ts';
	import { workPart } from './lib/core/work.ts';
	import AddScreen from './lib/features/AddScreen.svelte';
	import CheckScreen from './lib/features/CheckScreen.svelte';
	import MakeScreen from './lib/features/MakeScreen.svelte';

	type Screen = 'add' | 'check' | 'make';
	const KEY = 'okay-crochet-spike';

	interface Saved { text: string; terms: Terms; sample: boolean; screen: Screen; part: number; at: number }
	function kept(): Partial<Saved> {
		try {
			return JSON.parse(localStorage.getItem(KEY) ?? '{}');
		} catch {
			return {};
		}
	}
	const was = kept();
	let text = $state(was.text ?? TOADSTOOL);
	let terms = $state<Terms>(was.terms ?? 'US');
	/** Whether the page beside the lines is the sample photo; one of your own isn't kept after a reload. */
	let sample = $state(was.sample ?? false);
	let picture = $state(was.sample ? samplePhoto : '');
	let sure = $state(100);
	let screen = $state<Screen>(was.screen ?? 'make');
	let part = $state(was.part ?? 0);
	/** Stitches made so far. */
	let at = $state(was.at ?? 112);

	const pattern = $derived(parsePattern(text, terms));
	const worked = $derived(pattern.parts.map(workPart));

	$effect(() => {
		const now: Saved = { text, terms, sample, screen, part, at };
		try {
			localStorage.setItem(KEY, JSON.stringify(now));
		} catch {
			// A private window may refuse; the mockup still works.
		}
	});

	function open(next: { text: string; terms: Terms; sample?: boolean; picture?: string; sure?: number }) {
		text = next.text;
		terms = next.terms;
		sample = next.sample ?? false;
		picture = sample ? samplePhoto : (next.picture ?? '');
		sure = next.sure ?? 100;
		part = 0;
		at = 0;
		screen = 'check';
	}
</script>

{#if screen === 'add'}
	<AddScreen {open} back={() => (screen = 'make')} />
{:else if screen === 'check' || !pattern.parts[part]}
	<CheckScreen bind:text bind:terms {picture} {sure} {pattern} {worked} back={() => (screen = 'add')} start={() => ((part = 0), (at = 0), (screen = 'make'))} />
{:else}
	{#key `${part}|${text}|${terms}`}
		<MakeScreen {pattern} {worked} bind:part bind:at back={() => (screen = 'check')} add={() => (screen = 'add')} />
	{/key}
{/if}
