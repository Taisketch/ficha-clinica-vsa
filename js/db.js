/**
 * Motor de almacenamiento local clínico basado en IndexedDB
 * con respaldo automático en memoria/localStorage si el navegador restringe IDB.
 */
window.ClinicalDB = (function () {
  const DB_NAME = 'FichaClinicaVSA_DB';
  const DB_VERSION = 1;
  const STORE_NAME = 'fichas';
  const FALLBACK_KEY = 'vsa_fichas_fallback_v1';

  let dbPromise = null;

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error('IndexedDB no disponible'));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('updatedAt', 'updatedAt', { unique: false });
          store.createIndex('rut', 'datosPersonales.rut', { unique: false });
        }
      };
      req.onsuccess = (e) => resolve(e.target.result);
      req.onerror = (e) => reject(e.target.error || new Error('Error abriendo IndexedDB'));
    });
    return dbPromise;
  }

  function readFallbackMap() {
    try {
      const raw = localStorage.getItem(FALLBACK_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  }

  function writeFallbackMap(map) {
    localStorage.setItem(FALLBACK_KEY, JSON.stringify(map));
  }

  async function getAllRecords() {
    try {
      const db = await openDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.getAll();
        req.onsuccess = () => {
          const list = Array.isArray(req.result) ? req.result : [];
          list.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
          resolve(list);
        };
        req.onerror = () => reject(req.error);
      });
    } catch (_) {
      const map = readFallbackMap();
      return Object.values(map).sort((a, b) =>
        (b.updatedAt || '').localeCompare(a.updatedAt || '')
      );
    }
  }

  async function getRecord(id) {
    try {
      const db = await openDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(id);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    } catch (_) {
      const map = readFallbackMap();
      return map[id] || null;
    }
  }

  async function saveRecord(record) {
    const now = new Date().toISOString();
    const toSave = {
      ...record,
      id: record.id || ('ficha_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7)),
      createdAt: record.createdAt || now,
      updatedAt: now
    };

    try {
      const db = await openDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(toSave);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (_) {
      const map = readFallbackMap();
      map[toSave.id] = toSave;
      writeFallbackMap(map);
    }
    return toSave;
  }

  async function deleteRecord(id) {
    try {
      const db = await openDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (_) {
      const map = readFallbackMap();
      delete map[id];
      writeFallbackMap(map);
    }
  }

  return {
    getAllRecords,
    getRecord,
    saveRecord,
    deleteRecord
  };
})();
