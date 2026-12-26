<script lang="ts">
	import { advise, look, type Advice } from '#lib/core/reading/photo-check.ts';

	let { read, close }: { read: (photos: File[]) => void; close: () => void } = $props();

	/** The longest side of the frame checked while aiming, and of a finished photo. */
	const AIMING = 1280;
	const PHOTO = 2400;
	const EVERY = 350;
	/** Some phones never answer when asked for a full-size photo. */
	const SLOWEST = 6000;

	let box = $state<HTMLDialogElement>();
	let video = $state<HTMLVideoElement>();
	let stream = $state.raw<MediaStream>();
	let problem = $state('');
	let advice = $state.raw<Advice>({ good: false, text: 'Point the camera at the page.' });
	let taking = $state(false);
	let lamp = $state(false);
	let kept = $state.raw<File[]>([]);
	/** The photo just taken, waiting for a yes. */
	let taken = $state.raw<{ file: File; url: string; advice: Advice }>();

	const track = $derived(stream?.getVideoTracks()[0]);
	/** Not every camera has a light, and not every browser says so. */
	const hasLamp = $derived(
		!!(track?.getCapabilities?.() as { torch?: boolean } | undefined)?.torch
	);
	const pages = (n: number) => `${n} ${n === 1 ? 'page' : 'pages'}`;

	$effect(() => {
		box?.showModal();
		let gone = false;
		let mine: MediaStream | undefined;
		(async () => {
			try {
				mine = await navigator.mediaDevices.getUserMedia({
					audio: false,
					video: {
						facingMode: { ideal: 'environment' },
						width: { ideal: 4096 },
						height: { ideal: 3072 }
					}
				});
				if (gone) mine.getTracks().forEach((t) => t.stop());
				else stream = mine;
			} catch (error) {
				const name = error instanceof DOMException ? error.name : '';
				problem =
					name === 'NotAllowedError'
						? "The camera isn't allowed for this site. Allow it in your browser's settings, or choose photos you've already taken."
						: name === 'NotReadableError'
							? 'Another app is using the camera. Close it and try again.'
							: "I couldn't find a camera on this device. You can choose photos instead.";
			}
		})();
		return () => {
			gone = true;
			mine?.getTracks().forEach((t) => t.stop());
		};
	});
	$effect(() => {
		if (video && stream) video.srcObject = stream;
	});
	$effect(() => {
		const url = taken?.url;
		return () => url && URL.revokeObjectURL(url);
	});

	/** The picture at a size quick enough to check. */
	function pixels(from: CanvasImageSource, width: number, height: number, longest: number) {
		const scale = Math.min(1, longest / Math.max(width, height));
		const canvas = document.createElement('canvas');
		canvas.width = Math.round(width * scale);
		canvas.height = Math.round(height * scale);
		const pen = canvas.getContext('2d', { willReadFrequently: true })!;
		pen.imageSmoothingQuality = 'high';
		pen.drawImage(from, 0, 0, canvas.width, canvas.height);
		return pen.getImageData(0, 0, canvas.width, canvas.height);
	}

	// Two looks in a row must agree before the words change, so they don't flicker.
	$effect(() => {
		if (!stream || taken) return;
		let last = '';
		const timer = setInterval(() => {
			if (!video?.videoWidth || taking) return;
			const now = advise(
				look(pixels(video, video.videoWidth, video.videoHeight, AIMING)),
				'aiming'
			);
			if (now.text === last) advice = now;
			last = now.text;
		}, EVERY);
		return () => clearInterval(timer);
	});

	/** A full-size photo where the browser can take one, or else the frame on screen. */
	async function shoot(): Promise<Blob> {
		if ('ImageCapture' in window && track)
			try {
				const camera = new ImageCapture(track);
				const { imageWidth, imageHeight } = await camera.getPhotoCapabilities();
				return await Promise.race([
					camera.takePhoto(
						imageWidth?.max && imageHeight?.max
							? { imageWidth: imageWidth.max, imageHeight: imageHeight.max }
							: undefined
					),
					new Promise<never>((_, fail) => setTimeout(fail, SLOWEST, new Error('Too slow')))
				]);
			} catch (error) {
				console.warn('Using the frame on screen instead.', error);
			}
		const canvas = document.createElement('canvas');
		canvas.width = video!.videoWidth;
		canvas.height = video!.videoHeight;
		canvas.getContext('2d')!.drawImage(video!, 0, 0);
		return new Promise((done, fail) =>
			canvas.toBlob((b) => (b ? done(b) : fail(new Error('No picture'))), 'image/jpeg', 0.95)
		);
	}

	async function take() {
		if (!video?.videoWidth || taking) return;
		taking = true;
		try {
			const blob = await shoot();
			const photo = await createImageBitmap(blob);
			const { width, height } = photo;
			const seen = look(pixels(photo, width, height, PHOTO));
			photo.close();
			taken = {
				file: new File([blob], `page-${kept.length + 1}.jpg`, { type: blob.type }),
				url: URL.createObjectURL(blob),
				advice: advise(seen, 'photo', Math.max(width, height))
			};
		} catch (error) {
			console.error(error);
			advice = { good: false, text: "That photo didn't work. Try again." };
		}
		taking = false;
	}

	async function light() {
		lamp = !lamp;
		await track
			?.applyConstraints({ advanced: [{ torch: lamp } as MediaTrackConstraintSet] })
			.catch(() => (lamp = false));
	}
	function another() {
		if (taken) kept = [...kept, taken.file];
		taken = undefined;
	}
