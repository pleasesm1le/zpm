const messagesEl = document.getElementById("messages");
const formEl = document.getElementById("chat-form");
const toInputEl = document.getElementById("to-input");
const inputEl = document.getElementById("message-input");
const attachInputEl = document.getElementById("attach-input");
const attachBtnEl = document.getElementById("attach-btn");
const recordBtnEl = document.getElementById("record-btn");
const attachChipEl = document.getElementById("attach-chip");
const attachChipTextEl = document.getElementById("attach-chip-text");
const attachCancelBtnEl = document.getElementById("attach-cancel-btn");
const draftMediaPreviewEl = document.getElementById("draft-media-preview");
const recordLiveEl = document.getElementById("record-live");
const recordTimerEl = document.getElementById("record-timer");
const recordModeLabelEl = document.getElementById("record-mode-label");
const circleRecBadgeEl = document.getElementById("circle-rec-badge");
const sendButtonEl = document.getElementById("send-btn") || formEl.querySelector("button");
const myIdLineEl = document.getElementById("my-id-line");
const pairCodeTextEl = document.getElementById("pair-code-text");
const trustedListEl = document.getElementById("trusted-list");
const sessionsListEl = document.getElementById("sessions-list");
const pairAddFormEl = document.getElementById("pair-add-form");
const pairAddInputEl = document.getElementById("pair-add-input");
const addContactBtnEl = document.getElementById("add-contact-btn");
const trustedSearchInputEl = document.getElementById("trusted-search-input");
const replyDraftEl = document.getElementById("reply-draft");
const replyDraftTextEl = document.getElementById("reply-draft-text");
const replyCancelBtnEl = document.getElementById("reply-cancel-btn");
const messageActionsEl = document.getElementById("message-actions");
const messageActionSheetEl = messageActionsEl ? messageActionsEl.querySelector(".action-sheet") : null;
const deleteActionsEl = document.getElementById("delete-actions");
const msgActionReplyEl = document.getElementById("msg-action-reply");
const msgActionCopyEl = document.getElementById("msg-action-copy");
const msgActionForwardEl = document.getElementById("msg-action-forward");
const msgActionEditEl = document.getElementById("msg-action-edit");
const msgActionSelectEl = document.getElementById("msg-action-select");
const msgActionDeleteEl = document.getElementById("msg-action-delete");
const msgActionCloseEl = document.getElementById("msg-action-close");
const actionMessagePreviewEl = document.getElementById("action-message-preview");
const deleteForAllBtnEl = document.getElementById("delete-for-all-btn");
const deleteForMeBtnEl = document.getElementById("delete-for-me-btn");
const deleteForPeerBtnEl = document.getElementById("delete-for-peer-btn");
const deleteCancelBtnEl = document.getElementById("delete-cancel-btn");
const bulkBarEl = document.getElementById("bulk-bar");
const bulkCountEl = document.getElementById("bulk-count");
const bulkDeleteBtnEl = document.getElementById("bulk-delete-btn");
const bulkCancelBtnEl = document.getElementById("bulk-cancel-btn");
const profileFormEl = document.getElementById("profile-form");
const nameInputEl = document.getElementById("name-input");
const profileLineEl = document.getElementById("profile-line");
const profileAvatarEl = document.getElementById("profile-avatar");
const avatarInputEl = document.getElementById("avatar-input");
const activeChatLineEl = document.getElementById("active-chat-line");
const peerAvatarEl = document.getElementById("peer-avatar");
const peerNameLineEl = document.getElementById("peer-name-line");
const peerPresenceDotEl = document.getElementById("peer-presence-dot");
const peerPresenceTextEl = document.getElementById("peer-presence-text");
const typingIndicatorEl = document.getElementById("typing-indicator");
const registerModalEl = document.getElementById("register-modal");
const registerFormEl = document.getElementById("register-form");
const registerNameInputEl = document.getElementById("register-name-input");

const settingsFormEl = document.getElementById("settings-form");
const themeSelectEl = document.getElementById("theme-select");
const accentInputEl = document.getElementById("accent-input");
const langSelectEl = document.getElementById("lang-select");
const glassSelectEl = document.getElementById("glass-select");

const mobilePanelsBtnEl = document.getElementById("mobile-panels-btn");
const mobileIslandEl = document.getElementById("mobile-island");
const mobileIslandHandleEl = document.getElementById("mobile-island-handle");
const tabChatsBtnEl = document.getElementById("tab-chats-btn");
const tabSettingsBtnEl = document.getElementById("tab-settings-btn");
const callAudioBtnEl = document.getElementById("call-audio-btn");
const callVideoBtnEl = document.getElementById("call-video-btn");
const callSpeakerBtnEl = document.getElementById("call-speaker-btn");

let socket = null;

const enc = new TextEncoder();
const dec = new TextDecoder();
const hasWebCrypto = Boolean(window.isSecureContext && crypto && crypto.subtle);
const isMobileViewport = window.matchMedia("(max-width: 960px)");

let myIdentity = null;
let myProfile = null;
let socketReady = false;
sendButtonEl.disabled = true;

const LAST_PEER_KEY = "zpm_last_peer_v1";
const PENDING_TRUST_KEY = "zpm_pending_trust_v1";
const SETTINGS_KEY = "zpm_settings_v1";
const MOBILE_ISLAND_POS_KEY = "zpm_mobile_island_pos_v1";
const OUTBOX_KEY = "zpm_outbox_v1";

const peerPublicKeyMap = new Map();
const peerPresenceMap = new Map();
const trustedMetaMap = new Map();
const pendingTrustIds = new Set();
const onlineSessions = new Map();
const msgIndex = new Map();
let currentChatId = "";
let announceTimer = null;
let historyRows = [];
let lastIncomingByPeer = new Map();
const peerTypingUntil = new Map();
let typingSendTimer = null;
let typingUiTimer = null;
let presenceUiTimer = null;
let trustedFilterText = "";
let actionTargetMsgId = "";
let replyDraft = null;
let draftAttachment = null;
let recordMode = "voice";
let mediaRecorder = null;
let mediaStream = null;
let mediaChunks = [];
let recordTapTimer = null;
let lastRecordTapAt = 0;
let recordStartedAt = 0;
let recordTimerInt = null;
let selectionMode = false;
const selectedMsgIds = new Set();
const lastTapByMsg = new Map();
let focusedBubbleEl = null;
const outboxByMsgId = new Map();
let outboxTimer = null;
let callController = null;
let reconnectTimer = null;
let reconnectAttempt = 0;
let bootstrapped = false;
let reconnecting = false;

const PEER_ONLINE_MS = 15000;
const MAX_WS_RECONNECT_DELAY_MS = 10000;

const i18n = {
  en: {
    registerTitle: "Create Local Account",
    registerSubtitle: "This name stays on your device and can be changed later.",
    start: "Start",
    tabChats: "Chats",
    tabSettings: "Settings",
    panelNote: "Private by default. No trackers. Device-owned keys.",
    localAccount: "Local Account",
    pairCode: "Pair Code",
    settings: "Settings",
    sessions: "Open Sessions",
    trusted: "Trusted Contacts",
    addContact: "Add Contact",
    secureChat: "Secure Chat",
    panels: "Panels",
    send: "Send",
    phDisplayName: "Display name",
    phRegisterName: "Your name",
    phMessage: "Type an encrypted message...",
    phPairAdd: "Paste Pair Code (ZPM1:...) or 16-symbol Device ID...",
    phTrustedSearch: "Find by name or ID...",
    actReply: "Reply",
    actCopy: "Copy",
    actForward: "Forward",
    actEdit: "Edit",
    actSelect: "Select",
    actDelete: "Delete",
    actClose: "Close",
    delAll: "Delete for everyone",
    delMe: "Delete only for me",
    delPeer: "Delete only for contact",
    cancel: "Cancel",
    theme: "Theme",
    accent: "Accent",
    language: "Language",
    glass: "Glass",
    saveSettings: "Save Settings",
    activeChatNone: "Active chat: none",
    namePrefix: "Name",
    audioCall: "Audio Call",
    videoCall: "Video Call",
    incomingCall: "Incoming call",
    callEnded: "Call ended",
    connecting: "Connecting...",
    reconnecting: "Reconnecting...",
    inCall: "In call",
    accept: "Accept",
    decline: "Decline",
    close: "Close",
    retry: "Retry",
    speaker: "Speaker",
    statsTitle: "WebRTC stats",
    audioMode: "Audio",
    videoMode: "Video"
  },
  ru: {
    registerTitle: "Создать локальный аккаунт",
    registerSubtitle: "Это имя хранится только на вашем устройстве, его можно менять.",
    start: "Начать",
    tabChats: "Чаты",
    tabSettings: "Настройки",
    panelNote: "Приватность по умолчанию. Без трекеров. Ключи у владельца.",
    localAccount: "Локальный аккаунт",
    pairCode: "Код пары",
    settings: "Настройки",
    sessions: "Открытые сессии",
    trusted: "Доверенные контакты",
    addContact: "Добавить контакт",
    secureChat: "Безопасный чат",
    panels: "Панели",
    send: "Отправить",
    phDisplayName: "Имя профиля",
    phRegisterName: "Ваше имя",
    phMessage: "Введите зашифрованное сообщение...",
    phPairAdd: "Вставьте код пары (ZPM1:...) или 16-символьный Device ID...",
    phTrustedSearch: "Поиск по имени или ID...",
    actReply: "Ответить",
    actCopy: "Копировать",
    actForward: "Переслать",
    actEdit: "Изменить",
    actSelect: "Выбрать",
    actDelete: "Удалить",
    actClose: "Закрыть",
    delAll: "Удалить у всех",
    delMe: "Удалить только у себя",
    delPeer: "Удалить только у контакта",
    cancel: "Отмена",
    theme: "Тема",
    accent: "Цвет",
    language: "Язык",
    glass: "Стекло",
    saveSettings: "Сохранить настройки",
    activeChatNone: "Активный чат: нет",
    namePrefix: "Имя",
    audioCall: "Аудиозвонок",
    videoCall: "Видеозвонок",
    incomingCall: "Входящий звонок",
    callEnded: "Звонок завершен",
    connecting: "Подключение...",
    reconnecting: "Переподключение...",
    inCall: "В звонке",
    accept: "Принять",
    decline: "Отклонить",
    close: "Закрыть",
    retry: "Повторить",
    speaker: "Динамик",
    statsTitle: "Статистика WebRTC",
    audioMode: "Аудио",
    videoMode: "Видео"
  }
};

