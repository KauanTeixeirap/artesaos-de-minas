import type { Artisan } from '../types/artisan';
import { cloneSeedArtisans } from '../data/seedArtisans';

const DB_NAME = 'artesaos-de-minas-db';
const DB_VERSION = 1;
const STORE_NAME = 'artisans';
const META_KEY = 'artesaos-de-minas-initialized-v1';
const FALLBACK_STORAGE_KEY = 'artesaos-de-minas-records-v1';

/**
 * Contract for pluggable persistence backends.
 * External hosts (such as Meta Spaces / Muse) can implement this interface
 * and register it via `setStorageAdapter(...)` or `window.__ARTESAOS_STORAGE__`.
 */
export interface ArtisanStorageAdapter {
  loadAll(): Promise<Artisan[]>;
  save(artisan: Artisan): Promise<void>;
  remove(id: string): Promise<void>;
  replaceAll(artisans: Artisan[]): Promise<void>;
}

declare global {
  interface Window {
    __ARTESAOS_STORAGE__?: ArtisanStorageAdapter;
  }
}

function isIndexedDBAvailable(): boolean {
  try {
    return typeof window !== 'undefined' && 'indexedDB' in window && window.indexedDB !== null;
  } catch {
    return false;
  }
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Falha ao abrir IndexedDB'));
  });
}

function readAllFromIDB(db: IDBDatabase): Promise<Artisan[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
    req.onerror = () => reject(req.error ?? new Error('Falha ao ler artesãos'));
  });
}

function putInIDB(db: IDBDatabase, artisan: Artisan): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(artisan);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Falha ao salvar artesã'));
  });
}

function deleteFromIDB(db: IDBDatabase, id: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Falha ao remover artesã'));
  });
}

function replaceAllInIDB(db: IDBDatabase, artisans: Artisan[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.clear();
    for (const artisan of artisans) {
      store.put(artisan);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Falha ao substituir lista'));
  });
}

