<script lang="ts">
	import { goto, pushState } from '$app/navigation';
	import { page } from '$app/state';
	import { COASTER_UK, PEBBLE, TOADSTOOL } from '#lib/core/crochet/samples.ts';
	import type { SavedPattern } from '#lib/core/library/saved.ts';
	import { library } from '../library/library.svelte.ts';
	import Camera from './Camera.svelte';

	let pasted = $state('');
	let terms = $state<'US' | 'UK'>('US');
	/** How much of the file is read, or -1 when none is being read. */
	let share = $state(-1);
	let failed = $state('');

	async function open(
		from: Pick<SavedPattern, 'text' | 'terms'> & Partial<SavedPattern>,
		picture?: Blob
	) {
		await library.load();
		const saved = await library.add(from, picture);
		await goto(`/pattern/${saved.id}`);
	}

	async function pick(e: Event & { currentTarget: HTMLInputElement }) {
		// Camera names count up, so this puts the front of a sheet before its back.
		const files = [...(e.currentTarget.files ?? [])].sort((a, b) =>
			a.name.localeCompare(b.name, undefined, { numeric: true })
		);
		e.currentTarget.value = '';
		await read(files);
	}

	async function read(files: File[]) {
		if (!files.length) return;
		failed = '';
		share = 0;
		try {
			const { readFiles } = await import('./read-file.ts');
			const { text, picture, sure } = await readFiles(files, (s) => (share = s));
			if (text.trim()) await open({ text, sure, terms }, picture);
			else failed = "I couldn't find any text in that. Try a closer, sharper photo.";
		} catch (error) {
			console.error(error);
			failed = navigator.onLine
				? "I couldn't open that file. Try a JPG, PNG or PDF, or paste the text instead."
				: "I couldn't read that offline. The first photo or PDF needs a connection, to fetch the reader.";
		}
		share = -1;
	}

	const samples = [
		{ name: 'Toadstool', what: 'Two parts, worked in the round', text: TOADSTOOL, terms: 'US' },
		{
			name: 'Little Pebble Buddy',
			what: 'A round body and a flat blanket',
			text: PEBBLE,
			terms: 'US'
		},
		{ name: 'Coaster', what: 'In UK terms, where "tr" is a US "dc"', text: COASTER_UK, terms: 'UK' }
	] as const;
</script>

<svelte:head><title>Add a pattern · Okay Crochet</title></svelte:head>

<main>
	<h1>What are you making?</h1>
	<div class="ways">
		<section>
			<h2>Add your pattern</h2>
			<div class="row">
				<button aria-pressed={terms === 'US'} onclick={() => (terms = 'US')}>US terms</button>
				<button aria-pressed={terms === 'UK'} onclick={() => (terms = 'UK')}>UK terms</button>
			</div>
			<button
				class="main camera"
				disabled={share >= 0}
				onclick={() => pushState('', { camera: true })}
			>
				Take photos
			</button>
			<label class="file" aria-disabled={share >= 0}>
				{share >= 0 ? `Reading it, ${Math.round(share * 100)}%` : 'Choose photos or a PDF'}
				<input
					id="file"
					type="file"
					multiple
					accept="image/*,application/pdf"
					disabled={share >= 0}
					onchange={pick}
				/>
			</label>
			<p role="status">
				{failed ||
					"It's read on this device and never uploaded. The camera tells you when the page is clear enough."}
			</p>
			<h3>Or paste the text</h3>
			<textarea
				id="paste"
				bind:value={pasted}
				rows="6"
				aria-label="Pattern text"
				placeholder="Rnd 1: 6 sc in MR (6)&#10;Rnd 2: inc x 6 (12)"></textarea>
			<div class="row">
				<button
					class="main"
					disabled={!pasted.trim()}
					onclick={() => open({ text: pasted, terms })}
				>
					Read it
				</button>
			</div>
		</section>
		<section>
			<h2>Or try one of these</h2>
			<ul>
				{#each samples as s (s.name)}
					<li>
						<button onclick={() => open({ name: s.name, text: s.text, terms: s.terms })}>
							<b>{s.name}</b><span>{s.what}</span>
						</button>
					</li>
				{/each}
			</ul>
		</section>
	</div>
</main>

{#if page.state.camera}
	<Camera
		close={() => history.back()}
		read={(photos) => {
			history.back();
			void read(photos);
		}}
	/>
{/if}

<style>
	main {
		min-height: var(--tall);
		padding: 1rem max(1rem, 5vw) 3rem;
		background: var(--stage);
	}
	h1 {
		font-size: clamp(2.2rem, 7vw, 3.4rem);
		margin: 0.5rem 0 1.5rem;
	}
	h2 {
		font-size: 1.35rem;
		margin-bottom: 0.75rem;
	}
	.ways {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 21rem), 1fr));
		gap: 1rem;
		max-width: 72rem;
	}
	section {
		background: var(--ground);
		border-radius: 1.25rem;
		padding: 1.25rem;
	}
	h3 {
		font-size: 1.1rem;
		margin: 1.25rem 0 0.5rem;
	}
	.camera {
		width: 100%;
		min-height: 3.75rem;
		margin-bottom: 0.5rem;
		font-size: 1.15rem;
	}
	.file {
		display: grid;
		place-items: center;
		min-height: 3.75rem;
		border-radius: 0.75rem;
		background: var(--raised);
		font-weight: 600;
		font-size: 1.15rem;
		cursor: pointer;
		position: relative;
		font-variant-numeric: tabular-nums;
	}
	.file input {
		position: absolute;
		inset: 0;
		opacity: 0;
		cursor: pointer;
	}
	.file:focus-within {
		outline: 3px solid var(--ink);
		outline-offset: 2px;
	}
	textarea {
		width: 100%;
		border: 2px solid var(--raised);
		border-radius: 0.75rem;
		background: var(--ground);
		padding: 0.75rem;
		resize: vertical;
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin: 0.75rem 0;
	}
	p {
		color: var(--soft);
		font-size: 0.95rem;
	}
	ul {
		list-style: none;
		display: grid;
		gap: 0.5rem;
	}
	li button {
		width: 100%;
		text-align: start;
		display: grid;
		padding: 0.75rem 1rem;
	}
	li span {
		font-weight: 400;
		color: var(--soft);
	}
</style>