let settings = loadSettings();
applyGlassOverrideFromUrl();
applySettings();
renderText();
applyMobileHardLayoutFixes();
loadOutbox();
startOutboxLoop();
connectSocket();

function applyMobileHardLayoutFixes() {
  if (addContactBtnEl) {
    addContactBtnEl.style.width = "auto";
    addContactBtnEl.style.minWidth = "0";
    addContactBtnEl.style.height = "34px";
    addContactBtnEl.style.padding = "0 11px";
    addContactBtnEl.style.display = "inline-flex";
    addContactBtnEl.style.alignItems = "center";
    addContactBtnEl.style.justifyContent = "center";
    addContactBtnEl.style.lineHeight = "1";
    addContactBtnEl.style.whiteSpace = "nowrap";
    addContactBtnEl.style.flex = "0 0 auto";
  }
  if (mobileIslandEl) {
    mobileIslandEl.style.transform = "translateX(-50%)";
    mobileIslandEl.style.left = "50%";
    mobileIslandEl.style.bottom = "calc(env(safe-area-inset-bottom, 0px) + 10px)";
  }
}

function getSignalingUrl() {
  const params = new URLSearchParams(location.search);
  const q = (params.get("ws") || "").trim();
  if (q) return q;

  const cfg = window.__ZPM_CONFIG__ || {};
  const configured = String(cfg.signalingUrl || "").trim();
  if (configured) {
    if (configured.startsWith("ws://") || configured.startsWith("wss://")) return configured;
    if (configured.startsWith("http://")) return configured.replace(/^http:\/\//, "ws://");
    if (configured.startsWith("https://")) return configured.replace(/^https:\/\//, "wss://");
  }

  const protocol = location.protocol === "https:" ? "wss" : "ws";
  return `${protocol}://${location.host}`;
}

function scheduleReconnect() {
  if (reconnectTimer) return;
  reconnecting = true;
  const delay = Math.min(MAX_WS_RECONNECT_DELAY_MS, 1000 * Math.pow(2, Math.min(reconnectAttempt, 4)));
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    reconnectAttempt += 1;
    connectSocket();
  }, delay);
}

function connectSocket() {
  if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) return;
  const url = getSignalingUrl();
  socket = new WebSocket(url);
  socket.addEventListener("open", onSocketOpen);
  socket.addEventListener("close", onSocketClose);
  socket.addEventListener("error", onSocketError);
  socket.addEventListener("message", onSocketMessage);
}

function applyGlassOverrideFromUrl() {
  try {
    const mode = (new URLSearchParams(window.location.search).get("glass") || "").toLowerCase();
    if (!mode) return;
    if (mode === "on" || mode === "off" || mode === "iphone") {
      settings.glass = mode;
      saveSettings();
    }
  } catch {}
}

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { theme: "auto", accent: "#0a84ff", lang: "ru", glass: "on" };
    const parsed = JSON.parse(raw);
    return {
      theme: ["auto", "light", "dark"].includes(parsed.theme) ? parsed.theme : "auto",
      accent: /^#[0-9a-fA-F]{6}$/.test(parsed.accent || "") ? parsed.accent : "#0a84ff",
      lang: ["en", "ru"].includes(parsed.lang) ? parsed.lang : "ru",
      glass: ["off", "on", "iphone"].includes(parsed.glass) ? parsed.glass : "on"
    };
  } catch {
    return { theme: "auto", accent: "#0a84ff", lang: "ru", glass: "on" };
  }
}

