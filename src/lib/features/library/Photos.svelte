<script lang="ts">
	import { findPhotos, type Photo } from './photos.ts';

	let { wanted }: { wanted: string } = $props();

	let photos = $state.raw<Photo[]>([]);
	let is = $state<'waiting' | 'looking' | 'found' | 'none' | 'failed'>('waiting');

	async function look() {
		is = 'looking';
		try {
			photos = await findPhotos(wanted);
			is = photos.length ? 'found' : 'none';
		} catch (error) {
			console.warn(error);
			is = 'failed';
		}
	}
</script>

<section aria-label="Real photos">
	<h2>Real photos</h2>
	<p role="status">
		{is === 'none'
			? `Wikimedia Commons has no crochet photos of "${wanted}".`
			: is === 'failed'
				? "I couldn't get the photos. Check your connection and try again."
				: 'Finished pieces other people made, from Wikimedia Commons. They show ideas, not patterns.'}
	</p>
	{#if is === 'found'}
		<ul>
			{#each photos as { title, src, page, by, license, licenseLink } (page)}
				<li>
					<a class="photo" href={page} target="_blank" rel="noreferrer">
						<img {src} alt={title} loading="lazy" referrerpolicy="no-referrer" />
					</a>
					<p>
						By {by},
						{#if licenseLink}<a href={licenseLink} target="_blank" rel="noreferrer">
								{license}
							</a>{:else}{license}{/if}
					</p>
				</li>
			{/each}
		</ul>
	{:else if is !== 'none'}
		<button class="main" disabled={is === 'looking'} onclick={look}>
			{is === 'looking'
				? 'Looking'
				: wanted
					? `Show photos for "${wanted}"`
					: 'Show crochet photos'}
		</button>
	{/if}
</section>

<style>
	section {
		display: grid;
		gap: 0.6rem;
		justify-items: start;
	}
	h2 {
		font-size: 1.5rem;
	}
	button {
		min-width: 11rem;
		overflow-wrap: anywhere;
	}
	ul {
		list-style: none;
		width: 100%;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, max(9.5rem, 14vw)), 1fr));
		gap: 0.75rem;
	}
	li {
		display: grid;
		grid-template-rows: auto 1fr;
		background: var(--ground);
		border-radius: 1.25rem;
		overflow: hidden;
	}
	.photo {
		aspect-ratio: 1;
		background: var(--raised);
	}
	.photo:focus-visible {
		outline-offset: -3px;
	}
	img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	li p {
		padding: 0.4rem 0.9rem 0.6rem;
		font-size: 0.9rem;
		line-height: 1.35;
		overflow-wrap: anywhere;
	}
	li p a {
		display: inline-block;
		padding-block: 0.7rem;
	}
</style>
