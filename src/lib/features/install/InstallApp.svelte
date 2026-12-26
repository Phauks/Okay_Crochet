<script lang="ts">
	import { install } from './install.svelte.ts';

	let steps = $state<HTMLDialogElement>();
	const start = () => (install.route === 'prompt' ? void install.ask() : steps?.showModal());
</script>

{#if install.route}
	<section>
		<p><b>Save it as an app.</b> It opens full screen from your home screen, even offline.</p>
		<button class="main" onclick={start}>Install the app</button>
	</section>
{/if}

<dialog bind:this={steps} aria-labelledby="install">
	<h2 id="install">Install the app</h2>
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
