<script lang="ts">
	import { goto } from '$app/navigation';
	import { sayLine, sayPart, sayPattern } from '#lib/core/crochet/english.ts';
	import type { SavedPattern } from '#lib/core/library/saved.ts';
	import { SURE_ENOUGH } from '../add/sure-enough.ts';
	import { library } from '../library/library.svelte.ts';
	import { progress, readPattern } from '../library/read-pattern.ts';
	import { fileName, saveFile } from '../library/save-file.ts';

	let { saved }: { saved: SavedPattern } = $props();

	const read = $derived(readPattern(saved));
	const { pattern, worked } = $derived(read);
	const made = $derived(progress(saved, read).made);
	const terms = $derived(saved.terms);

	let picture = $state('');
	$effect(() => {
		let url = '';
		let gone = false;
		void library.picture(saved.id).then((blob) => {
			if (blob && !gone) picture = url = URL.createObjectURL(blob);
		});
		return () => {
			gone = true;
			if (url) URL.revokeObjectURL(url);
		};
	});

	const wrong = $derived(
		new Set(
			worked.flatMap((w, p) =>
				(pattern.parts[p].copy?.at ?? 1) > 1 ? [] : w.problems.map((x) => `${p}.${x.line}`)
			)
		).size
	);

	const parts = $derived(
		pattern.parts.flatMap((part, p) =>
			// Several the same are checked once.
			part.copy && part.copy.at > 1
				? []
				: [
						{
							name: sayPart({ name: part.name }) + (part.copy ? `, make ${part.copy.of}` : ''),
							lines: part.lines.map((line, i) => ({
								line,
								rows: worked[p].rows.filter((r) => r.line === i),
								problem: worked[p].problems.find((x) => x.line === i)
							}))
						}
					]
		)
	);
	const show = () =>
		document.querySelector('li.bad')?.scrollIntoView({ block: 'center', behavior: 'smooth' });

	/** Puts a corrected line back into the pattern's text. */
	function correct(source: string, typed: string) {
		const now = typed.replace(/\s+/g, ' ');
		if (source === now || !now.trim()) return;
		// A line that wrapped was joined with spaces, so its words are found with any space between.
		const words = source.split(/\s+/).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
		library.change(saved.id, {
			text: saved.text.replace(new RegExp(words.join('\\s+')), () => now)
		});
	}
	/** Lines wrap to fit but stay one line, so Enter finishes the change. */
	function oneLine(e: KeyboardEvent & { currentTarget: HTMLTextAreaElement }) {
		if (e.key !== 'Enter') return;
		e.preventDefault();
		e.currentTarget.blur();
	}
	const canStart = $derived(worked.some((w) => w.rows.length > 0));
	function start() {
		const part = worked[saved.part]?.rows.length
			? saved.part
			: worked.findIndex((w) => w.rows.length);
		library.change(saved.id, { part, opened: Date.now() });
		void goto(`/pattern/${saved.id}/make`);
	}
	const english = () =>
		saveFile(`${fileName(saved.name)}.txt`, sayPattern(saved.name, pattern, worked), 'text/plain');

	let asking = $state<HTMLDialogElement>();
	async function remove() {
		asking?.close();
		await goto('/');
		await library.remove(saved.id);
	}
</script>

<svelte:head><title>{saved.name} · Okay Crochet</title></svelte:head>

