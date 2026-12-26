<script lang="ts">
	import { tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { sayPattern } from '#lib/core/crochet/english.ts';
	import { sayLine, sayNote } from '#lib/core/crochet/exact.ts';
	import type { Line, MadeRow } from '#lib/core/crochet/pattern.ts';
	import { stepOfLine, stepsOf } from '#lib/core/crochet/steps.ts';
	import type { SavedPattern } from '#lib/core/library/saved.ts';
	import { SURE_ENOUGH } from '../add/sure-enough.ts';
	import { library } from '../library/library.svelte.ts';
	import { changed, progress, readPattern, withLine, type Spot } from '../library/read-pattern.ts';
	import { fileName, saveFile } from '../library/save-file.ts';
	import { begin, beginning } from '../library/begin.ts';
	import Categories from '../library/Categories.svelte';
	import Heart from '../library/Heart.svelte';
	import { entryOf } from '#lib/core/crochet/catalogue/catalogue.ts';
	import Said from '../about/Said.svelte';
	import PatternPage from '../about/PatternPage.svelte';
	import { open } from '../about/tabs.ts';
	import YarnColors from '../colors/YarnColors.svelte';
	import { showChoices, toChoose } from '../sizes/choosing.ts';
	import Picker from '../sizes/Picker.svelte';
	import TermsNote from '../terms/TermsNote.svelte';
	import EditWords from '../edit/EditWords.svelte';
	import { sayIn, wording } from '../wording/wording.svelte.ts';

	let { saved }: { saved: SavedPattern } = $props();

	const read = $derived(readPattern(saved));
	const { pattern, worked } = $derived(read);
	const made = $derived(progress(saved, read).made);
	const terms = $derived(saved.terms);
	/** The library's pattern this is a copy of. Its page looks the same before and after it's saved. */
	const offered = $derived(entryOf(saved.from));
	/** What the library says about it, while the words are still the library's. */
	const entry = $derived.by(() => {
		return offered?.text === saved.text ? offered : undefined;
	});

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

	/** The first copy of each part with something to look at, by its place in the pattern. */
	const problems = $derived(
		worked.map((w, p) => ((pattern.parts[p].copy?.at ?? 1) > 1 ? [] : w.problems))
	);
	const lines = (p: number) => new Set(problems[p].map((x) => x.line)).size;
	const wrong = $derived(problems.reduce((n, _, p) => n + lines(p), 0));

	const status = $derived(
		wrong
			? wrong === 1
				? '1 line needs a look'
				: `${wrong} lines need a look`
			: 'Every stitch count adds up'
	);

	/** Opens the first line that needs a look, in whichever part it's in. */
	async function show() {
		const at = problems.findIndex((x) => x.length);
		const row = pattern.parts.slice(0, at).filter((p) => (p.copy?.at ?? 1) === 1).length;
		await open('steps', row);
		await tick();
		document.querySelector('li.bad')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
	}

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
	/** A finishing step as printed, with every size in it, without its bullet. */
	const wholeStep = (at: number) =>
		pattern.printed[pattern.finishingAt[at]].replace(/^[•*·°-]\s*/, '');
	const first = $derived(toChoose(pattern));
	const canStart = $derived(worked.some((w) => w.rows.length > 0));
	/** Straight to one line, to look at. Your place stays where it was. */
	function jump(part: number, line: number) {
		const step = stepOfLine(stepsOf(pattern.parts[part], worked[part].rows), line);
		library.change(saved.id, { part, opened: Date.now() });
		void goto(`/pattern/${saved.id}/make`, { state: { look: { part, step } } });
	}
	/** The pattern's own words are already the abbreviations, so showing them again says nothing. */
	const already = (line: Line, rows: MadeRow[]) =>
		!line.printed &&
		wording.is === 'short' &&
		short(line, rows).toLowerCase() === line.source.toLowerCase();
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

{#snippet name()}
	<input
		class="name"
		value={saved.name}
		aria-label="Pattern name"
		onchange={(e) => library.change(saved.id, { name: e.currentTarget.value.trim() || saved.name })}
	/>
{/snippet}

<PatternPage
	words={saved}
	{read}
	{entry}
	{saved}
	photo={picture}
	swatch={saved.swatch}
	measured={(swatch) => library.change(saved.id, { swatch })}
	first={offered ? 'overview' : 'steps'}
	note={(p) => (lines(p) ? `${lines(p)} to look at` : undefined)}
>
	{#snippet top()}
		{#if offered}
			<h1 class="title">{@render name()}</h1>
			<p class="what">{wrong ? status : offered.what}</p>
		{:else}
			{@render name()}
		{/if}
		<div class="row">
			<Heart {saved} words />
			<button onclick={() => (sorting = true)}>Categories</button>
		</div>
		<Picker
			{pattern}
			options={saved.options}
			choose={(to) => library.change(saved.id, changed(saved, to))}
		/>
		{#if !offered}
			<h1>{status}</h1>
			<TermsNote {saved} />
		{/if}
		{#if saved.sure < SURE_ENOUGH}<p class="blurry">
				This photo looks too blurry to read well. Try again closer up, in better light, or one
				column at a time.
			</p>{/if}
		{#if saved.link}
			<p class="lead">
				From <a href={saved.link} target="_blank" rel="noreferrer">
					{new URL(saved.link).hostname}
				</a>
			</p>
		{/if}
	{/snippet}
	{#snippet line({ part, at, line, rows })}
		{const problem = $derived(problems[part].find((x) => x.line === at))}
		<li class={{ bad: problem }}>
			<textarea
				rows="1"
				value={line.printed ?? line.source}
				aria-label="Pattern line"
				onkeydown={oneLine}
				onchange={(e) =>
					correct({ part, line: at }, line.printed ?? line.source, e.currentTarget.value)}
			></textarea>
			{#if problem}<p class="problem">{problem.text}</p>
			{:else if worked[part].rows.length}
				<button
					class="step"
					aria-label={wording.is === 'plain' ? sayLine(line, terms) : undefined}
					onclick={() => jump(part, at)}
				>
					{#if already(line, rows) || (line.kind === 'note' && !line.printed && wording.is === 'short')}
						Go to this step
					{:else}
						<Said {line} {rows} {terms} />
					{/if}
				</button>
			{/if}
		</li>
	{/snippet}
	{#snippet step({ at, step })}
		<li>
			<textarea
				rows="1"
				value={wholeStep(at)}
				aria-label="Finishing step"
				onkeydown={oneLine}
				onchange={(e) => correct({ step: at }, wholeStep(at), e.currentTarget.value)}></textarea>
			{const said = $derived(wording.is === 'short' ? step : sayNote(step, terms))}
			{#if said !== wholeStep(at)}<p>{said}</p>
			{/if}
		</li>
	{/snippet}
	{#snippet colors()}<YarnColors {saved} {read} />{/snippet}
	{#snippet after()}
		<p class="lead">
			{wrong
				? "Compare it with the original, then change the designer's words in Instructions."
				: 'In Instructions you can change any line, or press a step to go straight to it.'}
		</p>
		<div class="row">
			<button onclick={() => (rewriting = true)}>Edit all the words</button>
			<button onclick={keep} disabled={!canStart}>
				Save the {wording.is === 'short' ? 'abbreviations' : 'plain English'}
			</button>
			<button onclick={() => asking?.showModal()}>Delete this pattern</button>
		</div>
	{/snippet}
	{#snippet foot()}
		{#if wrong || !offered}
			<button disabled={!wrong} onclick={show}>Show me</button>
		{/if}
		<button
			class="main"
			disabled={!canStart}
			onclick={() => (first ? showChoices() : begin(saved))}
		>
			{first ?? (wrong && !made ? 'Start anyway' : beginning(saved))}
		</button>
	{/snippet}
</PatternPage>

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
	h1 {
		font-size: clamp(1.4rem, 4.5vw, 2rem);
	}
	.title .name {
		font-size: clamp(1.7rem, 6vw, 2.75rem);
		border-bottom-color: transparent;
		padding: 0;
	}
	.what {
		font-size: 1.1rem;
	}
	.lead {
		color: var(--soft);
	}
	.blurry {
		background: var(--warn);
		color: #2b0f1c;
		border-radius: 0.75rem;
		padding: 0.75rem;
		font-weight: 700;
	}
	li {
		padding: 0.6rem 0.75rem;
		border-radius: 0.75rem;
		background: var(--raised);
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
		min-height: 2.75rem;
		border: 0;
		border-bottom: 1px dashed color-mix(in srgb, currentColor 35%, transparent);
		background: none;
		color: inherit;
		opacity: 0.8;
		font: inherit;
		font-size: 1rem;
		padding: 0.5rem 0;
	}
	.step {
		width: 100%;
		margin-top: 0.4rem;
		background: var(--ground);
		color: var(--ink);
		text-align: start;
		font-weight: 400;
	}
	.problem {
		font-weight: 700;
		margin-top: 0.25rem;
	}
	.name {
		font: 800 1.25rem/1.2 var(--title);
		opacity: 1;
	}
	dialog h2 {
		margin: 0 0 0.5rem;
	}
	dialog .row {
		margin-top: 1.25rem;
	}
</style>
