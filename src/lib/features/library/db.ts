/** The device's own store: patterns as data, and the picture each was read from, by id. */
const NAME = 'okay-crochet';
type Store = 'patterns' | 'pictures';

let db: Promise<IDBDatabase> | undefined;
function open(): Promise<IDBDatabase> {
	db ??= new Promise((resolve, reject) => {
		const request = indexedDB.open(NAME, 1);
		request.onupgradeneeded = () => {
			request.result.createObjectStore('patterns');
			request.result.createObjectStore('pictures');
		};
		request.onsuccess = () => {
			// Another tab deleting or upgrading it: let it, and open it afresh next time.
			request.result.onversionchange = () => {
				request.result.close();
				db = undefined;
			};
			resolve(request.result);
		};
		request.onerror = () => {
			db = undefined;
			reject(request.error);
		};
	});
	return db;
}

/** Runs one request in its own transaction and gives its result once that is safely stored. */
export async function run<T>(
	store: Store,
	mode: IDBTransactionMode,
	act: (s: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
	const tx = (await open()).transaction(store, mode);
	const request = act(tx.objectStore(store));
	// Nothing more is coming, so it's stored even if the app is closed or reloaded this instant.
	tx.commit?.();
	return new Promise((resolve, reject) => {
		tx.oncomplete = () => resolve(request.result);
		tx.onerror = tx.onabort = () => reject(tx.error);
	});
}
