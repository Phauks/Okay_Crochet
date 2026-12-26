<script lang="ts">
	// A new build waits until it's asked for, so nothing changes under someone mid-stitch.
	let waiting = $state.raw<ServiceWorker | null>(null);

	$effect(() => {
		const sw = navigator.serviceWorker;
		if (!sw) return;
		// The first visit has nothing to replace, so there's nothing to say.
		void sw.ready.then((registration) => {
			const look = () => (waiting = sw.controller ? registration.waiting : null);
			look();
			registration.addEventListener('updatefound', () =>
				registration.installing?.addEventListener('statechange', look)
			);
		});
	});

	function refresh() {
		navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), {
			once: true
		});
		waiting?.postMessage('SKIP_WAITING');
	}
</script>

{#if waiting}
	<div role="status">
		<span>There's a new version. Your place is saved.</span>
		<button class="main" onclick={refresh}>Refresh</button>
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