function saveSettings() {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

function darkenHex(hex, factor = 0.85) {
  const v = hex.replace("#", "");
  const r = Math.max(0, Math.floor(parseInt(v.slice(0, 2), 16) * factor));
  const g = Math.max(0, Math.floor(parseInt(v.slice(2, 4), 16) * factor));
  const b = Math.max(0, Math.floor(parseInt(v.slice(4, 6), 16) * factor));
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b
    .toString(16)
    .padStart(2, "0")}`;
}

function applySettings() {
  const root = document.documentElement;
  root.style.setProperty("--accent", settings.accent);
  root.style.setProperty("--accent-press", darkenHex(settings.accent, 0.82));

  if (settings.theme === "auto") {
    root.removeAttribute("data-theme");
  } else {
    root.setAttribute("data-theme", settings.theme);
  }

  if (themeSelectEl) themeSelectEl.value = settings.theme;
  if (accentInputEl) accentInputEl.value = settings.accent;
  if (langSelectEl) langSelectEl.value = settings.lang;
  if (glassSelectEl) glassSelectEl.value = settings.glass;

  if (settings.glass === "off") root.setAttribute("data-glass", "off");
  else if (settings.glass === "iphone") root.setAttribute("data-glass", "iphone");
  else root.setAttribute("data-glass", "on");
}

function t(key) {
  return (i18n[settings.lang] && i18n[settings.lang][key]) || i18n.en[key] || key;
}

function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

function renderText() {
  setText("register-title", t("registerTitle"));
  setText("register-subtitle", t("registerSubtitle"));
  setText("register-start-btn", t("start"));
  setText("tab-chats-btn", t("tabChats"));
  setText("tab-settings-btn", t("tabSettings"));
  setText("panel-note", t("panelNote"));
  setText("local-account-title", t("localAccount"));
  setText("pair-code-title", t("pairCode"));
  setText("settings-title", t("settings"));
  setText("sessions-title", t("sessions"));
  setText("trusted-title", t("trusted"));
  setText("add-contact-btn", t("addContact"));
  setText("secure-chat-title", t("secureChat"));
  setText("mobile-panels-btn", t("panels"));
  setText("send-btn", t("send"));
  setText("theme-label", t("theme"));
  setText("accent-label", t("accent"));
  setText("lang-label", t("language"));
  setText("glass-label", t("glass"));
  setText("settings-save-btn", t("saveSettings"));
  setText("msg-action-reply", t("actReply"));
  setText("msg-action-copy", t("actCopy"));
  setText("msg-action-forward", t("actForward"));
  setText("msg-action-edit", t("actEdit"));
  setText("msg-action-select", t("actSelect"));
  setText("msg-action-delete", t("actDelete"));
  setText("msg-action-close", t("actClose"));
  setText("delete-for-all-btn", t("delAll"));
  setText("delete-for-me-btn", t("delMe"));
  setText("delete-for-peer-btn", t("delPeer"));
  setText("delete-cancel-btn", t("cancel"));
  setText("bulk-cancel-btn", t("cancel"));
  setText("call-accept-btn", t("accept"));
  setText("call-decline-btn", t("decline"));
  setText("call-ended-close-btn", t("close"));
  setText("call-retry-btn", t("retry"));
  setText("call-incoming-label", t("incomingCall"));
  setText("call-ended-label", t("callEnded"));
  setText("call-stats-title", t("statsTitle"));

  if (nameInputEl) nameInputEl.placeholder = t("phDisplayName");
  if (registerNameInputEl) registerNameInputEl.placeholder = t("phRegisterName");
  if (inputEl) inputEl.placeholder = t("phMessage");
  if (pairAddInputEl) pairAddInputEl.placeholder = t("phPairAdd");
  if (trustedSearchInputEl) trustedSearchInputEl.placeholder = t("phTrustedSearch");
  if (callAudioBtnEl) callAudioBtnEl.title = t("audioCall");
  if (callAudioBtnEl) callAudioBtnEl.setAttribute("aria-label", t("audioCall"));
  if (callVideoBtnEl) callVideoBtnEl.title = t("videoCall");
  if (callVideoBtnEl) callVideoBtnEl.setAttribute("aria-label", t("videoCall"));
  if (callSpeakerBtnEl) callSpeakerBtnEl.title = t("speaker");
  if (callSpeakerBtnEl) callSpeakerBtnEl.setAttribute("aria-label", t("speaker"));

  if (!normalizeDeviceId(toInputEl?.value || "")) {
    renderActiveChat("");
  }
}

function setMobileView(view) {
  document.body.classList.remove("mobile-view-settings", "mobile-view-chats");
  document.body.classList.add(view === "chats" ? "mobile-view-chats" : "mobile-view-settings");
  if (tabSettingsBtnEl) tabSettingsBtnEl.classList.toggle("active", view !== "chats");
  if (tabChatsBtnEl) tabChatsBtnEl.classList.toggle("active", view === "chats");
}

function openMobileChat() {
  if (!isMobileViewport.matches) return;
  document.body.classList.add("mobile-chat-open");
}

function closeMobileChat() {
  document.body.classList.remove("mobile-chat-open");
}

function initMobileIslandDrag() {
  // Keep island fixed at the bottom for predictable mobile navigation.
  if (!mobileIslandEl) return;
  localStorage.removeItem(MOBILE_ISLAND_POS_KEY);
  mobileIslandEl.dataset.tx = "0";
  mobileIslandEl.dataset.ty = "0";
  mobileIslandEl.style.transform = "translateX(-50%)";
}

function toBase64(bytes) {
  let binary = "";
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary);
}

function fromBase64(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function normalizeDeviceId(value) {
  return (value || "").toLowerCase().replace(/[^a-f0-9]/g, "");
}

function extractDeviceId(raw) {
  const match = (raw || "").match(/[a-fA-F0-9]{16}/);
  return match ? match[0].toLowerCase() : "";
}

function normalizePairCode(raw) {
  return (raw || "")
    .trim()
    .replace(/^`+|`+$/g, "")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'");
}

function chatKeyFor(a, b) {
  return [a, b].sort().join(":");
}

function createMsgId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return `m_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function messageStatusDots(status) {
  if (status === "replied") return "↩•••";
  if (status === "read") return "•••";
  if (status === "delivered") return "••";
  return "•";
}

function statusRank(status) {
  if (status === "replied") return 4;
  if (status === "read") return 3;
  if (status === "delivered") return 2;
  return 1;
}

function initials(name) {
  const txt = (name || "").trim();
  if (!txt) return "U";
  const parts = txt.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return `${parts[0][0] || ""}${parts[1][0] || ""}`.toUpperCase();
}

function avatarFallbackDataUrl(label) {
  const safe = initials(label).replace(/[^A-Z0-9]/gi, "").slice(0, 2) || "U";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="100%" height="100%" fill="#64748b"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-size="36" font-family="Arial">${safe}</text></svg>`;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
}

function setAvatarImg(el, dataUrl, label) {
  if (!el) return;
  el.src = dataUrl || avatarFallbackDataUrl(label);
}

function isPeerOnline(peerId) {
  if (!peerId) return false;
  const p = peerPresenceMap.get(peerId);
  if (!p || !p.lastSeen) return false;
  return Date.now() - p.lastSeen < PEER_ONLINE_MS;
}

function isPeerTyping(peerId) {
  const until = peerTypingUntil.get(peerId) || 0;
  return until > Date.now();
}

function updatePeerHeader() {
  const peerId = normalizeDeviceId(currentChatId || "");
  if (!peerId) {
    if (peerNameLineEl) peerNameLineEl.textContent = settings.lang === "ru" ? "Нет активного чата" : "No active chat";
    if (peerPresenceTextEl) peerPresenceTextEl.textContent = settings.lang === "ru" ? "не в сети" : "offline";
    if (peerPresenceDotEl) peerPresenceDotEl.className = "presence-dot offline";
    if (typingIndicatorEl) typingIndicatorEl.classList.add("hidden");
    setAvatarImg(peerAvatarEl, "", "");
    return;
  }

  const presence = peerPresenceMap.get(peerId) || {};
  const trusted = trustedMetaMap.get(peerId) || {};
  const peerName = trusted.displayName || presence.displayName || peerId;
  const online = isPeerOnline(peerId);
  const typing = isPeerTyping(peerId);

  if (peerNameLineEl) peerNameLineEl.textContent = peerName;
  if (peerPresenceTextEl) {
    if (typing) {
      peerPresenceTextEl.textContent = settings.lang === "ru" ? "печатает..." : "typing...";
    } else {
      peerPresenceTextEl.textContent = online
        ? settings.lang === "ru" ? "в сети" : "online"
        : settings.lang === "ru" ? "не в сети" : "offline";
    }
  }
  if (peerPresenceDotEl) peerPresenceDotEl.className = `presence-dot ${online ? "online" : "offline"}`;
  if (typingIndicatorEl) typingIndicatorEl.classList.toggle("hidden", !typing);
  setAvatarImg(peerAvatarEl, trusted.avatarDataUrl || presence.avatarDataUrl || "", peerName);
}

function markPeerPresence(peerId, meta = {}) {
  if (!peerId || peerId.length !== 16) return;
  const prev = peerPresenceMap.get(peerId) || {};
  peerPresenceMap.set(peerId, {
    displayName: meta.displayName || prev.displayName || "",
    avatarDataUrl: meta.avatarDataUrl || prev.avatarDataUrl || "",
    lastSeen: Date.now()
  });
}

function renderActiveChat(peerId) {
  if (!activeChatLineEl) return;
  activeChatLineEl.textContent = peerId ? `${t("secureChat")}: ${peerId}` : t("activeChatNone");
  updatePeerHeader();
  if (callController) callController.setHeaderButtonsEnabled(Boolean(peerId));
}

function addSystemMessage(text) {
  const p = document.createElement("p");
  p.className = "message";
  p.textContent = text;
  messagesEl.appendChild(p);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function getChatKey(peerId = currentChatId) {
  if (!myIdentity || !peerId) return "";
  return chatKeyFor(myIdentity.fingerprint, peerId);
}

function summarizeText(text = "", max = 78) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1)}…`;
}

function rowByMsgId(msgId) {
  return historyRows.find((r) => r.msgId === msgId) || null;
}

function setReplyDraftByRow(row) {
  if (!row) return;
  replyDraft = {
    msgId: row.msgId,
    preview: summarizeText(row.text || "")
  };
  if (replyDraftEl) replyDraftEl.classList.remove("hidden");
  if (replyDraftTextEl) replyDraftTextEl.textContent = replyDraft.preview;
}

function clearReplyDraft() {
  replyDraft = null;
  if (replyDraftEl) replyDraftEl.classList.add("hidden");
  if (replyDraftTextEl) replyDraftTextEl.textContent = "";
}

function renderAttachChip() {
  if (!attachChipEl || !attachChipTextEl) return;
  if (!draftAttachment) {
    attachChipEl.classList.add("hidden");
    attachChipTextEl.textContent = "";
    return;
  }
  attachChipEl.classList.remove("hidden");
  const kind = draftAttachment.mime.startsWith("video/")
    ? "video"
    : draftAttachment.mime.startsWith("audio/")
      ? "voice"
      : "photo";
  attachChipTextEl.textContent = `${kind}: ${draftAttachment.name}`;
}

function clearDraftAttachment() {
  draftAttachment = null;
  if (attachInputEl) attachInputEl.value = "";
  if (draftMediaPreviewEl) {
    draftMediaPreviewEl.innerHTML = "";
    draftMediaPreviewEl.classList.add("hidden");
  }
  renderAttachChip();
}

function renderDraftMediaPreview() {
  if (!draftMediaPreviewEl) return;
  draftMediaPreviewEl.innerHTML = "";
  if (!draftAttachment || !draftAttachment.dataUrl) {
    draftMediaPreviewEl.classList.add("hidden");
    return;
  }
  let el = null;
  if ((draftAttachment.mime || "").startsWith("audio/")) {
    el = document.createElement("audio");
    el.className = "message-media audio";
    el.controls = true;
    el.src = draftAttachment.dataUrl;
  } else if ((draftAttachment.mime || "").startsWith("video/")) {
    el = document.createElement("video");
    el.className = "message-media";
    if (draftAttachment.kind === "circle") el.classList.add("circle");
    el.controls = true;
    el.playsInline = true;
    el.src = draftAttachment.dataUrl;
  } else if ((draftAttachment.mime || "").startsWith("image/")) {
    el = document.createElement("img");
    el.className = "message-media";
    el.src = draftAttachment.dataUrl;
    el.alt = draftAttachment.name || "image";
  }
  if (!el) {
    draftMediaPreviewEl.classList.add("hidden");
    return;
  }
  draftMediaPreviewEl.appendChild(el);
  draftMediaPreviewEl.classList.remove("hidden");
}

function updateRecordingLiveUi() {
  const active = Boolean(mediaRecorder && mediaRecorder.state === "recording");
  if (recordLiveEl) recordLiveEl.classList.toggle("hidden", !active);
  if (circleRecBadgeEl) {
    circleRecBadgeEl.classList.toggle("hidden", !(active && recordMode === "circle"));
  }
  if (recordModeLabelEl) {
    recordModeLabelEl.textContent = recordMode === "circle" ? "circle REC" : "voice REC";
  }

  if (!active) {
    if (recordTimerInt) {
      clearInterval(recordTimerInt);
      recordTimerInt = null;
    }
    if (recordTimerEl) recordTimerEl.textContent = "00:00";
    return;
  }

  if (recordTimerEl) recordTimerEl.textContent = "00:00";
  if (recordTimerInt) clearInterval(recordTimerInt);
  recordTimerInt = setInterval(() => {
    if (!recordTimerEl) return;
    const sec = Math.max(0, Math.floor((Date.now() - recordStartedAt) / 1000));
    const mm = String(Math.floor(sec / 60)).padStart(2, "0");
    const ss = String(sec % 60).padStart(2, "0");
    recordTimerEl.textContent = `${mm}:${ss}`;
  }, 250);
}

function updateRecordButton() {
  if (!recordBtnEl) return;
  if (mediaRecorder && mediaRecorder.state === "recording") {
    recordBtnEl.textContent = "⏹";
    recordBtnEl.classList.add("recording");
    return;
  }
  recordBtnEl.classList.remove("recording");
  recordBtnEl.textContent = recordMode === "voice" ? "🎙" : "⭕";
}

function pickMime(candidates) {
  for (const m of candidates) {
    if (window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) return m;
  }
  return "";
}

function stopMediaTracks() {
  if (!mediaStream) return;
  mediaStream.getTracks().forEach((t) => t.stop());
  mediaStream = null;
}

function setSelectionMode(on) {
  selectionMode = Boolean(on);
  if (!selectionMode) selectedMsgIds.clear();
  if (bulkBarEl) bulkBarEl.classList.toggle("hidden", !selectionMode);
  if (bulkCountEl) bulkCountEl.textContent = `${selectedMsgIds.size} selected`;
  renderMessages();
}

function toggleSelectedMsg(msgId) {
  if (!msgId) return;
  if (selectedMsgIds.has(msgId)) selectedMsgIds.delete(msgId);
  else selectedMsgIds.add(msgId);
  if (!selectedMsgIds.size) setSelectionMode(false);
  else {
    if (bulkCountEl) bulkCountEl.textContent = `${selectedMsgIds.size} selected`;
    renderMessages();
  }
}

function openActions(row, anchorEl = null) {
  if (!row || !messageActionsEl) return;
  actionTargetMsgId = row.msgId;
  if (actionMessagePreviewEl) actionMessagePreviewEl.textContent = summarizeText(row.text || "");
  if (focusedBubbleEl) focusedBubbleEl.classList.remove("message-focus");
  focusedBubbleEl = anchorEl;
  if (focusedBubbleEl) {
    focusedBubbleEl.classList.add("message-focus");
    focusedBubbleEl.scrollIntoView({ block: "center", behavior: "smooth" });
  }

  if (messageActionSheetEl && anchorEl) {
    const rect = anchorEl.getBoundingClientRect();
    const width = Math.max(260, Math.min(360, rect.width + 48));
    const left = Math.max(12, Math.min(window.innerWidth - width - 12, rect.left + rect.width / 2 - width / 2));
    const top = rect.bottom + 10;
    messageActionSheetEl.style.position = "fixed";
    messageActionSheetEl.style.left = `${left}px`;
    messageActionSheetEl.style.top = `${top}px`;
    messageActionSheetEl.style.width = `${width}px`;
    messageActionSheetEl.style.maxHeight = `${Math.max(180, window.innerHeight - top - 12)}px`;
    messageActionSheetEl.style.overflowY = "auto";
    messageActionSheetEl.style.margin = "0";
    messageActionSheetEl.style.transform = "translateY(0)";
  }
  messageActionsEl.classList.remove("hidden");
  if (msgActionEditEl) {
    msgActionEditEl.disabled = row.direction !== "out" || row.deleted;
  }
}

function closeActions() {
  actionTargetMsgId = "";
  if (focusedBubbleEl) {
    focusedBubbleEl.classList.remove("message-focus");
    focusedBubbleEl = null;
  }
  if (messageActionSheetEl) {
    messageActionSheetEl.style.position = "";
    messageActionSheetEl.style.left = "";
    messageActionSheetEl.style.top = "";
    messageActionSheetEl.style.width = "";
    messageActionSheetEl.style.maxHeight = "";
    messageActionSheetEl.style.overflowY = "";
    messageActionSheetEl.style.margin = "";
    messageActionSheetEl.style.transform = "";
  }
  if (messageActionsEl) messageActionsEl.classList.add("hidden");
}

function openDeleteActions() {
  if (deleteActionsEl) deleteActionsEl.classList.remove("hidden");
}

function closeDeleteActions() {
  if (deleteActionsEl) deleteActionsEl.classList.add("hidden");
}

function renderMessages() {
  messagesEl.innerHTML = "";
  const replyMap = new Map();
  historyRows.forEach((row) => replyMap.set(row.msgId, row));
  historyRows.forEach((row) => {
    const wrap = document.createElement("div");
    wrap.className = `message-row ${row.direction === "out" ? "out" : "in"}`;

    const bubble = document.createElement("div");
    bubble.className = `message-bubble ${row.direction === "out" ? "out" : "in"}`;
    if (selectedMsgIds.has(row.msgId)) bubble.classList.add("message-selected");

    if (row.replyTo) {
      const reply = document.createElement("div");
      reply.className = "message-reply";
      const source = replyMap.get(row.replyTo);
      const preview = row.replyPreview || source?.text || "";
      reply.textContent = `↩ ${summarizeText(preview)}`;
      bubble.appendChild(reply);
    }

    const text = document.createElement("div");
    text.className = "message-text";
    text.textContent = row.text;
    if (row.attachment && row.attachment.dataUrl) {
      if ((row.attachment.mime || "").startsWith("image/")) {
        const img = document.createElement("img");
        img.className = "message-media";
        img.src = row.attachment.dataUrl;
        img.alt = row.attachment.name || "image";
        bubble.appendChild(img);
      } else if ((row.attachment.mime || "").startsWith("video/")) {
        const video = document.createElement("video");
        video.className = "message-media";
        if (row.attachment.kind === "circle") video.classList.add("circle");
        video.src = row.attachment.dataUrl;
        video.controls = true;
        video.playsInline = true;
        bubble.appendChild(video);
      } else if ((row.attachment.mime || "").startsWith("audio/")) {
        const wave = document.createElement("div");
        wave.className = "voice-wave";
        wave.innerHTML = "<span></span><span></span><span></span><span></span><span></span><span></span>";
        const audio = document.createElement("audio");
        audio.className = "message-media audio";
        audio.src = row.attachment.dataUrl;
        audio.controls = true;
        bubble.appendChild(wave);
        bubble.appendChild(audio);
      }
    }

    const meta = document.createElement("div");
    meta.className = "message-meta";
    const time = new Date(row.createdAt || Date.now());
    const hh = `${time.getHours()}`.padStart(2, "0");
    const mm = `${time.getMinutes()}`.padStart(2, "0");
    meta.textContent = `${hh}:${mm}`;

    if (row.direction === "out") {
      const status = document.createElement("span");
      status.className = "msg-status";
      status.textContent = messageStatusDots(row.status || "sent");
      meta.appendChild(document.createTextNode(" "));
      meta.appendChild(status);
    }
    bubble.appendChild(text);
    bubble.appendChild(meta);
    bubble.addEventListener("click", () => {
      if (selectionMode) toggleSelectedMsg(row.msgId);
    });
    bubble.addEventListener("dblclick", () => {
      if (!selectionMode) openActions(row, bubble);
    });
    bubble.addEventListener(
      "touchend",
      () => {
        if (selectionMode) {
          toggleSelectedMsg(row.msgId);
          return;
        }
        const now = Date.now();
        const last = lastTapByMsg.get(row.msgId) || 0;
        lastTapByMsg.set(row.msgId, now);
        if (now - last < 300) openActions(row, bubble);
      },
      { passive: true }
    );
    wrap.appendChild(bubble);
    messagesEl.appendChild(wrap);
  });

  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function indexMessage(row) {
  if (!row.msgId) return;
  msgIndex.set(row.msgId, row);
}

function updateMessageStatus(msgId, nextStatus) {
  const row = msgIndex.get(msgId);
  if (!row || row.direction !== "out") return;
  const current = row.status || "sent";
  if (statusRank(nextStatus) <= statusRank(current)) return;
  row.status = nextStatus;
  renderMessages();
}

async function patchMessageLocal(msgId, patch) {
  const row = rowByMsgId(msgId);
  if (!row) return;
  Object.assign(row, patch);
  const chatKey = getChatKey(row.peerId);
  if (chatKey && window.historyApi?.patchByMsgId) {
    await window.historyApi.patchByMsgId(chatKey, msgId, patch);
  }
  renderMessages();
}

async function removeMessagesLocal(msgIds) {
  const ids = Array.from(new Set(msgIds || []));
  if (!ids.length) return;
  historyRows = historyRows.filter((row) => !ids.includes(row.msgId));
  msgIndex.clear();
  historyRows.forEach(indexMessage);
  const chatKey = getChatKey();
  if (chatKey && window.historyApi?.deleteByMsgIds) {
    await window.historyApi.deleteByMsgIds(chatKey, ids);
  }
  renderMessages();
}

async function applyDeleteForPeer(msgIds) {
  const ids = Array.from(new Set(msgIds || []));
  if (!ids.length) return;
  await removeMessagesLocal(ids);
}

function buildPairPayload(identity) {
  return `ZPM1:${identity.fingerprint}:${identity.encPublicJwk.x}:${identity.encPublicJwk.y}`;
}

function parsePairInput(rawInput) {
  const raw = normalizePairCode(rawInput);
  const compact = raw.replace(/\s+/g, "");

  const zpm = compact.match(/^ZPM1:([a-fA-F0-9]{16}):([A-Za-z0-9_-]+):([A-Za-z0-9_-]+)$/);
  if (zpm) return { kind: "full", id: zpm[1].toLowerCase(), x: zpm[2], y: zpm[3] };

  try {
    const parsed = JSON.parse(raw);
    if (parsed && parsed.id && parsed.x && parsed.y) {
      return { kind: "full", id: normalizeDeviceId(parsed.id), x: parsed.x, y: parsed.y };
    }
    if (parsed && parsed.id && parsed.encPublicJwk && parsed.encPublicJwk.x && parsed.encPublicJwk.y) {
      return {
        kind: "full",
        id: normalizeDeviceId(parsed.id),
        x: parsed.encPublicJwk.x,
        y: parsed.encPublicJwk.y
      };
    }
  } catch {}

  const id = extractDeviceId(raw);
  if (id.length === 16) return { kind: "id", id };
  return { kind: "invalid" };
}

function renderPairing(identity) {
  const payload = buildPairPayload(identity);
  myIdLineEl.textContent = `Device ID: ${identity.fingerprint}`;
  if (pairCodeTextEl) pairCodeTextEl.value = payload;
}

function renderProfile() {
  if (!myProfile) return;
  if (nameInputEl) nameInputEl.value = myProfile.displayName || "";
  if (profileLineEl) profileLineEl.textContent = `${t("namePrefix")}: ${myProfile.displayName || "Unknown"}`;
  setAvatarImg(profileAvatarEl, myProfile.avatarDataUrl || "", myProfile.displayName || "");
}

function showRegisterModal() {
  if (!registerModalEl) return;
  registerModalEl.classList.remove("hidden");
  if (registerNameInputEl) registerNameInputEl.value = myProfile?.displayName || "";
}

function hideRegisterModal() {
  if (!registerModalEl) return;
  registerModalEl.classList.add("hidden");
}

function loadPendingTrustIds() {
  try {
    const raw = localStorage.getItem(PENDING_TRUST_KEY);
    if (!raw) return;
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return;
    list.forEach((id) => {
      const normalized = normalizeDeviceId(id);
      if (normalized.length === 16) pendingTrustIds.add(normalized);
    });
  } catch {}
}

function persistPendingTrustIds() {
  localStorage.setItem(PENDING_TRUST_KEY, JSON.stringify(Array.from(pendingTrustIds)));
}

function loadOutbox() {
  try {
    const raw = localStorage.getItem(OUTBOX_KEY);
    if (!raw) return;
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return;
    list.forEach((item) => {
      if (!item || !item.msgId || !item.packet) return;
      outboxByMsgId.set(item.msgId, {
        msgId: item.msgId,
        to: item.to || "",
        packet: item.packet,
        attempts: Number.isFinite(item.attempts) ? item.attempts : 0,
        nextAt: Number.isFinite(item.nextAt) ? item.nextAt : 0
      });
    });
  } catch {}
}

function persistOutbox() {
  localStorage.setItem(OUTBOX_KEY, JSON.stringify(Array.from(outboxByMsgId.values())));
}

function enqueueOutbox(packet) {
  if (!packet || !packet.msgId) return;
  outboxByMsgId.set(packet.msgId, {
    msgId: packet.msgId,
    to: packet.to || "",
    packet,
    attempts: 0,
    nextAt: 0
  });
  persistOutbox();
}

function removeOutbox(msgId) {
  if (!msgId) return;
  if (!outboxByMsgId.has(msgId)) return;
  outboxByMsgId.delete(msgId);
  persistOutbox();
}

function startOutboxLoop() {
  if (outboxTimer) return;
  outboxTimer = setInterval(processOutbox, 1200);
}

function sendPacketRaw(packet) {
  if (!packet || !socketReady || socket.readyState !== WebSocket.OPEN) return false;
  try {
    sendJson(packet);
    return true;
  } catch {
    return false;
  }
}

function processOutbox() {
  if (!socketReady || socket.readyState !== WebSocket.OPEN) return;
  const now = Date.now();
  let changed = false;
  outboxByMsgId.forEach((item) => {
    if (!item || now < item.nextAt) return;
    const ok = sendPacketRaw(item.packet);
    if (!ok) return;
    item.attempts += 1;
    const delay = Math.min(20000, 1500 * Math.pow(2, Math.min(item.attempts, 5)));
    item.nextAt = Date.now() + delay;
    changed = true;
  });
  if (changed) persistOutbox();
}

async function isDuplicateIncoming(peerId, msgId) {
  if (!peerId || !msgId) return false;
  if (msgIndex.has(msgId)) return true;
  if (!window.historyApi || !myIdentity || !window.historyApi.exists) return false;
  try {
    return await window.historyApi.exists(chatKeyFor(myIdentity.fingerprint, peerId), msgId);
  } catch {
    return false;
  }
}

function sendJson(obj) {
  if (!socket || socket.readyState !== WebSocket.OPEN) return false;
  socket.send(enc.encode(JSON.stringify(obj)));
  return true;
}

function sendTypingState(isTyping) {
  const to = normalizeDeviceId(toInputEl?.value || "");
  if (!to || to.length !== 16) return;
  if (!myIdentity || !socketReady || socket.readyState !== WebSocket.OPEN) return;
  sendJson({
    type: "typing_v1",
    from: myIdentity.fingerprint,
    to,
    isTyping: Boolean(isTyping)
  });
}

function sendAnnounce() {
  if (!myIdentity || !socketReady || socket.readyState !== WebSocket.OPEN) return;
  sendJson({
    type: "announce_v1",
    from: myIdentity.fingerprint,
    accountId: myProfile?.accountId || "",
    displayName: myProfile?.displayName || "",
    avatarDataUrl: myProfile?.avatarDataUrl || "",
    userAgent: navigator.userAgent,
    encPublicJwk: myIdentity.encPublicJwk
  });
}

function renderSessions() {
  if (!sessionsListEl) return;
  sessionsListEl.innerHTML = "";
  if (!onlineSessions.size) {
    const p = document.createElement("p");
    p.className = "message";
    p.textContent = settings.lang === "ru" ? "Нет активных сессий." : "No active sessions.";
    sessionsListEl.appendChild(p);
    return;
  }
  Array.from(onlineSessions.values()).forEach((s) => {
    const p = document.createElement("p");
    p.className = "message";
    const name = s.displayName ? `${s.displayName} • ` : "";
    const self = s.deviceId === myIdentity?.fingerprint ? (settings.lang === "ru" ? " (Это устройство)" : " (This device)") : "";
    p.textContent = `${name}${s.deviceId}${self}`;
    sessionsListEl.appendChild(p);
  });
  updatePeerHeader();
}

async function renderTrustedList() {
  if (!trustedListEl || !window.trustApi) return;
  const rows = await window.trustApi.trustList();
  trustedMetaMap.clear();
  rows.forEach((row) => trustedMetaMap.set(row.peerId, row));
  trustedListEl.innerHTML = "";

  const list = rows.filter((row) => {
    if (!trustedFilterText) return true;
    const q = trustedFilterText.toLowerCase();
    const name = (row.displayName || "").toLowerCase();
    return row.peerId.includes(q) || name.includes(q);
  });

  if (!list.length && !pendingTrustIds.size) {
    const p = document.createElement("p");
    p.className = "message";
    p.textContent = settings.lang === "ru" ? "Нет контактов по запросу." : "No contacts for this search.";
    trustedListEl.appendChild(p);
    if (!currentChatId) renderActiveChat("");
    return;
  }

  list.forEach((row) => {
    const wrap = document.createElement("div");
    wrap.className = "message contact-card";

    const avatar = document.createElement("img");
    avatar.className = "avatar-md";
    setAvatarImg(avatar, row.avatarDataUrl || "", row.displayName || row.peerId);

    const main = document.createElement("div");
    main.className = "contact-main";

    const text = document.createElement("div");
    text.className = "contact-name";
    text.textContent = row.displayName || row.peerId;

    const sub = document.createElement("div");
    sub.className = "contact-sub";
    const online = isPeerOnline(row.peerId);
    sub.textContent = `${row.peerId} • ${online ? (settings.lang === "ru" ? "в сети" : "online") : (settings.lang === "ru" ? "не в сети" : "offline")}`;
    sub.style.color = online ? "#22c55e" : "";

    const openBtn = document.createElement("button");
    openBtn.type = "button";
    openBtn.textContent = settings.lang === "ru" ? "Открыть" : "Open";
    openBtn.className = "mini-btn";
    openBtn.addEventListener("click", async () => {
      await setActiveChat(row.peerId, true, true);
    });

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.textContent = settings.lang === "ru" ? "Удалить" : "Remove";
    removeBtn.className = "ghost-btn mini-btn";
    removeBtn.addEventListener("click", async () => {
      await window.trustApi.trustDelete(row.peerId);
      peerPublicKeyMap.delete(row.peerId);
      if (normalizeDeviceId(toInputEl.value) === row.peerId) {
        currentChatId = "";
        toInputEl.value = "";
        historyRows = [];
        renderMessages();
        renderActiveChat("");
      }
      await renderTrustedList();
      addSystemMessage(`[Trust removed] ${row.peerId}`);
    });

    wrap.addEventListener("click", async (event) => {
      const target = event.target;
      if (target instanceof HTMLElement && target.closest("button")) return;
      await setActiveChat(row.peerId, true, true);
    });

    main.appendChild(text);
    main.appendChild(sub);
    wrap.appendChild(avatar);
    wrap.appendChild(main);
    wrap.appendChild(openBtn);
    wrap.appendChild(removeBtn);
    trustedListEl.appendChild(wrap);
  });

  pendingTrustIds.forEach((peerId) => {
    const p = document.createElement("p");
    p.className = "message";
    p.textContent = `${peerId} • ${settings.lang === "ru" ? "ожидание онлайн" : "waiting for peer online"}`;
    trustedListEl.appendChild(p);
  });
}

async function hydratePeerMapFromTrusted() {
  const rows = await window.trustApi.trustList();
  rows.forEach((row) => {
    if (row.peerId && row.encPublicJwk) peerPublicKeyMap.set(row.peerId, row.encPublicJwk);
    if (row.peerId) trustedMetaMap.set(row.peerId, row);
    if (row.peerId && row.lastSeen) {
      peerPresenceMap.set(row.peerId, {
        displayName: row.displayName || "",
        avatarDataUrl: row.avatarDataUrl || "",
        lastSeen: row.lastSeen
      });
    }
  });
}

async function saveLocalHistory(entry) {
  if (!window.historyApi || !myIdentity) return;
  await window.historyApi.save(entry);
}

async function loadLocalHistory(peerId) {
  if (!window.historyApi || !myIdentity) return;
  const rows = await window.historyApi.list(chatKeyFor(myIdentity.fingerprint, peerId), 200);
  historyRows = rows
    .filter((r) => !r.deleted)
    .map((r) => ({
    msgId: r.msgId || createMsgId(),
    direction: r.direction || "in",
    peerId: r.peerId || peerId,
    text: r.text || "",
    status: r.status || (r.direction === "out" ? "sent" : "read"),
    createdAt: r.createdAt || Date.now(),
    replyTo: r.replyTo || "",
    replyPreview: r.replyPreview || "",
    deleted: Boolean(r.deleted),
    editedAt: r.editedAt || 0,
    forwardedFrom: r.forwardedFrom || "",
    attachment: r.attachment || null
  }));
  msgIndex.clear();
  historyRows.forEach(indexMessage);
  renderMessages();
}

async function setActiveChat(peerId, announceInChat = false, openChat = false) {
  const normalized = normalizeDeviceId(peerId);
  if (normalized.length !== 16) {
    currentChatId = "";
    toInputEl.value = "";
    renderActiveChat("");
    return;
  }
  currentChatId = normalized;
  setSelectionMode(false);
  clearReplyDraft();
  clearDraftAttachment();
  toInputEl.value = normalized;
  localStorage.setItem(LAST_PEER_KEY, normalized);
  await loadLocalHistory(normalized);
  renderActiveChat(normalized);
  if (announceInChat) addSystemMessage(`[Active chat] ${normalized}`);
  if (openChat) openMobileChat();
}

async function pickAutoRecipient() {
  const manual = normalizeDeviceId(toInputEl.value);
  if (manual.length === 16) return manual;

  const lastPeer = normalizeDeviceId(localStorage.getItem(LAST_PEER_KEY) || "");
  if (lastPeer.length === 16) {
    await setActiveChat(lastPeer);
    return lastPeer;
  }

  const trusted = await window.trustApi.trustList();
  const onlineTrusted = trusted.find((row) => isPeerOnline(row.peerId));
  if (onlineTrusted) {
    await setActiveChat(onlineTrusted.peerId);
    return onlineTrusted.peerId;
  }
  if (trusted.length === 1) {
    await setActiveChat(trusted[0].peerId);
    addSystemMessage(`[Auto recipient] ${trusted[0].peerId}`);
    return trusted[0].peerId;
  }

  return "";
}

async function importPeerEncPublicJwk(jwk) {
  return crypto.subtle.importKey("jwk", jwk, { name: "ECDH", namedCurve: "P-256" }, true, []);
}

async function deriveSharedAesKey(peerEncPublicJwk) {
  const peerPublicKey = await importPeerEncPublicJwk(peerEncPublicJwk);
  return crypto.subtle.deriveKey(
    { name: "ECDH", public: peerPublicKey },
    myIdentity.encPrivateKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

async function encryptForPeer(plainText, peerEncPublicJwk) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveSharedAesKey(peerEncPublicJwk);
  const cipherBuffer = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(plainText));
  return { iv: toBase64(iv), cipher: toBase64(new Uint8Array(cipherBuffer)) };
}

async function decryptFromPeer(packet, peerEncPublicJwk) {
  const iv = fromBase64(packet.iv);
  const cipherBytes = fromBase64(packet.cipher);
  const key = await deriveSharedAesKey(peerEncPublicJwk);
  const plainBuffer = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, cipherBytes);
  return dec.decode(plainBuffer);
}

async function sendPrivateAction(to, peerEncPublicJwk, actionPayload) {
  const encrypted = await encryptForPeer(JSON.stringify(actionPayload), peerEncPublicJwk);
  sendJson({
    type: "private_action_v1",
    from: myIdentity.fingerprint,
    to,
    fromEncPublicJwk: myIdentity.encPublicJwk,
    toEncPublicJwk: peerEncPublicJwk,
    ...encrypted
  });
}

if (window.createCallController) {
  callController = window.createCallController({
    t,
    getSettings: () => settings,
    hasWebCrypto,
    getMyIdentity: () => myIdentity,
    getCurrentChatId: () => currentChatId,
    toInputEl,
    trustedMetaMap,
    trustApi: window.trustApi,
    addSystemMessage,
    sendPrivateAction,
    normalizeDeviceId,
    createMsgId,
    setAvatarImg,
    setActiveChat,
    peerNameLineEl
  });
  callController.bindUi();
  callController.setHeaderButtonsEnabled(false);
}

async function normalizeIncoming(data) {
  if (typeof data === "string") return data;
  if (data instanceof Blob) return await data.text();
  if (data instanceof ArrayBuffer) return dec.decode(new Uint8Array(data));
  return dec.decode(new Uint8Array(data));
}

async function addTrustedByIdIfKnown(rawMaybeId) {
  const peerId = extractDeviceId(rawMaybeId);
  if (peerId.length !== 16) return false;

  let peerEncPublicJwk = peerPublicKeyMap.get(peerId);
  if (!peerEncPublicJwk) {
    const trusted = await window.trustApi.trustGet(peerId);
    if (trusted && trusted.encPublicJwk) peerEncPublicJwk = trusted.encPublicJwk;
  }

  if (!peerEncPublicJwk) {
    pendingTrustIds.add(peerId);
    persistPendingTrustIds();
    sendAnnounce();
    addSystemMessage(`[Waiting for peer online] ${peerId}`);
    await renderTrustedList();
    return true;
  }

  await trustSetWithMeta(peerId, peerEncPublicJwk);
  peerPublicKeyMap.set(peerId, peerEncPublicJwk);
  await setActiveChat(peerId);
  await renderTrustedList();
  addSystemMessage(`[Trusted contact added] ${peerId}`);
  return true;
}

async function addTrustedByPairCode(rawInput) {
  const parsed = parsePairInput(rawInput);
  if (parsed.kind === "id") return addTrustedByIdIfKnown(parsed.id);
  if (parsed.kind !== "full") return false;

  const peerId = normalizeDeviceId(parsed.id);
  if (peerId.length !== 16) return false;

  const peerEncPublicJwk = {
    crv: "P-256",
    ext: true,
    key_ops: [],
    kty: "EC",
    x: parsed.x,
    y: parsed.y
  };

  await trustSetWithMeta(peerId, peerEncPublicJwk);
  peerPublicKeyMap.set(peerId, peerEncPublicJwk);
  pendingTrustIds.delete(peerId);
  persistPendingTrustIds();
  await setActiveChat(peerId);
  await renderTrustedList();
  addSystemMessage(`[Trusted contact added] ${peerId}`);
  return true;
}

async function trustSetWithMeta(peerId, encPublicJwk, meta = {}) {
  const existing = await window.trustApi.trustGet(peerId);
  const displayName = meta.displayName || existing?.displayName || "";
  const avatarDataUrl = meta.avatarDataUrl || existing?.avatarDataUrl || "";
  const sameKey = existing && JSON.stringify(existing.encPublicJwk) === JSON.stringify(encPublicJwk);
  const sameName = existing && String(existing.displayName || "") === String(displayName || "");
  const sameAvatar = existing && String(existing.avatarDataUrl || "") === String(avatarDataUrl || "");
  if (sameKey && sameName && sameAvatar) return;
  await window.trustApi.trustSet(peerId, encPublicJwk, { displayName, avatarDataUrl, lastSeen: Date.now() });
}

profileFormEl.addEventListener("submit", async (event) => {
  event.preventDefault();
  myProfile = await window.accountApi.updateDisplayName(nameInputEl.value);
  renderProfile();
  sendAnnounce();
  addSystemMessage(`[Profile updated] ${myProfile.displayName}`);
});

if (registerFormEl) {
  registerFormEl.addEventListener("submit", async (event) => {
    event.preventDefault();
    const nextName = registerNameInputEl ? registerNameInputEl.value : "";
    myProfile = await window.accountApi.updateDisplayName(nextName);
    renderProfile();
    hideRegisterModal();
    sendAnnounce();
    addSystemMessage(`[Welcome] ${myProfile.displayName}`);
  });
}

if (avatarInputEl) {
  avatarInputEl.addEventListener("change", async () => {
    const file = avatarInputEl.files && avatarInputEl.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const value = typeof reader.result === "string" ? reader.result : "";
      if (!value) return;
      myProfile = await window.accountApi.updateAvatar(value);
      renderProfile();
      sendAnnounce();
      addSystemMessage(settings.lang === "ru" ? "[Аватар обновлен]" : "[Avatar updated]");
    };
    reader.readAsDataURL(file);
    avatarInputEl.value = "";
  });
}

