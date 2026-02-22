const DB_NAME = "zpm_identity_db";
const DB_VERSION = 2;
const STORE = "kv";

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function kvGet(key) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const store = tx.objectStore(STORE);
    const req = store.get(key);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function kvSet(key, value) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);
    const req = store.put(value, key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

function bytesToHex(bytes) {
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function fingerprintPublicKey(publicJwk) {
  const data = new TextEncoder().encode(JSON.stringify(publicJwk));
  const digest = await crypto.subtle.digest("SHA-256", data);
  return bytesToHex(new Uint8Array(digest)).slice(0, 16);
}

async function importSigningPair(saved) {
  const privateKey = await crypto.subtle.importKey(
    "jwk",
    saved.privateJwk,
    { name: "ECDSA", namedCurve: "P-256" },
    true,
    ["sign"]
  );
  const publicKey = await crypto.subtle.importKey(
    "jwk",
    saved.publicJwk,
    { name: "ECDSA", namedCurve: "P-256" },
    true,
    ["verify"]
  );
  return { privateKey, publicKey };
}

async function createSigningPair() {
  const pair = await crypto.subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" },
    true,
    ["sign", "verify"]
  );
  const privateJwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
  const publicJwk = await crypto.subtle.exportKey("jwk", pair.publicKey);
  const fingerprint = await fingerprintPublicKey(publicJwk);
  return { pair, privateJwk, publicJwk, fingerprint };
}

async function importEncryptionPair(saved) {
  const privateKey = await crypto.subtle.importKey(
    "jwk",
    saved.encPrivateJwk,
    { name: "ECDH", namedCurve: "P-256" },
    true,
    ["deriveBits", "deriveKey"]
  );
  const publicKey = await crypto.subtle.importKey(
    "jwk",
    saved.encPublicJwk,
    { name: "ECDH", namedCurve: "P-256" },
    true,
    []
  );
  return { privateKey, publicKey };
}

async function createEncryptionPair() {
  const pair = await crypto.subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    true,
    ["deriveBits", "deriveKey"]
  );
  const encPrivateJwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
  const encPublicJwk = await crypto.subtle.exportKey("jwk", pair.publicKey);
  return { pair, encPrivateJwk, encPublicJwk };
}

async function getOrCreateDeviceIdentity() {
  const saved = await kvGet("device_identity_v2");

  if (saved && saved.privateJwk && saved.publicJwk && saved.encPrivateJwk && saved.encPublicJwk) {
    const sign = await importSigningPair(saved);
    const enc = await importEncryptionPair(saved);
    return {
      privateKey: sign.privateKey,
      publicKey: sign.publicKey,
      publicJwk: saved.publicJwk,
      encPrivateKey: enc.privateKey,
      encPublicKey: enc.publicKey,
      encPublicJwk: saved.encPublicJwk,
      fingerprint: saved.fingerprint
    };
  }

  const signCreated = await createSigningPair();
  const encCreated = await createEncryptionPair();

  const savedPayload = {
    privateJwk: signCreated.privateJwk,
    publicJwk: signCreated.publicJwk,
    encPrivateJwk: encCreated.encPrivateJwk,
    encPublicJwk: encCreated.encPublicJwk,
    fingerprint: signCreated.fingerprint
  };

  await kvSet("device_identity_v2", savedPayload);

  return {
    privateKey: signCreated.pair.privateKey,
    publicKey: signCreated.pair.publicKey,
    publicJwk: signCreated.publicJwk,
    encPrivateKey: encCreated.pair.privateKey,
    encPublicKey: encCreated.pair.publicKey,
    encPublicJwk: encCreated.encPublicJwk,
    fingerprint: signCreated.fingerprint
  };
}

window.identityApi = { getOrCreateDeviceIdentity };
