<script lang="ts">
	let { hex }: { hex: string } = $props();
</script>

<i style:background={hex} aria-hidden="true"></i>

<style>
	/* Ringed, so white shows on white and black on black. */
	i {
		display: inline-block;
		flex: none;
		width: var(--dot, 1.35rem);
		height: var(--dot, 1.35rem);
		border-radius: 50%;
		border: 2px solid var(--ground);
		box-shadow: 0 0 0 1px var(--soft);
	}
</style>
