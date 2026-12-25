<script lang="ts">
	import type { Terms } from '../core/parse.ts';
	import { COASTER_UK, MISREAD, PEBBLE, TOADSTOOL } from '../core/samples.ts';

	let { open, back }: { open: (p: { text: string; terms: Terms; photo?: boolean }) => void; back: () => void } = $props();
	let pasted = $state('');
	let terms = $state<Terms>('US');

	const samples = [
		{ name: 'Toadstool', what: 'Two parts, worked in the round', text: TOADSTOOL, terms: 'US' as Terms },
		{ name: 'Pebble, from a photo', what: 'Read from a tilted, shadowed page', text: PEBBLE, terms: 'US' as Terms, photo: true },
		{ name: 'Pebble, one number misread', what: 'See the count check catch it', text: MISREAD, terms: 'US' as Terms, photo: true },
		{ name: 'Coaster, in UK terms', what: 'A UK "tr" is a US "dc"', text: COASTER_UK, terms: 'UK' as Terms }
	];
</script>

<main>
	<button onclick={back}>Back to my work</button>
	<h1>What are you making?</h1>
	<div class="ways">
		<section>
			<h2>Paste a pattern</h2>
			<textarea id="paste" bind:value={pasted} rows="9" aria-label="Pattern text" placeholder={'Rnd 1: 6 sc in MR (6)\nRnd 2: inc x 6 (12)'}></textarea>
			<div class="row">
				<button aria-pressed={terms === 'US'} onclick={() => (terms = 'US')}>US terms</button>
				<button aria-pressed={terms === 'UK'} onclick={() => (terms = 'UK')}>UK terms</button>
				<button class="main" disabled={!pasted.trim()} onclick={() => open({ text: pasted, terms })}>Read it</button>
			</div>
			<p>Photo, PDF and link buttons go here in the real app. This mockup has a photo already read for you.</p>
		</section>
		<section>
			<h2>Or try one of these</h2>
			<ul>
				{#each samples as s (s.name)}
					<li><button onclick={() => open(s)}><b>{s.name}</b><span>{s.what}</span></button></li>
				{/each}
			</ul>
		</section>
	</div>
</main>

<style>
	main { min-height: 100%; padding: 1rem max(1rem, 5vw) 3rem; background: var(--stage); }
	main > button { background: var(--ground); }
	h1 { font-size: clamp(2.2rem, 7vw, 3.4rem); margin: 1.5rem 0; }
	h2 { font-size: 1.35rem; margin-bottom: 0.75rem; }
	.ways { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 21rem), 1fr)); gap: 1rem; max-width: 72rem; }
	section { background: var(--ground); border-radius: 1.25rem; padding: 1.25rem; }
	textarea { width: 100%; border: 2px solid var(--raised); border-radius: 0.75rem; background: var(--ground); padding: 0.75rem; resize: vertical; }
	.row { display: flex; flex-wrap: wrap; gap: 0.5rem; margin: 0.75rem 0; }
	p { color: var(--soft); font-size: 0.95rem; }
	ul { list-style: none; display: grid; gap: 0.5rem; }
	li button { width: 100%; text-align: start; display: grid; padding: 0.75rem 1rem; }
	li span { font-weight: 400; color: var(--soft); }
</style>
