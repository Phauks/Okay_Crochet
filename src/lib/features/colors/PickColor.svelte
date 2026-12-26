<script lang="ts">
	// Choosing a yarn color. The pattern's words stay as they are, whatever is chosen.
	import { SHADES, shadeName, type RowYarn } from '#lib/core/crochet/yarn.ts';
	import Dot from './Dot.svelte';

	let {
		yarn,
		now,
		places,
		choose,
		close
	}: {
		/** The yarn as the pattern has it. */
		yarn: RowYarn;
		/** The color it's in at the moment. */
		now: string;
		/** Where the color can go, in words. The first is ready chosen. */
		places: string[];
		choose: (hex: string, place: number) => void;
		close: () => void;
	} = $props();

	// Opened afresh each time.
	// svelte-ignore state_referenced_locally
	let hex = $state(now);
	let place = $state(0);
	let box = $state<HTMLDialogElement>();
	$effect(() => box?.showModal());

	const name = $derived(
		hex === yarn.hex && yarn.said ? yarn.said : (shadeName(hex) ?? 'A color of your own')
	);
</script>

<dialog
	bind:this={box}
	aria-labelledby="pick"
	oncancel={(e) => (e.preventDefault(), close())}
	onkeydown={(e) => e.stopPropagation()}
>
	<h2 id="pick">Choose a yarn color</h2>
	<p class="soft">
		{yarn.said ? `The pattern says ${yarn.said}.` : "The pattern doesn't name a color."} Its words won't
		change.
	</p>
	{#if places.length > 1}
		<fieldset>
			<legend>Where to use it</legend>
			{#each places as words, i (i)}
				<label><input type="radio" name="place" value={i} bind:group={place} />{words}</label>
			{/each}
		</fieldset>
	{/if}
	<div class="shades" role="group" aria-label="Colors">
		{#each SHADES as [shade, of] (of)}
			<button aria-label={shade} aria-pressed={hex === of} onclick={() => (hex = of)}>
				<Dot hex={of} />
			</button>
		{/each}
	</div>
	<p class="chosen" role="status"><Dot {hex} /> <span>{name}</span></p>
	<div class="row">
		<label class="mix">Mix your own <input type="color" bind:value={hex} /></label>
		<button disabled={hex === yarn.hex} onclick={() => (hex = yarn.hex)}>
			{yarn.said ? "The pattern's color" : 'The usual color'}
		</button>
	</div>
	<div class="row ends">
		<button onclick={close}>Cancel</button>
		<button class="main" onclick={() => (choose(hex, place), close())}>Use this color</button>
	</div>
</dialog>

<style>
	dialog {
		width: 28rem;
		max-height: calc(100dvh - 2rem);
		overflow-y: auto;
	}
	.soft {
		color: var(--soft);
		margin-top: 0.35rem;
	}
	fieldset {
		border: 0;
		margin: 0.75rem 0 0;
		padding: 0;
	}
	legend {
		padding: 0;
		font-weight: 700;
	}
	fieldset label {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		min-height: 2.75rem;
		line-height: 1.25;
		cursor: pointer;
	}
	[type='radio'] {
		flex: none;
		width: 1.35rem;
		height: 1.35rem;
		margin: 0;
		accent-color: var(--now);
	}
	.shades {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(2.75rem, 1fr));
		gap: 0.25rem;
		margin-top: 0.75rem;
	}
	.shades button {
		display: grid;
		place-items: center;
		height: 2.75rem;
		padding: 0;
		background: none;
		--dot: 2.1rem;
	}
	.shades button[aria-pressed='true'] {
		background: var(--now);
	}
	.chosen {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		margin: 0.75rem 0;
		font-weight: 700;
	}
	.chosen span::first-letter {
		text-transform: uppercase;
	}
	.chosen span {
		display: inline-block;
	}
	.mix {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		min-height: 2.75rem;
		padding: 0 0.5rem 0 1rem;
		border-radius: 0.75rem;
		background: var(--raised);
		font-weight: 600;
		cursor: pointer;
	}
	.mix input {
		width: 2.5rem;
		height: 2rem;
		padding: 0;
		border: 0;
		background: none;
		cursor: pointer;
	}
	.ends {
		margin-top: 1rem;
	}
	.ends .main {
		flex: 1;
	}
</style>
