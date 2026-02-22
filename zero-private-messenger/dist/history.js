const HISTORY_DB = "zpm_history_db";
const HISTORY_VERSION = 1;
const HISTORY_STORE = "messages";

function openHistoryDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(HISTORY_DB, HISTORY_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(HISTORY_STORE)) {
        const store = db.createObjectStore(HISTORY_STORE, { keyPath: "id", autoIncrement: true });
        store.createIndex("chatKey", "chatKey", { unique: false });
        store.createIndex("createdAt", "createdAt", { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function historySave(entry) {
  const db = await openHistoryDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(HISTORY_STORE, "readwrite");
    const store = tx.objectStore(HISTORY_STORE);
    const req = store.add(entry);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

async function historyList(chatKey, limit = 100) {
  const db = await openHistoryDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(HISTORY_STORE, "readonly");
    const store = tx.objectStore(HISTORY_STORE);
    const index = store.index("chatKey");
    const req = index.getAll(chatKey);
    req.onsuccess = () => {
      const rows = req.result || [];
      rows.sort((a, b) => a.createdAt - b.createdAt);
      resolve(rows.slice(-limit));
    };
    req.onerror = () => reject(req.error);
  });
}

async function historyPatchByMsgId(chatKey, msgId, patch) {
  const db = await openHistoryDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(HISTORY_STORE, "readwrite");
    const store = tx.objectStore(HISTORY_STORE);
    const index = store.index("chatKey");
    const req = index.getAll(chatKey);
    req.onsuccess = () => {
      const rows = req.result || [];
      rows.forEach((row) => {
        if (row.msgId !== msgId) return;
        store.put({ ...row, ...patch, id: row.id });
      });
      resolve();
    };
    req.onerror = () => reject(req.error);
  });
}

async function historyDeleteByMsgIds(chatKey, msgIds) {
  const ids = new Set(msgIds || []);
  const db = await openHistoryDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(HISTORY_STORE, "readwrite");
    const store = tx.objectStore(HISTORY_STORE);
    const index = store.index("chatKey");
    const req = index.getAll(chatKey);
    req.onsuccess = () => {
      const rows = req.result || [];
      rows.forEach((row) => {
        if (!ids.has(row.msgId)) return;
        store.delete(row.id);
      });
      resolve();
    };
    req.onerror = () => reject(req.error);
  });
}

async function historyExists(chatKey, msgId) {
  const db = await openHistoryDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(HISTORY_STORE, "readonly");
    const store = tx.objectStore(HISTORY_STORE);
    const index = store.index("chatKey");
    const req = index.getAll(chatKey);
    req.onsuccess = () => {
      const rows = req.result || [];
      resolve(rows.some((row) => row.msgId === msgId));
    };
    req.onerror = () => reject(req.error);
  });
}

window.historyApi = {
  save: historySave,
  list: historyList,
  patchByMsgId: historyPatchByMsgId,
  deleteByMsgIds: historyDeleteByMsgIds,
  exists: historyExists
};
