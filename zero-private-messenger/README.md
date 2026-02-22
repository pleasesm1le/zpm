# Zero Private Messenger

Privacy-first web messenger with:
- E2EE 1:1 chat
- Local-first trust model
- WebRTC audio/video calls
- Mobile-first UI (glass style)

## 1. Architecture

- `Browser client (public/*.js)`:
  - Generates/stores local device keys (WebCrypto ECDH).
  - Encrypts messages/actions end-to-end (AES-GCM from ECDH shared key).
  - Stores local history and trusted peers in IndexedDB.
  - Runs WebRTC calls (offer/answer/ICE + diagnostics).
- `Node signaling server (server.js)`:
  - Serves HTTPS static app.
  - Provides `/rtc-config` endpoint (STUN/TURN config).
  - Relays WebSocket packets (chat, typing, receipts, call signaling).
  - Tracks active sessions for same account ID.

Server does **not** decrypt chat payloads and cannot read call metadata inside encrypted `private_action_v1` payloads.

## 2. Technology choices

- Frontend: Vanilla JS + Web APIs
  - Chosen for minimal dependencies and full control.
- Realtime transport: WebSocket (`ws`)
  - Simple and reliable signaling channel.
- Media: WebRTC
  - Native browser stack for audio/video calls.
- Crypto: WebCrypto (ECDH + AES-GCM)
  - Browser-native E2EE, no external crypto backend.
- Storage: IndexedDB
  - Offline-safe history + trust graph.

## 3. Project structure

- `/Users/sergejlinkov/Documents/New project/zero-private-messenger/server.js` - HTTPS/WSS signaling + static hosting
- `/Users/sergejlinkov/Documents/New project/zero-private-messenger/public/index.html` - UI layout
- `/Users/sergejlinkov/Documents/New project/zero-private-messenger/public/styles.css` - responsive UI/theme
- `/Users/sergejlinkov/Documents/New project/zero-private-messenger/public/app.js` - chat state, E2EE flow, UI orchestration
- `/Users/sergejlinkov/Documents/New project/zero-private-messenger/public/call.js` - call lifecycle, WebRTC, stats, controls
- `/Users/sergejlinkov/Documents/New project/zero-private-messenger/public/history.js` - local message history storage
- `/Users/sergejlinkov/Documents/New project/zero-private-messenger/public/trust.js` - trusted contact key store
- `/Users/sergejlinkov/Documents/New project/zero-private-messenger/public/identity.js` - device identity keys
- `/Users/sergejlinkov/Documents/New project/zero-private-messenger/public/account.js` - local profile/account model

## 4. Key code points

- Call ICE race-condition fix:
  - `/Users/sergejlinkov/Documents/New project/zero-private-messenger/public/call.js`
  - Remote ICE is now processed/buffered **before** strict active-call guard.
  - Prevents losing candidates during incoming ring/accept window.
- TURN config endpoint:
  - `/Users/sergejlinkov/Documents/New project/zero-private-messenger/server.js` route `/rtc-config`
- Outbox retry queue:
  - `/Users/sergejlinkov/Documents/New project/zero-private-messenger/public/app.js` (`enqueueOutbox`, `processOutbox`)

## 5. Local run

1. Go to project:
   - `cd "/Users/sergejlinkov/Documents/New project/zero-private-messenger"`
2. Install deps:
   - `npm install`
3. Start server:
   - `npm run dev`
4. Open:
   - `https://localhost:3443`
5. On phone (same Wi-Fi), open:
   - `https://<your-lan-ip>:3443`

Optional client override:
- `https://your-app-url/?ws=wss://signal.itp.com`
- or set `window.__ZPM_CONFIG__.signalingUrl` in `public/config.js`

## 6. Production deployment

Recommended topology:
- `frontend + signaling` on one Node instance behind Nginx/Caddy.
- Domain examples:
  - app: `https://itp.com`
  - websocket: `wss://itp.com` (same host)

Important:
- GitHub Pages can host only static frontend.
- WebSocket signaling (`server.js`) and TURN must run on a separate server (VPS/Cloud/Render/Fly/etc).

### 6.1 Environment variables

Set on server:
- `TURN_URLS` (comma-separated, e.g. `turn:turn.itp.com:3478?transport=udp,turns:turn.itp.com:5349?transport=tcp`)
- `TURN_USERNAME`
- `TURN_CREDENTIAL`

### 6.2 HTTPS + reverse proxy

Use Caddy or Nginx with Let’s Encrypt certificate auto-renewal.

Example Caddyfile:

```caddy
itp.com {
  reverse_proxy 127.0.0.1:3443
}
```

### 6.3 TURN for production

Use your own coturn server:
- force long-term credentials
- rotate credentials regularly
- monitor relay usage and packet loss

## 7. iOS-wrapper readiness

Current web app is ready to be wrapped later:
- WKWebView wrapper (native shell) for fast iOS packaging.
- React Native WebView wrapper if you want shared mobile shell logic.
- Keep HTTPS + WSS origin stable to avoid WebRTC permission/runtime issues.

## 8. Production readiness checklist

- [ ] HTTPS enabled with valid public cert
- [ ] TURN configured with private credentials (not public relay)
- [ ] 2-device tests: chat, typing, receipts, calls
- [ ] WebRTC stats checked under weak network (RTT/jitter/loss)
- [ ] Reconnect tested (Wi-Fi off/on during call)
- [ ] Browser permissions tested (camera/mic denied/allowed)
- [ ] Backup/rollback plan for server deploy
- [ ] Log retention policy without storing message plaintext

## 9. GitHub Pages deployment

### 9.1 Build static client

```bash
cd "/Users/sergejlinkov/Documents/New project/zero-private-messenger"
npm install
SIGNALING_URL="wss://signal.itp.com" npm run build
```

This creates `/dist` with:
- static app
- generated `config.js` with signaling URL
- `.nojekyll`

### 9.2 Automatic deployment via GitHub Actions

Workflow file:
- `/Users/sergejlinkov/Documents/New project/zero-private-messenger/.github/workflows/pages.yml`

Steps:
1. Push to `main`
2. In GitHub repo Settings -> Pages, select GitHub Actions source
3. In GitHub repo Settings -> Secrets and variables -> Actions -> Variables, add:
   - `SIGNALING_URL = wss://signal.itp.com`
4. Wait for workflow deploy

### 9.3 Manual gh-pages deploy (optional)

```bash
npm run deploy:gh-pages
```

## 10. TURN and signaling hard requirements

- TURN is mandatory for production calls:
  - configure `TURN_URLS`, `TURN_USERNAME`, `TURN_CREDENTIAL`
- Always use `wss://` for signaling
- Always use HTTPS for frontend
- Do not use public demo TURN credentials in production
