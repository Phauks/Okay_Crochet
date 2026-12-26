<script lang="ts">
	import { install } from './install.svelte.ts';

	/** In the sidebar it's one button; on a phone, which has no sidebar, it's a note on a page. */
	let { sidebar = false, iconOnly = false }: { sidebar?: boolean; iconOnly?: boolean } = $props();
	const id = $props.id();
	let steps = $state<HTMLDialogElement>();
	const start = () => (install.route === 'prompt' ? void install.ask() : steps?.showModal());
</script>

{#if install.route && sidebar}
	<button
		class={['side', { icon: iconOnly }]}
		aria-label={iconOnly ? 'Install the app' : undefined}
		title={iconOnly ? 'Install the app' : undefined}
		onclick={start}
	>
		<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m-4-4 4 4 4-4M5 19h14" /></svg>
		{#if !iconOnly}Install the app{/if}
	</button>
{:else if install.route}
	<section>
		<p><b>Save it as an app.</b> It opens full screen from your home screen, even offline.</p>
		<button class="main" onclick={start}>Install the app</button>
	</section>
{/if}

<dialog bind:this={steps} aria-labelledby={id}>
	<h2 {id}>Install the app</h2>
	{#if install.route === 'in-app'}
		<p>
			This page is open inside another app, which can't install it. Open {location.host} in your browser,
			then press Install the app there.
		</p>
	{:else}
		<ol>
			{#if install.route === 'ios'}
				<li>Press the Share button in your browser.</li>
				<li>Choose Add to Home Screen.</li>
				<li>Press Add.</li>
			{:else}
				<li>Open your browser's menu.</li>
				<li>Choose Install app, or Add to Home screen.</li>
				<li>Press Install.</li>
			{/if}
		</ol>
	{/if}
	<button class="main" onclick={() => steps?.close()}>Done</button>
</dialog>

<style>
	section {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem;
		padding: 1rem 1.25rem;
		border-radius: 1.25rem;
		background: var(--ground);
		max-width: 44rem;
	}
	@media (min-width: 60rem) {
		section {
			display: none;
		}
	}
	.side {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		width: 100%;
		padding: 0 0.75rem;
		background: none;
		text-align: start;
	}
	.side.icon {
		justify-content: center;
		padding: 0;
	}
	.side:hover {
		background: var(--raised);
	}
	svg {
		flex: none;
		width: 1.6rem;
		height: 1.6rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	section p {
		flex: 1 1 14rem;
	}
	ol,
	dialog p {
		margin: 0.75rem 0 1.25rem;
	}
	ol {
		padding-inline-start: 1.3rem;
	}
</style>
