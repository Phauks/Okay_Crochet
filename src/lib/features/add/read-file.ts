/**
 * Reads a photo or PDF on the device: no AI, no upload, no cost. A photo is evened out, levelled,
 * split into its columns, and then each column is read on its own by Tesseract. A PDF that holds
 * real text gives it straight up; a scanned one is read like a photo.
 */
import { cut, evenLight, level, scaled, type Picture } from '#lib/core/reading/even-light.ts';
import { mend } from '#lib/core/crochet/mend.ts';
import {
	blockLines,
	blocks,
	onlyOnce,
	onThePage,
	pageLines,
	tiltOf,
	type Word
} from '#lib/core/reading/page-lines.ts';

/** Big enough to find the lines on. */
const LONG_SIDE = 2400;
/** Big enough to read the smallest print on, enlarged when the photo is smaller. */
const FULL_SIDE = 3360;
const LSTM_ONLY = 1;
/** Fewer letters than this on a PDF page means it's a scan. */
const SCANNED = 20;
const MAX_PAGES = 12;
/** Less sure than this about a page with no words of its own, beside pages that have them, and it's a drawing. */
const DRAWING = 70;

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

function shrunk(from: HTMLCanvasElement | ImageBitmap, longest: number): HTMLCanvasElement {
	const scale = Math.min(1, longest / Math.max(from.width, from.height));
	const canvas = document.createElement('canvas');
	canvas.width = Math.round(from.width * scale);
	canvas.height = Math.round(from.height * scale);
	const pen = canvas.getContext('2d', { willReadFrequently: true })!;
	pen.imageSmoothingQuality = 'high';
	pen.drawImage(from, 0, 0, canvas.width, canvas.height);
	return canvas;
}

function even(canvas: HTMLCanvasElement): Picture {
	const { width, height } = canvas;
	const { data } = canvas.getContext('2d')!.getImageData(0, 0, width, height);
	return { data: evenLight(data, width, height), width, height };
}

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
			return { out };
		};
		progress(0.2);
		const { width, height } = canvas;
		const small = shrunk(canvas, LONG_SIDE);
		const first = await words(even(small));
		progress(0.35);
		const tilt = scaled(tiltOf(onlyOnce(onThePage(first.out))), width / small.width);
		const flat = level(even(canvas), tilt, FULL_SIDE / Math.max(width, height));
		const second = await words(flat);
		progress(0.6);
		await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK });
		const lines: string[] = [];
		const found = blocks(onThePage(second.out));
		const sures: number[] = [];
		for (const [i, block] of found.entries()) {
			const { out } = await words(cut(flat, block));
			lines.push(...blockLines(out, mend));
			sures.push(...out.flatMap((w) => (/\w{2}/.test(w.text) ? [w.sure ?? 0] : [])));
			progress(0.6 + (0.4 * (i + 1)) / found.length);
		}
		return { lines, sure: sures.reduce((a, b) => a + b, 0) / Math.max(1, sures.length) };
	} finally {
		await worker.terminate();
	}
}

async function readPhoto(photo: Blob, progress: (share: number) => void): Promise<ReadFile> {
	const bitmap = await createImageBitmap(photo);
	const canvas = shrunk(bitmap, FULL_SIDE);
	bitmap.close();
	const { lines, sure } = await readCanvas(canvas, progress);
	return { text: lines.join('\n'), picture: await jpeg(shrunk(canvas, LONG_SIDE)), sure };
}

async function readPdf(file: Blob, progress: (share: number) => void): Promise<ReadFile> {
	const pdfjs = (await import(
		/* @vite-ignore */ `${base()}/pdf.min.js`
	)) as typeof import('pdfjs-dist');
	pdfjs.GlobalWorkerOptions.workerSrc = `${base()}/pdf.worker.min.js`;
	const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
	const doc = await task.promise;
	try {
		const pages: { lines: string[]; sure: number; scanned?: boolean }[] = [];
		let picture: Blob | undefined;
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
				pages.push({ lines: pageLines(words, mend), sure: 100 });
			else {
				const scan = await readCanvas(canvas, (s) => progress((n - 1 + s) / count));
				pages.push({ ...scan, scanned: true });
			}
			progress(n / count);
			page.cleanup();
		}
		const typed = pages.some((p) => !p.scanned);
		const read = pages.filter((p) => !(typed && p.scanned && p.sure < DRAWING));
		return {
			text: read.flatMap((p) => p.lines).join('\n'),
			picture: picture!,
			sure: Math.min(...read.map((p) => p.sure))
		};
	} finally {
		await task.destroy();
	}
}

/** Several photos of one pattern, such as the front and back of a sheet, read as one. */
export async function readFiles(
	files: readonly File[],
	progress: (share: number) => void
): Promise<ReadFile> {
	const read: ReadFile[] = [];
	for (const [i, file] of files.entries())
		read.push(await readFile(file, (s) => progress((i + s) / files.length)));
	if (read.length === 1) return read[0];
	const pages = await Promise.all(read.map((r) => createImageBitmap(r.picture)));
	const sheet = document.createElement('canvas');
	sheet.width = Math.max(...pages.map((p) => p.width));
	sheet.height = pages.reduce((sum, p) => sum + p.height, 0);
	const pen = sheet.getContext('2d')!;
	let y = 0;
	for (const p of pages) {
		pen.drawImage(p, 0, y);
		y += p.height;
		p.close();
	}
	return {
		text: read.map((r) => r.text).join('\n\n'),
		picture: await jpeg(sheet),
		sure: Math.min(...read.map((r) => r.sure))
	};
}

function readFile(file: File, progress: (share: number) => void): Promise<ReadFile> {
	return file.type === 'application/pdf' || /\.pdf$/i.test(file.name)
		? readPdf(file, progress)
		: readPhoto(file, progress);
}