if (settingsFormEl) {
  settingsFormEl.addEventListener("submit", (event) => {
    event.preventDefault();
    settings.theme = themeSelectEl.value;
    settings.accent = accentInputEl.value;
    settings.lang = langSelectEl.value;
    settings.glass = (glassSelectEl && glassSelectEl.value) || "on";
    saveSettings();
    applySettings();
    renderText();
    renderTrustedList();
    renderSessions();
    addSystemMessage(settings.lang === "ru" ? "[Настройки сохранены]" : "[Settings saved]");
  });
}

if (pairAddFormEl) {
  pairAddFormEl.addEventListener("submit", async (event) => {
    event.preventDefault();
    const raw = pairAddInputEl.value || "";
    if (!raw.trim()) {
      addSystemMessage(settings.lang === "ru" ? "[Вставьте код или ID]" : "[Paste pair code or Device ID]");
      return;
    }

    const ok = await addTrustedByPairCode(raw);
    if (!ok) {
      addSystemMessage(settings.lang === "ru" ? "[Неверный код пары или ID]" : "[Invalid pair code or Device ID]");
      return;
    }

    pairAddInputEl.value = "";
  });
}

if (tabSettingsBtnEl) tabSettingsBtnEl.addEventListener("click", () => setMobileView("settings"));
if (tabChatsBtnEl) tabChatsBtnEl.addEventListener("click", () => setMobileView("chats"));
if (mobilePanelsBtnEl) mobilePanelsBtnEl.addEventListener("click", () => closeMobileChat());
setMobileView("settings");
initMobileIslandDrag();
isMobileViewport.addEventListener("change", () => {
  if (!isMobileViewport.matches) closeMobileChat();
});

