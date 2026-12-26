<script lang="ts">
	import type { SavedPattern } from '#lib/core/library/saved.ts';
	import { library } from '../library/library.svelte.ts';
	import { changed, readPattern, withLine } from '../library/read-pattern.ts';
	import { sayIn, wording } from '../wording/wording.svelte.ts';

	let {
		saved,
		part,
		line,
		close
	}: { saved: SavedPattern; part: number; line: number; close: () => void } = $props();

	// Opened afresh for each line.
	// svelte-ignore state_referenced_locally
	const was = readPattern(saved);
	// svelte-ignore state_referenced_locally
	const { source: mineOnly, printed } = was.pattern.parts[part].lines[line];
	/** As printed, so a change to one size keeps the others. */
	const source = printed ?? mineOnly;
	let typed = $state(source);
	let box = $state<HTMLDialogElement>();
	$effect(() => box?.showModal());

	const text = $derived(withLine(saved.text, was.pattern, { part, line }, typed));
	const now = $derived(readPattern({ ...saved, text }));
	const read = $derived(now.pattern.parts[part]?.lines[line]);
	const mine = $derived(now.worked[part]?.problems.find((p) => p.line === line)?.text);
	const said = $derived(
		read &&
			sayIn(
				wording.is,
				read,
				now.worked[part].rows.filter((r) => r.line === line),
				saved.terms
			)
	);
	/** Lines that were fine before this change and wouldn't be after it. */
	const upset = $derived(
		(now.worked[part]?.problems ?? [])
			.filter(
				(p) => p.line !== line && !was.worked[part].problems.some((old) => old.text === p.text)
			)
			.map((p) => {
				const l = now.pattern.parts[part].lines[p.line];
				return `${l.word ?? (l.kind === 'row' ? 'Row' : 'Round')} ${p.row ?? l.from}: ${p.text}`;
			})
	);

	function save() {
		if (!typed.trim()) return;
		if (typed.trim() !== source) library.change(saved.id, changed(saved, { text }));
		close();
	}
</script>

<dialog
	bind:this={box}
	aria-labelledby="change"
	oncancel={(e) => (e.preventDefault(), close())}
	onkeydown={(e) => e.stopPropagation()}
>
	<h2 id="change">Change this line</h2>
	{#if printed}<p>This is the whole line as printed, with more than your own size in it.</p>{/if}
	<textarea
		bind:value={typed}
		rows="3"
		aria-label="This line of the pattern"
		onkeydown={(e) => e.key === 'Enter' && (e.preventDefault(), save())}></textarea>
	<div class="result" role="status">
		<p class={{ problem: mine }}>{mine ?? said ?? "I couldn't read that."}</p>
		{#if upset.length}
			<p class="problem">
				{upset[0]}{upset.length > 1 ? ` And ${upset.length - 1} more after it.` : ''}
			</p>
		{/if}
	</div>
	<div class="row">
		<button onclick={close}>Cancel</button>
		<button class="main" onclick={save} disabled={!typed.trim()}>Save the change</button>
	</div>
</dialog>

<style>
	dialog {
		width: 34rem;
		max-width: calc(100vw - 2rem);
	}
	textarea {
		width: 100%;
		margin: 0.75rem 0;
		padding: 0.75rem;
		border: 2px solid var(--raised);
		border-radius: 0.75rem;
		background: var(--ground);
		resize: vertical;
	}
	.result {
		min-height: 8rem;
		display: grid;
		gap: 0.5rem;
		align-content: start;
	}
	.problem {
		background: var(--warn);
		color: #2b0f1c;
		border-radius: 0.75rem;
		padding: 0.6rem 0.75rem;
		font-weight: 700;
	}
</style>
