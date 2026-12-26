<script lang="ts">
	import { beforeNavigate } from '$app/navigation';

	// A new build never changes things under someone mid-stitch. It takes over when the app has only
	// just been opened, or on the way to another page. Otherwise it waits to be asked.
	/** Whether anything's been pressed or typed since the app opened. */
	let touched = false;
	let waiting = $state.raw<ServiceWorker | null>(null);

	$effect(() => {
		const sw = navigator.serviceWorker;
		if (!sw) return;
		// The first visit has nothing to replace, so there's nothing to say.
		void sw.ready.then((registration) => {
			const look = () => {
				waiting = sw.controller ? registration.waiting : null;
				if (waiting && !touched) refresh();
			};
			look();
			// An installed app can stay open for days, so ask again each time it's looked at.
			document.addEventListener('visibilitychange', () => {
				if (!document.hidden) registration.update().catch(() => {});
			});
			registration.addEventListener('updatefound', () =>
				registration.installing?.addEventListener('statechange', look)
			);
		});
	});

	beforeNavigate(({ type, to, cancel }) => {
		if (!waiting || type !== 'link' || !to) return;
		cancel();
		refresh(to.url.href);
	});

	function refresh(to?: string) {
		navigator.serviceWorker.addEventListener(
			'controllerchange',
			() => (to ? location.assign(to) : location.reload()),
			{ once: true }
		);
		waiting?.postMessage('SKIP_WAITING');
	}
</script>

<svelte:window
	onpointerdowncapture={() => (touched = true)}
	onkeydowncapture={() => (touched = true)}
/>

{#if waiting}
	<div role="status">
		<span>There's a new version. Your place is saved.</span>
		<button class="main" onclick={() => refresh()}>Refresh</button>
		<button onclick={() => (waiting = null)}>Later</button>
	</div>
{/if}

<style>
	div {
		position: fixed;
		inset: auto 0.75rem calc(var(--bar) + 0.75rem) calc(var(--side) + 0.75rem);
		margin-inline: auto;
		max-width: 34rem;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
		padding: 0.75rem 1rem;
		border-radius: 1rem;
		background: var(--ink);
		color: var(--ground);
		z-index: 10;
	}
	span {
		flex: 1 1 14rem;
	}
	button:not(.main) {
		color: var(--ink);
	}
</style>
