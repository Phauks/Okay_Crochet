<script lang="ts">
	import '#lib/app.css';
	import { library } from '#lib/features/library/library.svelte.ts';
	import { install } from '#lib/features/install/install.svelte.ts';
	import Nav from '#lib/features/nav/Nav.svelte';
	import Trail from '#lib/features/nav/Trail.svelte';
	import UpdateNote from '#lib/features/offline/UpdateNote.svelte';

	let { children } = $props();
	void library.load();
	$effect(() => install.listen());
</script>

<Trail />
<div>{@render children()}</div>
<Nav />
<UpdateNote />

<style>
	div {
		padding: calc(var(--head) + var(--trail)) env(safe-area-inset-right, 0px) var(--bar) var(--side);
	}
</style>
