/**
 * Cola local temporal en IndexedDB para fotografías pendientes de subida
 * cuando falla la conexión a internet. Se limpia automáticamente al confirmar la subida.
 */

const DB_NAME = 'aurevia_photo_live_queue_db';
const STORE_NAME = 'pending_photos';

export interface PendingOfflinePhoto {
  id: string;
  slug: string;
  participantName: string;
  caption: string;
  sha256: string;
  width: number;
  height: number;
  thumbWidth: number;
  thumbHeight: number;
  finalBlob: Blob;
  thumbBlob: Blob;
  createdAt: number;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB no disponible'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function enqueueOfflinePhoto(item: PendingOfflinePhoto): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Silencioso si el navegador bloquea IndexedDB (modo incógnito estricto)
  }
}

export async function listOfflinePhotos(slug: string): Promise<PendingOfflinePhoto[]> {
  try {
    const db = await openDb();
    const all = await new Promise<PendingOfflinePhoto[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve((req.result as PendingOfflinePhoto[]) ?? []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return all.filter((x) => x.slug === slug);
  } catch {
    return [];
  }
}

export async function removeOfflinePhoto(id: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore
  }
}
