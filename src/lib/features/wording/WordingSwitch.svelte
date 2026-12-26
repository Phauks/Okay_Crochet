<script lang="ts">
	import { wording } from './wording.svelte.ts';
</script>

<div role="group" aria-label="Show instructions in">
	<button aria-pressed={wording.is === 'plain'} onclick={() => (wording.is = 'plain')}>
		Plain English
	</button>
	<button aria-pressed={wording.is === 'short'} onclick={() => (wording.is = 'short')}>
		Abbreviations
	</button>
</div>

<style>
	div {
		display: flex;
		gap: 0.25rem;
	}
</style>