</script>

<dialog
	bind:this={box}
	aria-label="Take photos of the pattern"
	oncancel={(e) => (e.preventDefault(), close())}
>
	<div class="top">
		<button onclick={close}>Close</button>
		{#if hasLamp && !taken}
			<button aria-pressed={lamp} onclick={light}>Light</button>
		{/if}
		<span>{kept.length ? `${pages(kept.length)} so far` : ''}</span>
	</div>
	<div class="view">
		{#if problem}
			<p class="problem" role="alert">{problem}</p>
		{:else}
			<video bind:this={video} autoplay playsinline muted hidden={!!taken}></video>
			{#if taken}<img src={taken.url} alt="The page you just photographed" />{/if}
		{/if}
	</div>
	<div class="foot">
		{#if !problem}
			<p class={['advice', { good: (taken?.advice ?? advice).good }]} role="status">
				{(taken?.advice ?? advice).text}
			</p>
		{/if}
		{#if taken}
			<div class="choices">
				<button onclick={() => (taken = undefined)}>Take it again</button>
				<button onclick={another}>Add another page</button>
				<button class="main" onclick={() => taken && read([...kept, taken.file])}>
					Read {pages(kept.length + 1)}
				</button>
			</div>
		{:else if !problem}
			<div class="choices">
				<button class="main shutter" onclick={take} disabled={!stream || taking}>
					{taking ? 'Taking it' : 'Take the photo'}
				</button>
				{#if kept.length}
					<button onclick={() => read(kept)}>Read {pages(kept.length)}</button>
				{/if}
			</div>
		{/if}
	</div>
</dialog>

<style>
	dialog {
		width: 100vw;
		height: 100dvh;
		max-width: none;
		max-height: none;
		border-radius: 0;
		padding: calc(0.75rem + var(--head)) 0.75rem calc(0.75rem + var(--foot));
		background: #14060d;
		color: #fff;
	}
	dialog[open] {
		display: grid;
		grid-template-rows: auto minmax(0, 1fr) auto;
		gap: 0.75rem;
	}
	.top {
		display: flex;
		gap: 0.5rem;
		align-items: center;
	}
	.top span {
		margin-inline-start: auto;
	}
	.view {
		display: grid;
		place-items: center;
		overflow: hidden;
	}
	video,
	img {
		width: 100%;
		height: 100%;
		object-fit: contain;
		grid-area: 1 / 1;
	}
	video[hidden] {
		display: none;
	}
	.problem {
		max-width: 26rem;
		font-size: 1.2rem;
		text-align: center;
	}
	.foot {
		display: grid;
		gap: 0.75rem;
		width: 100%;
		max-width: 40rem;
		margin-inline: auto;
	}
	.advice {
		display: grid;
		place-items: center;
		min-height: 3.5rem;
		padding: 0.25rem 1rem;
		border-radius: 0.75rem;
		background: var(--warn);
		color: #2b0f1c;
		font-weight: 700;
		line-height: 1.25;
		text-align: center;
		text-wrap: balance;
	}
	.advice.good {
		background: #b9efc6;
	}
	button {
		background: #3a1524;
		color: #fff;
	}
	button[aria-pressed='true'] {
		background: #fff;
		color: #14060d;
	}
	button.main {
		background: #fff;
		color: #14060d;
	}
	.choices {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}
	.choices button {
		flex: 1 1 8rem;
		min-height: 3.75rem;
	}
	.choices .shutter {
		flex-grow: 3;
		font-size: 1.2rem;
	}
</style>
