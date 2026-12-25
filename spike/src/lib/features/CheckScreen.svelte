<script lang="ts">
	import { SURE_ENOUGH } from './read-file.ts';
	import { sayLine } from '../core/english.ts';
	import type { Terms } from '../core/parse.ts';
	import type { Pattern } from '../core/pattern.ts';
	import type { Worked } from '../core/work.ts';

	let {
		text = $bindable(), terms = $bindable(), picture, sure, pattern, worked, back, start
	}: { text: string; terms: Terms; picture: string; sure: number; pattern: Pattern; worked: Worked[]; back: () => void; start: () => void } = $props();

	const wrong = $derived(new Set(worked.flatMap((w, p) => w.problems.map((x) => `${p}.${x.line}`))).size);

	const parts = $derived(
		pattern.parts.map((part, p) => ({
			name: part.name,
			lines: part.lines.map((line, i) => ({
				line,
				rows: worked[p].rows.filter((r) => r.line === i),
				problem: worked[p].problems.find((x) => x.line === i)
			}))
		}))
	);
	const show = () => document.querySelector('li.bad')?.scrollIntoView({ block: 'center', behavior: 'smooth' });

	/** Puts a corrected line back into the pattern's text. */
	function correct(source: string, now: string) {
		if (source !== now && now.trim()) text = text.replace(source, now);
	}
</script>

<main class={{ photo: picture }}>
	{#if picture}
		<aside><img src={picture} alt="The photographed pattern page this was read from" /></aside>
	{/if}
	<div class="lines">
		<header>
			<button onclick={back}>Back</button>
			<div class="terms">
				<button aria-pressed={terms === 'US'} onclick={() => (terms = 'US')}>US</button>
				<button aria-pressed={terms === 'UK'} onclick={() => (terms = 'UK')}>UK</button>
			</div>
		</header>
		<h1>{wrong ? (wrong === 1 ? '1 line needs a look' : `${wrong} lines need a look`) : 'Every stitch count adds up'}</h1>
		{#if sure < SURE_ENOUGH}<p class="blurry">This photo looks too blurry to read well. Try again closer up, in better light, or one column at a time.</p>{/if}
		<p class="lead">{wrong ? "Compare it with the original, then change the designer's words below." : 'You can still change any line before you start.'}</p>
		{#each parts as part, p (p)}
			<h2>{part.name}</h2>
			<ol>
				{#each part.lines as { line, rows, problem }, i (i + line.source)}
					<li class={{ bad: problem }}>
						<input id="line-{p}-{i}" value={line.source} aria-label="Pattern line" onchange={(e) => correct(line.source, e.currentTarget.value)} />
						{#if problem}<p class="problem">{problem.text}</p>{:else if line.kind !== 'note'}<p>{sayLine(line, rows)}</p>{/if}
					</li>
				{/each}
			</ol>
		{:else}
			<p class="lead">I couldn't find any rounds or rows in that. Go back and paste the lines that start with "Rnd" or "Row".</p>
		{/each}
		<footer><button disabled={!wrong} onclick={show}>Show me</button><button class="main" disabled={!pattern.parts.length || worked[0].rows.length === 0} onclick={start}>{wrong ? 'Start anyway' : 'Start making'}</button></footer>
	</div>
</main>

<style>
	main { min-height: 100%; background: var(--ground); }
	aside { background: var(--stage); padding: 1rem; }
	img { display: block; width: 100%; max-width: 40rem; margin: auto; border-radius: 0.5rem; }
	.lines { max-width: 50rem; margin: auto; padding: 1rem max(1rem, 3vw) 0; }
	header { display: flex; justify-content: space-between; gap: 0.5rem; }
	.terms { display: flex; gap: 0.25rem; }
	h1 { font-size: clamp(1.9rem, 5vw, 2.7rem); margin-top: 1.25rem; }
	.lead { color: var(--soft); margin: 0.35rem 0 0; }
	.blurry { background: var(--warn); color: #2b0f1c; border-radius: 0.75rem; padding: 0.75rem; margin-top: 0.75rem; font-weight: 700; }
	h2 { font-size: 1.4rem; margin: 1.75rem 0 0.5rem; }
	ol { list-style: none; display: grid; gap: 0.25rem; }
	li { padding: 0.6rem 0.75rem; border-radius: 0.75rem; }
	li.bad { background: var(--warn); color: #2b0f1c; }
	input { width: 100%; min-height: 2.25rem; border: 0; border-bottom: 1px dashed color-mix(in srgb, currentColor 35%, transparent); background: none; color: inherit; opacity: 0.8; font: inherit; font-size: 1rem; padding: 0; }
	.problem { font-weight: 700; margin-top: 0.25rem; }
	footer { position: sticky; bottom: 0; padding: 1rem 0; background: var(--ground); }
	footer { display: grid; grid-template-columns: 1fr 2.4fr; gap: 0.5rem; }
	@media (min-width: 60rem) {
		main.photo { display: grid; grid-template-columns: 5fr 6fr; }
		main.photo aside { position: sticky; top: 0; height: 100vh; display: grid; align-items: center; }
	}
</style>
