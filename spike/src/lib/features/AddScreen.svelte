<script lang="ts">
	import type { Terms } from '../core/parse.ts';
	import { COASTER_UK, MISREAD, PEBBLE, TOADSTOOL } from '../core/samples.ts';

	let { open, back }: { open: (p: { text: string; terms: Terms; sample?: boolean; picture?: string; sure?: number }) => void; back: () => void } = $props();
	let pasted = $state('');
	let terms = $state<Terms>('US');

	let share = $state(-1);
	let failed = $state('');

	async function pick(e: Event & { currentTarget: HTMLInputElement }) {
		const file = e.currentTarget.files?.[0];
		e.currentTarget.value = '';
		if (!file) return;
		failed = '';
		share = 0;
		try {
			const { readFile } = await import('./read-file.ts');
			const got = await readFile(file, (s) => (share = s));
			if (got.text.trim()) open({ ...got, terms });
			else failed = "I couldn't find any text in that. Try a closer, sharper photo.";
		} catch (error) {
			console.error(error);
			failed = "I couldn't open that file. Try a JPG, PNG or PDF, or paste the text instead.";
		}
		share = -1;
	}

	const samples = [
		{ name: 'Toadstool', what: 'Two parts, worked in the round', text: TOADSTOOL, terms: 'US' as Terms },
		{ name: 'Pebble, from a photo', what: 'Read from a tilted, shadowed page', text: PEBBLE, terms: 'US' as Terms, sample: true },
		{ name: 'Pebble, one number misread', what: 'See the count check catch it', text: MISREAD, terms: 'US' as Terms, sample: true },
		{ name: 'Coaster, in UK terms', what: 'A UK "tr" is a US "dc"', text: COASTER_UK, terms: 'UK' as Terms }
	];
</script>

<main>
	<button onclick={back}>Back to my work</button>
	<h1>What are you making?</h1>
	<div class="ways">
		<section>
			<h2>Add your pattern</h2>
			<div class="row">
				<button aria-pressed={terms === 'US'} onclick={() => (terms = 'US')}>US terms</button>
				<button aria-pressed={terms === 'UK'} onclick={() => (terms = 'UK')}>UK terms</button>
			</div>
			<label class="file" aria-disabled={share >= 0}>
				{share >= 0 ? `Reading it, ${Math.round(share * 100)}%` : 'Choose a photo or PDF'}
				<input id="file" type="file" accept="image/*,application/pdf" disabled={share >= 0} onchange={pick} />
			</label>
			<p role="status">{failed || "It's read on this device and never uploaded."}</p>
			<h3>Or paste the text</h3>
			<textarea id="paste" bind:value={pasted} rows="6" aria-label="Pattern text" placeholder={'Rnd 1: 6 sc in MR (6)\nRnd 2: inc x 6 (12)'}></textarea>
			<div class="row">
				<button class="main" disabled={!pasted.trim()} onclick={() => open({ text: pasted, terms })}>Read it</button>
			</div>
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
	h3 { font-size: 1.1rem; margin: 1.25rem 0 0.5rem; }
	.file { display: grid; place-items: center; min-height: 3.75rem; border-radius: 0.75rem; background: var(--now); color: var(--on-now); font-weight: 600; font-size: 1.15rem; cursor: pointer; position: relative; font-variant-numeric: tabular-nums; }
	.file input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
	.file:focus-within { outline: 3px solid var(--ink); outline-offset: 2px; }
	textarea { width: 100%; border: 2px solid var(--raised); border-radius: 0.75rem; background: var(--ground); padding: 0.75rem; resize: vertical; }
	.row { display: flex; flex-wrap: wrap; gap: 0.5rem; margin: 0.75rem 0; }
	p { color: var(--soft); font-size: 0.95rem; }
	ul { list-style: none; display: grid; gap: 0.5rem; }
	li button { width: 100%; text-align: start; display: grid; padding: 0.75rem 1rem; }
	li span { font-weight: 400; color: var(--soft); }
</style>
