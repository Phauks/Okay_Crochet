/** The patterns kept on this device. Every change is stored as it happens. */
import { newOnes, readCopy, writeCopy } from '#lib/core/library/copy.ts';
import type { Entry } from '#lib/core/library/entry.ts';
import { newSaved, readSaved, type SavedPattern } from '#lib/core/library/saved.ts';
import { run } from './db.ts';

class Library {
	#all = $state.raw<SavedPattern[]>([]);
	/** Set once the stored patterns are in. */
	ready = $state(false);
	/** Storing has failed, so what's on screen may not last. */
	failing = $state(false);
	#loading: Promise<void> | undefined;

	/** Newest used first. */
	readonly all = $derived(this.#all.toSorted((a, b) => b.opened - a.opened));

	load(): Promise<void> {
		this.#loading ??= (async () => {
			try {
				const stored = await run<unknown[]>('patterns', 'readonly', (s) => s.getAll());
				this.#all = stored.map(readSaved).filter((p) => p !== undefined);
			} catch (error) {
				console.error(error);
				this.failing = true;
			}
			this.ready = true;
		})();
		return this.#loading;
	}

	get(id: string): SavedPattern | undefined {
		return this.#all.find((p) => p.id === id);
	}

	async add(
		from: Pick<SavedPattern, 'text' | 'terms'> & Partial<SavedPattern>,
		picture?: Blob
	): Promise<SavedPattern> {
		const saved = newSaved(from, crypto.randomUUID(), Date.now());
		this.#all = [...this.#all, saved];
		await this.#store(saved, picture);
		// Asks the browser not to clear these when the device runs short of space.
		void navigator.storage?.persist?.();
		return saved;
	}

	change(id: string, now: Partial<SavedPattern>): void {
		const was = this.get(id);
		if (!was) return;
		const next = { ...was, ...now };
		this.#all = this.#all.map((p) => (p.id === id ? next : p));
		void this.#store(next);
	}

	/** The saved copy of one of the app's own patterns. */
	savedFrom(entry: string): SavedPattern | undefined {
		return this.#all.find((p) => p.from === entry);
	}

	/** Saves one of the app's own patterns, once. */
	async keep(entry: Entry, more: Partial<SavedPattern> = {}): Promise<SavedPattern> {
		await this.load();
		const had = this.savedFrom(entry.id);
		if (had) return had;
		return this.add({
			name: entry.name,
			text: entry.text ?? '',
			terms: entry.terms,
			groups: [...entry.groups],
			from: entry.id,
			...(entry.link && { link: entry.link.href }),
			...more
		});
	}

	/** The picture drawn of a finished piece, if it was drawn from these same words. */
	async drawn(id: string, of: string): Promise<Blob | undefined> {
		const got = await run<unknown>('pictures', 'readonly', (s) => s.get(drawnKey(id))).catch(
			() => undefined
		);
		const { of: was, blob } = (got ?? {}) as { of?: unknown; blob?: unknown };
		return was === of && blob instanceof Blob ? blob : undefined;
	}
	async keepDrawn(id: string, of: string, blob: Blob): Promise<void> {
		// It can always be drawn again, so a device with no room for it loses nothing.
		if (this.get(id))
			await run('pictures', 'readwrite', (s) => s.put({ of, blob }, drawnKey(id))).catch(() => {});
	}

	async remove(id: string): Promise<void> {
		await run('patterns', 'readwrite', (s) => s.delete(id));
		await run('pictures', 'readwrite', (s) => s.delete(id));
		await run('pictures', 'readwrite', (s) => s.delete(drawnKey(id)));
		this.#all = this.#all.filter((p) => p.id !== id);
	}

	async picture(id: string): Promise<Blob | undefined> {
		const got = await run<unknown>('pictures', 'readonly', (s) => s.get(id)).catch(() => undefined);
		return got instanceof Blob ? got : undefined;
	}

	/** Everything, as the text of one file. */
	async copy(): Promise<string> {
		const pictures: Record<string, string> = {};
		for (const { id } of this.#all) {
			const picture = await this.picture(id);
			if (picture) pictures[id] = await dataAddress(picture);
		}
		return writeCopy({ patterns: this.#all, pictures });
	}

	/** Brings in the patterns from a copy that aren't here. Gives how many, or undefined for another kind of file. */
	async bringIn(text: string): Promise<number | undefined> {
		const copy = readCopy(text);
		if (!copy) return undefined;
		const fresh = newOnes(this.#all, copy, () => crypto.randomUUID());
		for (const { pattern, picture } of fresh) {
			await this.#store(pattern, picture ? await (await fetch(picture)).blob() : undefined);
			this.#all = [...this.#all, pattern];
		}
		return fresh.length;
	}

	async #store(saved: SavedPattern, picture?: Blob): Promise<void> {
		try {
			if (picture) await run('pictures', 'readwrite', (s) => s.put(picture, saved.id));
			await run('patterns', 'readwrite', (s) => s.put(saved, saved.id));
			this.failing = false;
		} catch (error) {
			console.error(error);
			this.failing = true;
		}
	}
}

const drawnKey = (id: string) => `${id}/finished`;

const dataAddress = (blob: Blob) =>
	new Promise<string>((done, fail) => {
		const reader = new FileReader();
		reader.onload = () => done(reader.result as string);
		reader.onerror = () => fail(reader.error);
		reader.readAsDataURL(blob);
	});

export const library = new Library();
