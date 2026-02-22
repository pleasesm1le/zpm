const ACCOUNT_DB = "zpm_account_db";
const ACCOUNT_VERSION = 1;
const ACCOUNT_STORE = "profile";

function openAccountDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(ACCOUNT_DB, ACCOUNT_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(ACCOUNT_STORE)) db.createObjectStore(ACCOUNT_STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function accountGet(key) {
  const db = await openAccountDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(ACCOUNT_STORE, "readonly");
    const req = tx.objectStore(ACCOUNT_STORE).get(key);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

async function accountSet(key, value) {
  const db = await openAccountDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(ACCOUNT_STORE, "readwrite");
    const req = tx.objectStore(ACCOUNT_STORE).put(value, key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

function randomName() {
  return "User-" + Math.random().toString(36).slice(2, 7);
}

function randomAccountId() {
  return "acc_" + Math.random().toString(36).slice(2, 12);
}

async function getOrCreateProfile(deviceId) {
  let profile = await accountGet("profile_v1");
  if (!profile) {
    profile = {
      accountId: randomAccountId(),
      displayName: randomName(),
      avatarDataUrl: "",
      createdAt: Date.now(),
      deviceId
    };
    await accountSet("profile_v1", profile);
  } else {
    let changed = false;
    if (!profile.accountId) {
      profile.accountId = randomAccountId();
      changed = true;
    }
    if (typeof profile.avatarDataUrl !== "string") {
      profile.avatarDataUrl = "";
      changed = true;
    }
    if (changed) await accountSet("profile_v1", profile);
  }
  return profile;
}

async function updateDisplayName(nextName) {
  const profile = (await accountGet("profile_v1")) || {};
  const updated = {
    ...profile,
    accountId: profile.accountId || randomAccountId(),
    avatarDataUrl: typeof profile.avatarDataUrl === "string" ? profile.avatarDataUrl : "",
    displayName: (nextName || "").trim().slice(0, 32) || randomName()
  };
  await accountSet("profile_v1", updated);
  return updated;
}

async function updateAvatar(dataUrl) {
  const profile = (await accountGet("profile_v1")) || {};
  const updated = {
    ...profile,
    accountId: profile.accountId || randomAccountId(),
    avatarDataUrl: (dataUrl || "").slice(0, 400000)
  };
  await accountSet("profile_v1", updated);
  return updated;
}

window.accountApi = { getOrCreateProfile, updateDisplayName, updateAvatar };
