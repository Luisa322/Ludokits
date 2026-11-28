import { OriginalVideoItem } from '../types/catalog';

const DB_NAME = 'ludokits_original_videos_db';
const DB_VERSION = 1;
const STORE_NAME = 'videos';

export interface StoredVideoRecord {
  id: string;
  item: OriginalVideoItem;
  videoBlob?: Blob;
  thumbnailBlob?: Blob;
}

function openVideoDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB no disponible en este navegador.'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error('Error abriendo la videoteca local.'));
  });
}

export async function getAllStoredVideos(): Promise<StoredVideoRecord[]> {
  try {
    const db = await openVideoDb();
    return await new Promise<StoredVideoRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const records = (req.result as StoredVideoRecord[]) ?? [];
        records.sort((a, b) => b.item.createdAt - a.item.createdAt);
        resolve(records);
      };
      req.onerror = () =>
        reject(req.error ?? new Error('Error leyendo videos guardados.'));
    });
  } catch {
    return [];
  }
}

export async function saveStoredVideo(
  record: StoredVideoRecord
): Promise<void> {
  const db = await openVideoDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(record);
    req.onsuccess = () => resolve();
    req.onerror = () =>
      reject(req.error ?? new Error('No se pudo guardar el video en este navegador.'));
  });
}

export async function deleteStoredVideo(id: string): Promise<void> {
  const db = await openVideoDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () =>
      reject(req.error ?? new Error('No se pudo eliminar el video.'));
  });
}