if (inputEl) {
  inputEl.addEventListener("input", () => {
    sendTypingState(Boolean(inputEl.value.trim()));
    if (typingSendTimer) clearTimeout(typingSendTimer);
    typingSendTimer = setTimeout(() => sendTypingState(false), 1200);
  });
  inputEl.addEventListener("blur", () => sendTypingState(false));
}

if (trustedSearchInputEl) {
  trustedSearchInputEl.addEventListener("input", () => {
    trustedFilterText = (trustedSearchInputEl.value || "").trim();
    renderTrustedList();
  });
}

if (replyCancelBtnEl) replyCancelBtnEl.addEventListener("click", clearReplyDraft);
if (attachCancelBtnEl) attachCancelBtnEl.addEventListener("click", clearDraftAttachment);

if (attachBtnEl && attachInputEl) {
  attachBtnEl.addEventListener("click", () => attachInputEl.click());
  attachInputEl.addEventListener("change", () => {
    const file = attachInputEl.files && attachInputEl.files[0];
    if (!file) return;
    const maxBytes = 4 * 1024 * 1024;
    if (file.size > maxBytes) {
      addSystemMessage(settings.lang === "ru" ? "[Файл слишком большой: до 4MB]" : "[File too large: up to 4MB]");
      clearDraftAttachment();
      return;
    }
    if (!/^image\/|^video\//.test(file.type || "")) {
      addSystemMessage(settings.lang === "ru" ? "[Только фото или видео]" : "[Only photo or video]");
      clearDraftAttachment();
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      if (!dataUrl) return;
      draftAttachment = {
        mime: file.type || "application/octet-stream",
        name: file.name || "file",
        dataUrl
      };
      renderAttachChip();
      renderDraftMediaPreview();
    };
    reader.readAsDataURL(file);
  });
}

