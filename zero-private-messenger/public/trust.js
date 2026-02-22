const TRUST_DB = "zpm_trust_db";
const TRUST_VERSION = 1;
const TRUST_STORE = "trusted_peers";

function openTrustDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(TRUST_DB, TRUST_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(TRUST_STORE)) {
        db.createObjectStore(TRUST_STORE, { keyPath: "peerId" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function trustGet(peerId) {
  const db = await openTrustDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(TRUST_STORE, "readonly");
    const store = tx.objectStore(TRUST_STORE);
    const req = store.get(peerId);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

async function trustSet(peerId, encPublicJwk, extra = {}) {
  const db = await openTrustDb();
  const prev = await trustGet(peerId);
  return new Promise((resolve, reject) => {
    const tx = db.transaction(TRUST_STORE, "readwrite");
    const store = tx.objectStore(TRUST_STORE);
    const req = store.put({
      peerId,
      encPublicJwk,
      trustedAt: prev?.trustedAt || Date.now(),
      displayName: typeof extra.displayName === "string" ? extra.displayName : (prev?.displayName || ""),
      avatarDataUrl: typeof extra.avatarDataUrl === "string" ? extra.avatarDataUrl : (prev?.avatarDataUrl || ""),
      lastSeen: typeof extra.lastSeen === "number" ? extra.lastSeen : (prev?.lastSeen || 0)
    });
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

async function trustDelete(peerId) {
  const db = await openTrustDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(TRUST_STORE, "readwrite");
    const store = tx.objectStore(TRUST_STORE);
    const req = store.delete(peerId);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

async function trustList() {
  const db = await openTrustDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(TRUST_STORE, "readonly");
    const store = tx.objectStore(TRUST_STORE);
    const req = store.getAll();
    req.onsuccess = () => {
      const rows = req.result || [];
      rows.sort((a, b) => (b.trustedAt || 0) - (a.trustedAt || 0));
      resolve(rows);
    };
    req.onerror = () => reject(req.error);
  });
}

window.trustApi = { trustGet, trustSet, trustDelete, trustList };
