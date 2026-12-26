<script lang="ts">
	import '#lib/app.css';
	import { library } from '#lib/features/library/library.svelte.ts';
	import Nav from '#lib/features/nav/Nav.svelte';
	import UpdateNote from '#lib/features/offline/UpdateNote.svelte';

	let { children } = $props();
	void library.load();
</script>

<div>{@render children()}</div>
<Nav />
<UpdateNote />

<style>
	div {
		padding: 0 0 var(--bar) var(--side);
	}
</style>