if (recordBtnEl) {
  updateRecordButton();
  updateRecordingLiveUi();

  const switchMode = () => {
    if (mediaRecorder && mediaRecorder.state === "recording") return;
    recordMode = recordMode === "voice" ? "circle" : "voice";
    updateRecordButton();
    updateRecordingLiveUi();
    addSystemMessage(
      settings.lang === "ru"
        ? `[Режим записи: ${recordMode === "voice" ? "голосовое" : "кружок"}]`
        : `[Record mode: ${recordMode === "voice" ? "voice" : "circle"}]`
    );
  };

  const startRecord = async () => {
    try {
      if (mediaRecorder && mediaRecorder.state === "recording") return;
      mediaChunks = [];
      const isCircle = recordMode === "circle";
      mediaStream = await navigator.mediaDevices.getUserMedia(
        isCircle ? { audio: true, video: { facingMode: "user", width: 640, height: 640 } } : { audio: true }
      );
      const mime = isCircle
        ? pickMime(["video/webm;codecs=vp8,opus", "video/webm"])
        : pickMime(["audio/webm;codecs=opus", "audio/webm", "audio/mp4"]);
      mediaRecorder = mime ? new MediaRecorder(mediaStream, { mimeType: mime }) : new MediaRecorder(mediaStream);
      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size) mediaChunks.push(e.data);
      };
      mediaRecorder.onstop = () => {
        const finalType = mediaRecorder?.mimeType || (isCircle ? "video/webm" : "audio/webm");
        const blob = new Blob(mediaChunks, { type: finalType });
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = typeof reader.result === "string" ? reader.result : "";
          if (!dataUrl) return;
          draftAttachment = {
            mime: finalType,
            name: isCircle ? "circle.webm" : "voice.webm",
            kind: isCircle ? "circle" : "voice",
            dataUrl
          };
          stopMediaTracks();
          mediaRecorder = null;
          updateRecordButton();
          updateRecordingLiveUi();
          renderAttachChip();
          renderDraftMediaPreview();
        };
        reader.readAsDataURL(blob);
      };
      recordStartedAt = Date.now();
      mediaRecorder.start();
      updateRecordButton();
      updateRecordingLiveUi();
    } catch (error) {
      stopMediaTracks();
      mediaRecorder = null;
      updateRecordButton();
      updateRecordingLiveUi();
      addSystemMessage(
        settings.lang === "ru" ? `[Ошибка записи: ${error?.name || "Error"}]` : `[Record error: ${error?.name || "Error"}]`
      );
    }
  };

  const stopRecord = () => {
    if (!mediaRecorder || mediaRecorder.state !== "recording") return;
    mediaRecorder.stop();
  };

  const onTapRecordBtn = () => {
    if (mediaRecorder && mediaRecorder.state === "recording") {
      stopRecord();
      return;
    }
    const now = Date.now();
    if (now - lastRecordTapAt < 300) {
      if (recordTapTimer) {
        clearTimeout(recordTapTimer);
        recordTapTimer = null;
      }
      lastRecordTapAt = 0;
      switchMode();
      return;
    }
    lastRecordTapAt = now;
    if (recordTapTimer) clearTimeout(recordTapTimer);
    recordTapTimer = setTimeout(() => {
      recordTapTimer = null;
      startRecord();
    }, 320);
  };

  recordBtnEl.addEventListener("click", onTapRecordBtn);
  recordBtnEl.addEventListener("touchend", (e) => {
    e.preventDefault();
    onTapRecordBtn();
  });
}

