<script lang="ts">
	let { what, href, label }: { what: string; href: string; label: string } = $props();
</script>

<main>
	<h1>{what} isn't here</h1>
	<p>It may have been deleted, or saved on another device.</p>
	<a class="button main" {href}>{label}</a>
</main>

<style>
	main {
		min-height: var(--tall);
		display: grid;
		place-content: center;
		justify-items: center;
		gap: 1rem;
		padding: 1rem;
		text-align: center;
		background: var(--stage);
	}
</style>
