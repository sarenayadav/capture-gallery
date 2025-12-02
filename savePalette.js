// Simple IndexedDB wrapper for storing palettes
const DB_NAME = "PaletteDB";
const STORE_NAME = "palettes";

function openDB() {
  return new Promise((resolve, reject) => {
    let req = indexedDB.open(DB_NAME, 1);

    req.onupgradeneeded = (e) => {
      let db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id", autoIncrement: true });
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function savePalette(palette) {
  let db = await openDB();
  return new Promise((resolve, reject) => {
    let tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).add(palette);
    tx.oncomplete = resolve;
    tx.onerror = reject;
  });
}

async function loadPalettes() {
  let db = await openDB();
  return new Promise((resolve, reject) => {
    let tx = db.transaction(STORE_NAME, "readonly");
    let req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = reject;
  });
}

async function clearPalettes() {
  let db = await openDB();
  return new Promise((resolve, reject) => {
    let tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).clear();
    tx.oncomplete = resolve;
    tx.onerror = reject;
  });
}
