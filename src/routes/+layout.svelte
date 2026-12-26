<script lang="ts">
	import '#lib/app.css';
	import { library } from '#lib/features/library/library.svelte.ts';
	import UpdateNote from '#lib/features/offline/UpdateNote.svelte';

	let { children } = $props();
	void library.load();
</script>

{@render children()}
<UpdateNote />