function readFallback(): Artisan[] {
  try {
    const raw = window.localStorage.getItem(FALLBACK_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeFallback(artisans: Artisan[]): void {
  try {
    window.localStorage.setItem(FALLBACK_STORAGE_KEY, JSON.stringify(artisans));
  } catch {
    // Ignore storage quota errors in fallback mode
  }
}

function markInitialized(): void {
  try {
    window.localStorage.setItem(META_KEY, '1');
  } catch {
    // Ignore
  }
}

function isInitialized(): boolean {
  try {
    return window.localStorage.getItem(META_KEY) === '1';
  } catch {
    return false;
  }
}

function sanitizeArtisan(input: Partial<Artisan>): Artisan | null {
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  if (!name) return null;

  const now = new Date().toISOString();
  const status =
    input.status === 'conversado' || input.status === 'parceiro' ? input.status : 'novo';

  return {
    id:
      typeof input.id === 'string' && input.id.trim()
        ? input.id.trim()
        : `artisan-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name,
    city: typeof input.city === 'string' && input.city.trim() ? input.city.trim() : 'Tocantins, MG',
    phone: typeof input.phone === 'string' ? input.phone.trim() : '',
    address: typeof input.address === 'string' ? input.address.trim() : '',
    produces: typeof input.produces === 'string' ? input.produces.trim() : '',
    categories: Array.isArray(input.categories)
      ? input.categories.map((c) => String(c).trim()).filter(Boolean)
      : [],
    artisanPhoto: typeof input.artisanPhoto === 'string' ? input.artisanPhoto : undefined,
    piecePhotos: Array.isArray(input.piecePhotos)
      ? input.piecePhotos.filter((p): p is string => typeof p === 'string' && p.length > 0)
      : [],
    notes: typeof input.notes === 'string' ? input.notes.trim() : '',
    status,
    featured: Boolean(input.featured),
    instagram: typeof input.instagram === 'string' ? input.instagram.trim() : '',
    instagramProbavel: Boolean(input.instagramProbavel),
    createdAt: typeof input.createdAt === 'string' ? input.createdAt : now,
    updatedAt: typeof input.updatedAt === 'string' ? input.updatedAt : now,
  };
}

/**
 * Default adapter backed by IndexedDB with automatic localStorage fallback.
 * Seeds the 12 initial Tocantins, MG artisans on first run.
 */
export function createLocalStorageAdapter(): ArtisanStorageAdapter {
  return {
    async loadAll(): Promise<Artisan[]> {
      if (isIndexedDBAvailable()) {
        try {
          const db = await openDatabase();
          const existing = await readAllFromIDB(db);
          if (existing.length > 0) {
            markInitialized();
            db.close();
            return existing;
          }

          if (!isInitialized()) {
            const seed = cloneSeedArtisans();
            await replaceAllInIDB(db, seed);
            markInitialized();
            db.close();
            return seed;
          }

          db.close();
          return [];
        } catch {
          // Fallback to localStorage below
        }
      }

      const fallback = readFallback();
      if (fallback.length > 0) {
        markInitialized();
        return fallback;
      }

      if (!isInitialized()) {
        const seed = cloneSeedArtisans();
        writeFallback(seed);
        markInitialized();
        return seed;
      }

      return [];
    },

    async save(artisan: Artisan): Promise<void> {
      if (isIndexedDBAvailable()) {
        try {
          const db = await openDatabase();
          await putInIDB(db, artisan);
          markInitialized();
          db.close();
          return;
        } catch {
          // Fallback below
        }
      }

      const list = readFallback();
      const idx = list.findIndex((item) => item.id === artisan.id);
      if (idx >= 0) {
        list[idx] = artisan;
      } else {
        list.push(artisan);
      }
      writeFallback(list);
      markInitialized();
    },

    async remove(id: string): Promise<void> {
      if (isIndexedDBAvailable()) {
        try {
          const db = await openDatabase();
          await deleteFromIDB(db, id);
          markInitialized();
          db.close();
          return;
        } catch {
          // Fallback below
        }
      }

      const list = readFallback().filter((item) => item.id !== id);
      writeFallback(list);
      markInitialized();
    },

    async replaceAll(artisans: Artisan[]): Promise<void> {
      if (isIndexedDBAvailable()) {
        try {
          const db = await openDatabase();
          await replaceAllInIDB(db, artisans);
          markInitialized();
          db.close();
          return;
        } catch {
          // Fallback below
        }
      }

      writeFallback(artisans);
      markInitialized();
    },
  };
}

let customAdapter: ArtisanStorageAdapter | null = null;
const defaultAdapter = createLocalStorageAdapter();

/**
 * Registers a custom storage adapter (or resets to the default local adapter with `null`).
 */
export function setStorageAdapter(adapter: ArtisanStorageAdapter | null): void {
  customAdapter = adapter;
}

export function getActiveStorageAdapter(): ArtisanStorageAdapter {
  if (customAdapter) {
    return customAdapter;
  }
  if (typeof window !== 'undefined' && window.__ARTESAOS_STORAGE__) {
    return window.__ARTESAOS_STORAGE__;
  }
  return defaultAdapter;
}

export async function loadArtisans(): Promise<Artisan[]> {
  return getActiveStorageAdapter().loadAll();
}

export async function upsertArtisan(artisan: Artisan): Promise<void> {
  return getActiveStorageAdapter().save(artisan);
}

export async function deleteArtisan(id: string): Promise<void> {
  return getActiveStorageAdapter().remove(id);
}

export async function replaceAllArtisans(artisans: Artisan[]): Promise<void> {
  return getActiveStorageAdapter().replaceAll(artisans);
}

export function exportArtisansJson(artisans: Artisan[]): string {
  return JSON.stringify(
    {
      app: 'Artesãos de Minas',
      version: 1,
      exportedAt: new Date().toISOString(),
      artisans,
    },
    null,
    2,
  );
}

export function parseImportedArtisansJson(rawJson: string): Artisan[] {
  const parsed = JSON.parse(rawJson);
  const candidateList = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.artisans)
      ? parsed.artisans
      : null;

  if (!candidateList) {
    throw new Error('Formato de backup inválido. Esperado um arquivo JSON do Artesãos de Minas.');
  }

  const sanitized = candidateList
    .map((entry: Partial<Artisan>) => sanitizeArtisan(entry))
    .filter((entry: Artisan | null): entry is Artisan => entry !== null);

  if (sanitized.length === 0) {
    throw new Error('Nenhuma artesã válida encontrada no arquivo importado.');
  }

  return sanitized;
}
