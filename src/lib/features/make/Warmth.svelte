<script lang="ts">
	// What the colors mean while the yarn's path is shown.
	import { WARMTH } from './yarn-mesh.ts';
</script>

<p>
	<span>First yarn</span>
	<i style:background="linear-gradient(90deg in oklab, {WARMTH.join(', ')})" aria-hidden="true"></i>
	<span>Newest</span>
</p>

<style>
	p {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		width: max-content;
		padding: 0.35rem 0.75rem;
		border-radius: 0.75rem;
		background: var(--ground);
		font-weight: 600;
		font-size: 0.95rem;
	}
	i {
		width: 3.5rem;
		height: 0.75rem;
		border-radius: 0.375rem;
	}
</style>