if (msgActionCloseEl) msgActionCloseEl.addEventListener("click", closeActions);
if (messageActionsEl) {
  messageActionsEl.addEventListener("click", (event) => {
    if (event.target === messageActionsEl) closeActions();
  });
}

if (msgActionReplyEl) {
  msgActionReplyEl.addEventListener("click", () => {
    const row = rowByMsgId(actionTargetMsgId);
    if (row) setReplyDraftByRow(row);
    closeActions();
    inputEl?.focus();
  });
}

if (msgActionCopyEl) {
  msgActionCopyEl.addEventListener("click", async () => {
    const row = rowByMsgId(actionTargetMsgId);
    if (row && row.text && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(row.text);
      addSystemMessage(settings.lang === "ru" ? "[Скопировано]" : "[Copied]");
    }
    closeActions();
  });
}

if (msgActionForwardEl) {
  msgActionForwardEl.addEventListener("click", async () => {
    const row = rowByMsgId(actionTargetMsgId);
    closeActions();
    if (!row || row.deleted) return;
    const raw = prompt(settings.lang === "ru" ? "Кому переслать? Вставьте Device ID." : "Forward to Device ID:");
    const to = normalizeDeviceId(raw || "");
    if (to.length !== 16) return;
    const trusted = await window.trustApi.trustGet(to);
    if (!trusted?.encPublicJwk) {
      addSystemMessage(`[Peer key unknown for ${to}]`);
      return;
    }
    const payload = { text: row.text, replyTo: "", replyPreview: "", forwardedFrom: currentChatId };
    const encrypted = await encryptForPeer(JSON.stringify(payload), trusted.encPublicJwk);
    const msgId = createMsgId();
    const packet = {
      type: "private_message_v3",
      msgId,
      replyTo: "",
      from: myIdentity.fingerprint,
      to,
      fromEncPublicJwk: myIdentity.encPublicJwk,
      toEncPublicJwk: trusted.encPublicJwk,
      ...encrypted
    };
    enqueueOutbox(packet);
    processOutbox();
    addSystemMessage(settings.lang === "ru" ? "[Переслано]" : "[Forwarded]");
  });
}

if (msgActionEditEl) {
  msgActionEditEl.addEventListener("click", async () => {
    const row = rowByMsgId(actionTargetMsgId);
    closeActions();
    if (!row || row.direction !== "out" || row.deleted) return;
    const nextText = prompt(settings.lang === "ru" ? "Изменить сообщение:" : "Edit message:", row.text || "");
    if (!nextText || !nextText.trim() || nextText.trim() === row.text) return;
    const trimmed = nextText.trim();
    await patchMessageLocal(row.msgId, { text: trimmed, editedAt: Date.now() });
    const trusted = await window.trustApi.trustGet(row.peerId);
    if (trusted?.encPublicJwk) {
      await sendPrivateAction(row.peerId, trusted.encPublicJwk, {
        kind: "edit",
        targetMsgId: row.msgId,
        text: trimmed,
        editedAt: Date.now()
      });
    }
  });
}

if (msgActionSelectEl) {
  msgActionSelectEl.addEventListener("click", () => {
    const msgId = actionTargetMsgId;
    closeActions();
    if (!msgId) return;
    if (!selectionMode) setSelectionMode(true);
    toggleSelectedMsg(msgId);
  });
}

if (msgActionDeleteEl) {
  msgActionDeleteEl.addEventListener("click", () => {
    const targetId = actionTargetMsgId;
    closeActions();
    if (!selectionMode && targetId) {
      selectedMsgIds.clear();
      selectedMsgIds.add(targetId);
    }
    openDeleteActions();
  });
}

if (deleteCancelBtnEl) deleteCancelBtnEl.addEventListener("click", closeDeleteActions);
if (deleteActionsEl) {
  deleteActionsEl.addEventListener("click", (event) => {
    if (event.target === deleteActionsEl) closeDeleteActions();
  });
}

async function deleteByMode(mode) {
  const ids = Array.from(selectedMsgIds);
  closeDeleteActions();
  if (!ids.length) {
    addSystemMessage(settings.lang === "ru" ? "[Не выбраны сообщения]" : "[No messages selected]");
    return;
  }
  if (mode === "me") {
    await removeMessagesLocal(ids);
  }
  if (mode === "all") {
    await removeMessagesLocal(ids);
  }
  if (mode === "all" || mode === "peer") {
    const to = normalizeDeviceId(toInputEl.value);
    const trusted = await window.trustApi.trustGet(to);
    if (to.length === 16 && trusted?.encPublicJwk) {
      await sendPrivateAction(to, trusted.encPublicJwk, { kind: "delete", targetMsgIds: ids, mode });
    }
  }
  setSelectionMode(false);
}

if (deleteForMeBtnEl) deleteForMeBtnEl.addEventListener("click", () => deleteByMode("me"));
if (deleteForAllBtnEl) deleteForAllBtnEl.addEventListener("click", () => deleteByMode("all"));
if (deleteForPeerBtnEl) deleteForPeerBtnEl.addEventListener("click", () => deleteByMode("peer"));

if (bulkDeleteBtnEl) bulkDeleteBtnEl.addEventListener("click", openDeleteActions);
if (bulkCancelBtnEl) bulkCancelBtnEl.addEventListener("click", () => setSelectionMode(false));

if (!presenceUiTimer) {
  presenceUiTimer = setInterval(() => {
    updatePeerHeader();
    renderTrustedList();
  }, 4000);
}

async function onSocketOpen() {
  socketReady = true;
  sendButtonEl.disabled = false;
  reconnectAttempt = 0;
  reconnecting = false;
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }

  if (!bootstrapped) {
    addSystemMessage(`[Diag] secureContext=${window.isSecureContext} subtle=${Boolean(crypto && crypto.subtle)}`);
  }

  if (!hasWebCrypto) {
    addSystemMessage("[E2EE unavailable: open app via HTTPS or localhost]");
    sendButtonEl.disabled = true;
    inputEl.disabled = true;
    toInputEl.disabled = true;
    return;
  }

  if (!bootstrapped) {
    myIdentity = await window.identityApi.getOrCreateDeviceIdentity();
    loadPendingTrustIds();
    myProfile = await window.accountApi.getOrCreateProfile(myIdentity.fingerprint);
    renderProfile();
    if (!myProfile.displayName || myProfile.displayName.startsWith("User-")) showRegisterModal();
    else hideRegisterModal();

    renderPairing(myIdentity);
    await hydratePeerMapFromTrusted();
    await renderTrustedList();

    addSystemMessage(`[My Device ID] ${myIdentity.fingerprint}`);
    addSystemMessage("Connected");

    const to = await pickAutoRecipient();
    if (to) {
      await setActiveChat(to, true);
    } else {
      renderActiveChat("");
    }
    bootstrapped = true;
  } else {
    addSystemMessage(reconnecting ? "[Reconnected]" : "[Connected]");
  }

  sendAnnounce();
  processOutbox();
  if (announceTimer) clearInterval(announceTimer);
  announceTimer = setInterval(sendAnnounce, 5000);
}

function onSocketClose() {
  socketReady = false;
  sendButtonEl.disabled = true;
  if (announceTimer) {
    clearInterval(announceTimer);
    announceTimer = null;
  }
  if (callController && callController.hasActiveCall()) {
    callController.endCurrentCall(settings.lang === "ru" ? "Связь с сервером потеряна" : "Server connection lost", false);
  }
  addSystemMessage("[Connection closed]");
  scheduleReconnect();
}

function onSocketError() {
  socketReady = false;
  sendButtonEl.disabled = true;
  if (announceTimer) {
    clearInterval(announceTimer);
    announceTimer = null;
  }
  if (callController && callController.hasActiveCall()) {
    callController.endCurrentCall(settings.lang === "ru" ? "Ошибка сети" : "Network error", false);
  }
  addSystemMessage("[Connection error]");
  scheduleReconnect();
}