<main class={{ photo: picture }}>
	{#if picture}
		<aside><img src={picture} alt="The photographed pattern page this was read from" /></aside>
	{/if}
	<div class="lines">
		<header>
			<a class="button" href="/">My patterns</a>
			<div class="terms">
				<button
					aria-pressed={terms === 'US'}
					onclick={() => library.change(saved.id, { terms: 'US' })}
				>
					US
				</button>
				<button
					aria-pressed={terms === 'UK'}
					onclick={() => library.change(saved.id, { terms: 'UK' })}
				>
					UK
				</button>
			</div>
		</header>
		<input
			class="name"
			value={saved.name}
			aria-label="Pattern name"
			onchange={(e) =>
				library.change(saved.id, { name: e.currentTarget.value.trim() || saved.name })}
		/>
		<h1>
			{wrong
				? wrong === 1
					? '1 line needs a look'
					: `${wrong} lines need a look`
				: 'Every stitch count adds up'}
		</h1>
		{#if saved.sure < SURE_ENOUGH}<p class="blurry">
				This photo looks too blurry to read well. Try again closer up, in better light, or one
				column at a time.
			</p>{/if}
		<p class="lead">
			{wrong
				? "Compare it with the original, then change the designer's words below."
				: 'You can still change any line before you start.'}
		</p>
		{#each parts as part, p (p)}
			<h2>{part.name}</h2>
			<ol>
				{#each part.lines as { line, rows, problem }, i (i + line.source)}
					<li class={{ bad: problem }}>
						<textarea
							id="line-{p}-{i}"
							rows="1"
							value={line.source}
							aria-label="Pattern line"
							onkeydown={oneLine}
							onchange={(e) => correct(line.source, e.currentTarget.value)}></textarea>
						{#if problem}<p class="problem">{problem.text}</p>{:else if line.kind !== 'note'}<p>
								{sayLine(line, rows)}
							</p>{/if}
					</li>
				{/each}
			</ol>
		{:else}
			<p class="lead">
				I couldn't find any rounds or rows in that. Go back and paste the lines that start with
				"Rnd" or "Row".
			</p>
		{/each}
		{#if pattern.finishing.length}
			<h2>Putting it together</h2>
			<ol class="finishing">
				{#each pattern.finishing as step, i (i + step)}
					<li>
						<textarea
							rows="1"
							value={step}
							aria-label="Finishing step"
							onkeydown={oneLine}
							onchange={(e) => correct(step, e.currentTarget.value)}></textarea>
					</li>
				{/each}
			</ol>
		{/if}
		<div class="row keep">
			<button onclick={english} disabled={!canStart}>Save the plain English</button>
			<button onclick={() => asking?.showModal()}>Delete this pattern</button>
		</div>
		<footer>
			<button disabled={!wrong} onclick={show}>Show me</button><button
				class="main"
				disabled={!canStart}
				onclick={start}
			>
				{made ? 'Carry on' : wrong ? 'Start anyway' : 'Start making'}
			</button>
		</footer>
	</div>
</main>

<dialog bind:this={asking} aria-labelledby="ask">
	<h2 id="ask">Delete {saved.name}?</h2>
	<p>This deletes the pattern and your place in it from this device. This can't be undone.</p>
	<div class="row">
		<button onclick={() => asking?.close()}>Keep it</button>
		<button class="main" onclick={remove}>Delete it</button>
	</div>
</dialog>

<style>
	main {
		min-height: 100dvh;
		background: var(--ground);
	}
	aside {
		background: var(--stage);
		padding: 1rem;
	}
	img {
		display: block;
		width: 100%;
		max-width: 40rem;
		margin: auto;
		border-radius: 0.5rem;
	}
	.lines {
		max-width: 50rem;
		margin: auto;
		padding: 1rem max(1rem, 3vw) 0;
	}
	header {
		display: flex;
		justify-content: space-between;
		gap: 0.5rem;
	}
	.terms {
		display: flex;
		gap: 0.25rem;
	}
	h1 {
		font-size: clamp(1.9rem, 5vw, 2.7rem);
		margin-top: 1.25rem;
	}
	.lead {
		color: var(--soft);
		margin: 0.35rem 0 0;
	}
	.blurry {
		background: var(--warn);
		color: #2b0f1c;
		border-radius: 0.75rem;
		padding: 0.75rem;
		margin-top: 0.75rem;
		font-weight: 700;
	}
	h2 {
		font-size: 1.4rem;
		margin: 1.75rem 0 0.5rem;
	}
	ol {
		list-style: none;
		display: grid;
		gap: 0.25rem;
	}
	li {
		padding: 0.6rem 0.75rem;
		border-radius: 0.75rem;
	}
	li.bad {
		background: var(--warn);
		color: #2b0f1c;
	}
	textarea {
		display: block;
		resize: none;
		field-sizing: content;
		line-height: 1.4;
	}
	input,
	textarea {
		width: 100%;
		min-height: 2.25rem;
		border: 0;
		border-bottom: 1px dashed color-mix(in srgb, currentColor 35%, transparent);
		background: none;
		color: inherit;
		opacity: 0.8;
		font: inherit;
		font-size: 1rem;
		padding: 0;
	}
	.problem {
		font-weight: 700;
		margin-top: 0.25rem;
	}
	.name {
		font: 800 1.25rem/1.2 var(--title);
		margin-top: 1rem;
		opacity: 1;
		min-height: 2.75rem;
	}
	.keep {
		margin: 1.5rem 0 0.5rem;
	}
	dialog h2 {
		margin: 0 0 0.5rem;
	}
	dialog .row {
		margin-top: 1.25rem;
	}
	footer {
		position: sticky;
		bottom: 0;
		padding: 1rem 0;
		background: var(--ground);
	}
	footer {
		display: grid;
		grid-template-columns: 1fr 2.4fr;
		gap: 0.5rem;
	}
	@media (min-width: 60rem) {
		main.photo {
			display: grid;
			grid-template-columns: 5fr 6fr;
		}
		main.photo aside {
			position: sticky;
			top: 0;
			height: 100dvh;
			overflow-y: auto;
		}
	}
</style>
