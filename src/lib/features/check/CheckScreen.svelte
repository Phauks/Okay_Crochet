<script lang="ts">
	import { goto } from '$app/navigation';
	import { sayPart, sayPattern } from '#lib/core/crochet/english.ts';
	import { sayNote } from '#lib/core/crochet/exact.ts';
	import type { Line, MadeRow } from '#lib/core/crochet/pattern.ts';
	import { stepOfLine, stepsOf } from '#lib/core/crochet/steps.ts';
	import type { SavedPattern } from '#lib/core/library/saved.ts';
	import { SURE_ENOUGH } from '../add/sure-enough.ts';
	import { library } from '../library/library.svelte.ts';
	import { changed, progress, readPattern, withLine, type Spot } from '../library/read-pattern.ts';
	import { fileName, saveFile } from '../library/save-file.ts';
	import YarnColors from '../colors/YarnColors.svelte';
	import Categories from '../library/Categories.svelte';
	import Heart from '../library/Heart.svelte';
	import Turn from '../finished/Turn.svelte';
	import EditWords from '../edit/EditWords.svelte';
	import { sayIn, wording } from '../wording/wording.svelte.ts';
	import WordingSwitch from '../wording/WordingSwitch.svelte';

	let { saved }: { saved: SavedPattern } = $props();

	const read = $derived(readPattern(saved));
	const { pattern, worked } = $derived(read);
	const made = $derived(progress(saved, read).made);
	const terms = $derived(saved.terms);

	/** Whether there's anything to show in 3D. */
	const some = $derived(worked.some((w) => w.rows.length));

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
							at: p,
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
	function correct(at: Spot, source: string, typed: string) {
		if (!typed.trim() || typed.trim() === source) return;
		library.change(saved.id, changed(saved, { text: withLine(saved.text, pattern, at, typed) }));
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
	/** Straight to one line, to look at. Your place stays where it was. */
	function jump(part: number, line: number) {
		const step = stepOfLine(stepsOf(pattern.parts[part], worked[part].rows), line);
		library.change(saved.id, { part, opened: Date.now() });
		void goto(`/pattern/${saved.id}/make`, { state: { look: { part, step } } });
	}
	/** The pattern's own words are already the abbreviations, so showing them again says nothing. */
	const already = (line: Line, rows: MadeRow[]) =>
		wording.is === 'short' && short(line, rows).toLowerCase() === line.source.toLowerCase();
	const short = (line: Line, rows: readonly MadeRow[]) => sayIn('short', line, rows, terms);
	const keep = () =>
		saveFile(
			`${fileName(saved.name)}.txt`,
			sayPattern(saved.name, pattern, worked, terms, wording.is === 'short' ? short : undefined),
			'text/plain'
		);

	let rewriting = $state(false);
	let sorting = $state(false);
	let asking = $state<HTMLDialogElement>();
	async function remove() {
		asking?.close();
		await goto('/');
		await library.remove(saved.id);
	}
</script>

<svelte:head><title>{saved.name} · Okay Crochet</title></svelte:head>

<main class={{ beside: some || picture }}>
	{#if some || picture}
		<aside>
			{#if some}<div class="piece"><Turn {saved} /></div>{/if}
			{#if picture}
				<img src={picture} alt="The photographed pattern page this was read from" />
			{/if}
		</aside>
	{/if}
	<div class="lines">
		<header>
			<WordingSwitch />
			<div class="terms" role="group" aria-label="Terms">
				<button
					aria-pressed={terms === 'US'}
					onclick={() => library.change(saved.id, changed(saved, { terms: 'US' }))}
				>
					US
				</button>
				<button
					aria-pressed={terms === 'UK'}
					onclick={() => library.change(saved.id, changed(saved, { terms: 'UK' }))}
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
		<div class="row">
			<Heart {saved} words />
			<button onclick={() => (sorting = true)}>Categories</button>
		</div>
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
				: 'You can change any line, or press a step to go straight to it.'}
		</p>
		{#if saved.link}
			<p class="lead">
				From <a href={saved.link} target="_blank" rel="noreferrer">
					{new URL(saved.link).hostname}
				</a>
			</p>
		{/if}
		{#if some}<YarnColors {saved} {read} />{/if}
		{#if pattern.notes.length}
			<h2>Before you start</h2>
			{#each pattern.notes as note, i (i)}
				<p class="note">{wording.is === 'short' ? note : sayNote(note, terms)}</p>
			{/each}
		{/if}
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
							onchange={(e) =>
								correct({ part: part.at, line: i }, line.source, e.currentTarget.value)}></textarea>
						{#if problem}<p class="problem">
								{problem.text}
							</p>{:else if worked[part.at].rows.length}
							<button class="step" onclick={() => jump(part.at, i)}>
								{already(line, rows) || (line.kind === 'note' && wording.is === 'short')
									? 'Go to this step'
									: sayIn(wording.is, line, rows, terms)}
							</button>
						{/if}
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
							onchange={(e) => correct({ step: i }, step, e.currentTarget.value)}></textarea>
						{#if wording.is === 'plain' && sayNote(step, terms) !== step}
							<p>{sayNote(step, terms)}</p>
						{/if}
					</li>
				{/each}
			</ol>
		{/if}
		<div class="row keep">
			<button onclick={() => (rewriting = true)}>Edit all the words</button>
			<button onclick={keep} disabled={!canStart}>
				Save the {wording.is === 'short' ? 'abbreviations' : 'plain English'}
			</button>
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

{#if sorting}<Categories {saved} close={() => (sorting = false)} />{/if}
{#if rewriting}<EditWords {saved} close={() => (rewriting = false)} />{/if}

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
		min-height: var(--tall);
		background: var(--ground);
	}
	aside {
		background: var(--stage);
		padding: 1rem;
		display: grid;
		align-content: start;
		gap: 1rem;
	}
	.piece {
		width: 100%;
		max-width: min(32rem, 40vh);
		margin: auto;
		border-radius: 1.25rem;
		overflow: hidden;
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
		flex-wrap: wrap;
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
	.step {
		width: 100%;
		margin-top: 0.4rem;
		text-align: start;
		font-weight: 400;
	}
	.note {
		margin-top: 0.5rem;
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
	.name + .row {
		margin-top: 0.75rem;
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
		bottom: var(--bar);
		padding: 1rem 0;
		background: var(--ground);
	}
	footer {
		display: grid;
		grid-template-columns: 1fr 2.4fr;
		gap: 0.5rem;
	}
	@media (min-width: 64rem) {
		main.beside {
			display: grid;
			grid-template-columns: 5fr 6fr;
		}
		main.beside aside {
			position: sticky;
			top: 0;
			height: var(--tall);
			overflow-y: auto;
		}
		.piece {
			max-width: min(32rem, 60vh);
		}
	}
</style>