async function onSocketMessage(event) {
  try {
    const raw = await normalizeIncoming(event.data);
    const packet = JSON.parse(raw);
    if (!myIdentity) return;

    if (packet.type === "sessions_v1" && Array.isArray(packet.sessions)) {
      onlineSessions.clear();
      packet.sessions.forEach((s) => {
        if (s && s.deviceId) onlineSessions.set(String(s.deviceId), s);
      });
      renderSessions();
      return;
    }

    if (packet.type === "announce_v1") {
      if (packet.from && packet.from !== myIdentity.fingerprint && packet.encPublicJwk) {
        const fromId = normalizeDeviceId(packet.from);
        markPeerPresence(fromId, {
          displayName: String(packet.displayName || ""),
          avatarDataUrl: String(packet.avatarDataUrl || "")
        });
        const trusted = await window.trustApi.trustGet(fromId);

        if (!trusted) {
          await trustSetWithMeta(fromId, packet.encPublicJwk, {
            displayName: String(packet.displayName || ""),
            avatarDataUrl: String(packet.avatarDataUrl || "")
          });
          peerPublicKeyMap.set(fromId, packet.encPublicJwk);
          await renderTrustedList();
          addSystemMessage(`[Trusted first key] ${fromId}`);
        } else if (JSON.stringify(trusted.encPublicJwk) === JSON.stringify(packet.encPublicJwk)) {
          peerPublicKeyMap.set(fromId, packet.encPublicJwk);
          await trustSetWithMeta(fromId, packet.encPublicJwk, {
            displayName: String(packet.displayName || ""),
            avatarDataUrl: String(packet.avatarDataUrl || "")
          });
        } else {
          addSystemMessage(`[ALERT key changed] ${fromId}`);
        }

        if (!normalizeDeviceId(toInputEl.value)) {
          await setActiveChat(fromId);
          addSystemMessage(`[Auto recipient] ${fromId}`);
        }

        if (pendingTrustIds.has(fromId)) {
          await trustSetWithMeta(fromId, packet.encPublicJwk, {
            displayName: String(packet.displayName || ""),
            avatarDataUrl: String(packet.avatarDataUrl || "")
          });
          pendingTrustIds.delete(fromId);
          persistPendingTrustIds();
          await renderTrustedList();
          addSystemMessage(`[Trusted contact added] ${fromId}`);
        }
      }
      await renderTrustedList();
      updatePeerHeader();
      return;
    }

    if (packet.type === "typing_v1") {
      if (!packet.from || !packet.to) return;
      if (packet.to !== myIdentity.fingerprint) return;
      const fromId = normalizeDeviceId(packet.from);
      if (packet.isTyping) peerTypingUntil.set(fromId, Date.now() + 1800);
      else peerTypingUntil.delete(fromId);
      updatePeerHeader();
      if (typingUiTimer) clearTimeout(typingUiTimer);
      typingUiTimer = setTimeout(updatePeerHeader, 1900);
      return;
    }

    if (packet.type === "private_action_v1") {
      if (!packet.from || !packet.to || !packet.iv || !packet.cipher) return;
      if (packet.to !== myIdentity.fingerprint) return;
      const peerId = normalizeDeviceId(packet.from);
      const peerEncPublicJwk = packet.fromEncPublicJwk;
      if (!peerEncPublicJwk) return;
      const trusted = await window.trustApi.trustGet(peerId);
      if (!trusted || JSON.stringify(trusted.encPublicJwk) !== JSON.stringify(peerEncPublicJwk)) {
        addSystemMessage(`[ALERT untrusted action key] ${peerId}`);
        return;
      }
      const decoded = await decryptFromPeer(packet, peerEncPublicJwk);
      let action = null;
      try {
        action = JSON.parse(decoded);
      } catch {
        return;
      }
      if (!action || !action.kind) return;

      if (action.kind === "edit" && action.targetMsgId && typeof action.text === "string") {
        await patchMessageLocal(action.targetMsgId, { text: action.text, editedAt: action.editedAt || Date.now() });
        return;
      }
      if (action.kind === "delete" && Array.isArray(action.targetMsgIds)) {
        await applyDeleteForPeer(action.targetMsgIds);
        return;
      }
      if (action.kind === "call") {
        if (callController) {
          try {
            await callController.applyRemoteCallAction(peerId, action);
          } catch (error) {
            addSystemMessage(
              settings.lang === "ru"
                ? `[Ошибка звонка: ${error?.name || "Error"}]`
                : `[Call error: ${error?.name || "Error"}]`
            );
          }
        }
        return;
      }
      return;
    }

    if (packet.type === "receipt_v1") {
      if (packet.to !== myIdentity.fingerprint) return;
      updateMessageStatus(packet.messageId, packet.status || "delivered");
      if (packet.status === "delivered" || packet.status === "read" || packet.status === "replied") {
        removeOutbox(packet.messageId);
      }
      return;
    }

    if (packet.type !== "private_message_v3") return;
    if (!packet.from || !packet.to || !packet.iv || !packet.cipher || !packet.msgId) return;
    if (packet.to !== myIdentity.fingerprint && packet.from !== myIdentity.fingerprint) return;

    const isOutEcho = packet.from === myIdentity.fingerprint;
    const peerId = isOutEcho ? packet.to : packet.from;
    const peerEncPublicJwk = isOutEcho ? packet.toEncPublicJwk : packet.fromEncPublicJwk;
    if (!peerEncPublicJwk) return;

    const trusted = await window.trustApi.trustGet(peerId);
    if (!trusted || JSON.stringify(trusted.encPublicJwk) !== JSON.stringify(peerEncPublicJwk)) {
      addSystemMessage(`[ALERT untrusted packet key] ${peerId}`);
      return;
    }

    const plain = await decryptFromPeer(packet, peerEncPublicJwk);
    let payload = { text: plain, replyTo: packet.replyTo || "", replyPreview: "", forwardedFrom: "" };
    try {
      const parsed = JSON.parse(plain);
      if (parsed && typeof parsed.text === "string") {
        payload = {
          text: parsed.text,
          replyTo: parsed.replyTo || packet.replyTo || "",
          replyPreview: parsed.replyPreview || "",
          forwardedFrom: parsed.forwardedFrom || "",
          attachment: parsed.attachment || null
        };
      }
    } catch {}

    if (!isOutEcho) {
      const duplicate = await isDuplicateIncoming(peerId, packet.msgId);
      if (duplicate) {
        sendJson({
          type: "receipt_v1",
          from: myIdentity.fingerprint,
          to: peerId,
          messageId: packet.msgId,
          status: "delivered"
        });
        if (document.visibilityState === "visible" && currentChatId === peerId) {
          sendJson({
            type: "receipt_v1",
            from: myIdentity.fingerprint,
            to: peerId,
            messageId: packet.msgId,
            status: "read"
          });
        }
        return;
      }
      // Incoming message
      peerTypingUntil.delete(peerId);
      updatePeerHeader();
      const row = {
        msgId: packet.msgId,
        direction: "in",
        peerId,
        text: payload.text,
        status: "read",
        createdAt: Date.now(),
        replyTo: payload.replyTo || "",
        replyPreview: payload.replyPreview || "",
        forwardedFrom: payload.forwardedFrom || "",
        attachment: payload.attachment || null
      };
      historyRows.push(row);
      indexMessage(row);
      if (currentChatId === peerId || !currentChatId) {
        if (!currentChatId) await setActiveChat(peerId);
        renderMessages();
      }

      await saveLocalHistory({
        chatKey: chatKeyFor(myIdentity.fingerprint, peerId),
        direction: "in",
        peerId,
        text: payload.text,
        createdAt: row.createdAt,
        msgId: row.msgId,
        status: row.status,
        replyTo: row.replyTo,
        replyPreview: row.replyPreview,
        forwardedFrom: row.forwardedFrom,
        attachment: row.attachment
      });

      lastIncomingByPeer.set(peerId, packet.msgId);

      sendJson({
        type: "receipt_v1",
        from: myIdentity.fingerprint,
        to: peerId,
        messageId: packet.msgId,
        status: "delivered"
      });

      if (document.visibilityState === "visible" && currentChatId === peerId) {
        sendJson({
          type: "receipt_v1",
          from: myIdentity.fingerprint,
          to: peerId,
          messageId: packet.msgId,
          status: "read"
        });
      }

      if (payload.replyTo) {
        updateMessageStatus(payload.replyTo, "replied");
      }
      return;
    }

    // Outgoing echo: ignore, we already add locally.
  } catch (error) {
    addSystemMessage(`[Packet error: ${error?.name || "Error"}]`);
  }
}

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible") return;
  const peerId = normalizeDeviceId(toInputEl.value || "");
  const lastIncoming = lastIncomingByPeer.get(peerId);
  if (!peerId || !lastIncoming) return;
  sendJson({
    type: "receipt_v1",
    from: myIdentity?.fingerprint || "",
    to: peerId,
    messageId: lastIncoming,
    status: "read"
  });
  updatePeerHeader();
});

formEl.addEventListener("submit", async (event) => {
  event.preventDefault();
  sendTypingState(false);
  if (typingSendTimer) {
    clearTimeout(typingSendTimer);
    typingSendTimer = null;
  }

  if (!myIdentity) {
    addSystemMessage("[Send blocked: identity not ready]");
    return;
  }
  if (!socketReady || socket.readyState !== WebSocket.OPEN) {
    addSystemMessage("[Send blocked: connection is not open]");
    return;
  }

  const to = await pickAutoRecipient();
  const text = inputEl.value.trim();

  if (!to || to.length !== 16) {
    addSystemMessage(settings.lang === "ru" ? "[Нет активного контакта]" : "[No active contact]");
    sendAnnounce();
    return;
  }
  if (!text && !draftAttachment) {
    addSystemMessage(settings.lang === "ru" ? "[Введите сообщение или выберите файл]" : "[Type a message or pick a file]");
    return;
  }

  let peerEncPublicJwk = peerPublicKeyMap.get(to);
  if (!peerEncPublicJwk) {
    const trusted = await window.trustApi.trustGet(to);
    if (trusted && trusted.encPublicJwk) {
      peerPublicKeyMap.set(to, trusted.encPublicJwk);
      peerEncPublicJwk = trusted.encPublicJwk;
    }
  }
  if (!peerEncPublicJwk) {
    addSystemMessage(`[Peer key unknown for ${to}]`);
    sendAnnounce();
    return;
  }

  try {
    const outgoingPayload = {
      text,
      replyTo: replyDraft?.msgId || "",
      replyPreview: replyDraft?.preview || "",
      forwardedFrom: "",
      attachment: draftAttachment || null
    };
    const encrypted = await encryptForPeer(JSON.stringify(outgoingPayload), peerEncPublicJwk);
    const msgId = createMsgId();
    const replyTo = replyDraft?.msgId || lastIncomingByPeer.get(to) || "";
    const replyPreview = replyDraft?.preview || "";

    const row = {
      msgId,
      direction: "out",
      peerId: to,
      text,
      status: "sent",
      createdAt: Date.now(),
      replyTo,
      replyPreview,
      forwardedFrom: "",
      attachment: draftAttachment || null
    };
    historyRows.push(row);
    indexMessage(row);
    renderMessages();

    await saveLocalHistory({
      chatKey: chatKeyFor(myIdentity.fingerprint, to),
      direction: "out",
      peerId: to,
      text,
      createdAt: row.createdAt,
      msgId,
      status: "sent",
      replyTo,
      replyPreview,
      forwardedFrom: "",
      attachment: draftAttachment || null
    });

    const packet = {
      type: "private_message_v3",
      msgId,
      replyTo,
      from: myIdentity.fingerprint,
      to,
      fromEncPublicJwk: myIdentity.encPublicJwk,
      toEncPublicJwk: peerEncPublicJwk,
      ...encrypted
    };
    enqueueOutbox(packet);
    processOutbox();

    inputEl.value = "";
    clearReplyDraft();
    clearDraftAttachment();
    updatePeerHeader();
  } catch {
    addSystemMessage("[Cannot encrypt message]");
  }
});
