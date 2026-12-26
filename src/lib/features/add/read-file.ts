/**
 * Reads a photo or PDF on the device: no AI, no upload, no cost. A photo is evened out, levelled,
 * split into its columns, and then each column is read on its own by Tesseract. A PDF that holds
 * real text gives it straight up; a scanned one is read like a photo.
 */
import { cut, evenLight, level, type Picture } from '#lib/core/reading/even-light.ts';
import { mend } from '#lib/core/crochet/mend.ts';
import {
	blockLines,
	blocks,
	onlyOnce,
	pageLines,
	tiltOf,
	type Word
} from '#lib/core/reading/page-lines.ts';

const LONG_SIDE = 2400;
const ENLARGE = 1.4;
const LSTM_ONLY = 1;
/** Fewer letters than this on a PDF page means it's a scan. */
const SCANNED = 20;
const MAX_PAGES = 12;

export interface ReadFile {
	text: string;
	/** What was read, to show beside the lines. */
	picture: Blob;
	/** How sure the reader is, 0 to 100. */
	sure: number;
}

const base = () => new URL(__READER__, location.origin).href;

function drawn(p: Picture): HTMLCanvasElement {
	const canvas = document.createElement('canvas');
	canvas.width = p.width;
	canvas.height = p.height;
	canvas
		.getContext('2d')!
		.putImageData(new ImageData(new Uint8ClampedArray(p.data), p.width, p.height), 0, 0);
	return canvas;
}

const jpeg = (canvas: HTMLCanvasElement) =>
	new Promise<Blob>((done, fail) =>
		canvas.toBlob((b) => (b ? done(b) : fail(new Error('No picture'))), 'image/jpeg', 0.8)
	);

async function readCanvas(
	canvas: HTMLCanvasElement,
	progress: (share: number) => void
): Promise<{ lines: string[]; sure: number }> {
	const { createWorker, PSM } = await import('tesseract.js');
	// Without this, a reader that fails to start would leave the page waiting for ever.
	const worker = await new Promise<Awaited<ReturnType<typeof createWorker>>>((done, fail) => {
		createWorker('eng', LSTM_ONLY, {
			workerPath: `${base()}/worker.min.js`,
			corePath: base(),
			langPath: base(),
			workerBlobURL: false,
			cacheMethod: 'none',
			errorHandler: fail
		}).then(done, fail);
	});
	try {
		const words = async (p: Picture) => {
			const { data } = await worker.recognize(drawn(p), {}, { blocks: true });
			let line = 0;
			const out: Word[] = [];
			for (const b of data.blocks ?? [])
				for (const para of b.paragraphs)
					for (const l of para.lines) {
						for (const w of l.words)
							out.push({ text: w.text, ...w.bbox, line, sure: w.confidence });
						line++;
					}
			return { out, sure: data.confidence };
		};
		progress(0.2);
		const { width, height } = canvas;
		const page: Picture = {
			data: evenLight(
				canvas.getContext('2d')!.getImageData(0, 0, width, height).data,
				width,
				height
			),
			width,
			height
		};
		const first = await words(page);
		progress(0.4);
		const flat = level(page, tiltOf(onlyOnce(first.out)), ENLARGE);
		const second = await words(flat);
		progress(0.7);
		await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK });
		const lines: string[] = [];
		const found = blocks(second.out);
		for (const [i, block] of found.entries()) {
			lines.push(...blockLines((await words(cut(flat, block))).out, mend));
			progress(0.7 + (0.3 * (i + 1)) / found.length);
		}
		return { lines, sure: second.sure };
	} finally {
		await worker.terminate();
	}
}

async function readPhoto(photo: Blob, progress: (share: number) => void): Promise<ReadFile> {
	const bitmap = await createImageBitmap(photo);
	const scale = Math.min(1, LONG_SIDE / Math.max(bitmap.width, bitmap.height));
	const canvas = document.createElement('canvas');
	canvas.width = Math.round(bitmap.width * scale);
	canvas.height = Math.round(bitmap.height * scale);
	canvas
		.getContext('2d', { willReadFrequently: true })!
		.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
	bitmap.close();
	const { lines, sure } = await readCanvas(canvas, progress);
	return { text: lines.join('\n'), picture: await jpeg(canvas), sure };
}

async function readPdf(file: Blob, progress: (share: number) => void): Promise<ReadFile> {
	const pdfjs = (await import(
		/* @vite-ignore */ `${base()}/pdf.min.js`
	)) as typeof import('pdfjs-dist');
	pdfjs.GlobalWorkerOptions.workerSrc = `${base()}/pdf.worker.min.js`;
	const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
	const doc = await task.promise;
	try {
		const text: string[] = [];
		let picture: Blob | undefined;
		let sure = 100;
		const count = Math.min(doc.numPages, MAX_PAGES);
		for (let n = 1; n <= count; n++) {
			const page = await doc.getPage(n);
			const flat = page.getViewport({ scale: 1 });
			const viewport = page.getViewport({ scale: LONG_SIDE / Math.max(flat.width, flat.height) });
			const canvas = document.createElement('canvas');
			canvas.width = Math.round(viewport.width);
			canvas.height = Math.round(viewport.height);
			await page.render({ canvas, viewport }).promise;
			picture ??= await jpeg(canvas);
			const words = (await page.getTextContent()).items.flatMap((item, line): Word[] => {
				if (!('str' in item) || !item.str.trim()) return [];
				const [, , , , x, y] = item.transform as number[];
				const h = item.height || 10;
				return [
					{
						text: item.str.trim(),
						x0: x,
						x1: x + item.width,
						y0: flat.height - y - h,
						y1: flat.height - y,
						line
					}
				];
			});
			if (words.reduce((sum, w) => sum + w.text.replace(/\W/g, '').length, 0) >= SCANNED)
				text.push(...pageLines(words, mend));
			else {
				const scan = await readCanvas(canvas, (s) => progress((n - 1 + s) / count));
				text.push(...scan.lines);
				sure = Math.min(sure, scan.sure);
			}
			progress(n / count);
			page.cleanup();
		}
		return { text: text.join('\n'), picture: picture!, sure };
	} finally {
		await task.destroy();
	}
}

export function readFile(file: File, progress: (share: number) => void): Promise<ReadFile> {
	return file.type === 'application/pdf' || /\.pdf$/i.test(file.name)
		? readPdf(file, progress)
		: readPhoto(file, progress);
}
