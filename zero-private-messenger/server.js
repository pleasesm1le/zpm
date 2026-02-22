const http = require("http");
const https = require("https");
const fs = require("fs");
const path = require("path");
const WebSocket = require("ws");

const HTTP_PORT = 3000;
const HTTPS_PORT = 3443;
const publicDir = path.join(__dirname, "public");

function buildRtcConfig() {
  const iceServers = [{ urls: "stun:stun.l.google.com:19302" }];
  const turnUrlsRaw = String(process.env.TURN_URLS || process.env.TURN_URL || "").trim();
  const turnUsername = String(process.env.TURN_USERNAME || "").trim();
  const turnCredential = String(process.env.TURN_CREDENTIAL || "").trim();
  if (turnUrlsRaw && turnUsername && turnCredential) {
    const urls = turnUrlsRaw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (urls.length) {
      iceServers.push({
        urls,
        username: turnUsername,
        credential: turnCredential
      });
    }
  } else if (process.env.NODE_ENV !== "production" || String(process.env.ALLOW_PUBLIC_TURN_FALLBACK || "") === "1") {
    // Development fallback TURN so calls can work without manual env setup.
    // Do not use this in privacy-sensitive production environments.
    iceServers.push({
      urls: [
        "turn:openrelay.metered.ca:80?transport=udp",
        "turn:openrelay.metered.ca:3478?transport=udp",
        "turn:openrelay.metered.ca:80?transport=tcp",
        "turn:openrelay.metered.ca:443?transport=tcp",
        "turn:openrelay.metered.ca:3478?transport=tcp",
        "turns:openrelay.metered.ca:5349?transport=tcp",
        "turns:openrelay.metered.ca:443?transport=tcp"
      ],
      username: "openrelayproject",
      credential: "openrelayproject"
    });
  }
  return { iceServers };
}

const tls = {
  key: fs.readFileSync(path.join(__dirname, "localhost+2-key.pem")),
  cert: fs.readFileSync(path.join(__dirname, "localhost+2.pem"))
};

const requestHandler = (req, res) => {
  const url = new URL(req.url, `https://${req.headers.host}`);
  const pathname = url.pathname;
  if (pathname === "/rtc-config") {
    res.writeHead(200, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, no-cache, must-revalidate",
      Pragma: "no-cache",
      Expires: "0"
    });
    res.end(JSON.stringify(buildRtcConfig()));
    return;
  }
  const filePath = pathname === "/" ? path.join(publicDir, "index.html") : path.join(publicDir, pathname);

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }

    const isJs = filePath.endsWith(".js");
    const isCss = filePath.endsWith(".css");
    const isJson = filePath.endsWith(".json");
    const contentType = isJs
      ? "application/javascript"
      : isCss
        ? "text/css"
        : isJson
          ? "application/json"
          : "text/html";

    res.writeHead(200, {
      "Content-Type": contentType,
      "Cache-Control": "no-store, no-cache, must-revalidate",
      Pragma: "no-cache",
      Expires: "0"
    });
    res.end(data);
  });
};

const httpsServer = https.createServer(tls, requestHandler);

const wss = new WebSocket.Server({ server: httpsServer });
const sessionBySocket = new Map();

function rawToUtf8(rawMessage) {
  if (typeof rawMessage === "string") return rawMessage;
  if (Buffer.isBuffer(rawMessage)) return rawMessage.toString("utf8");
  if (Array.isArray(rawMessage)) return Buffer.concat(rawMessage).toString("utf8");
  if (rawMessage instanceof ArrayBuffer) return Buffer.from(rawMessage).toString("utf8");
  return Buffer.from(rawMessage).toString("utf8");
}

function broadcastSessions() {
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      const own = sessionBySocket.get(client);
      if (!own || !own.accountId) {
        client.send(JSON.stringify({ type: "sessions_v1", sessions: [] }));
        return;
      }
      const sessions = Array.from(sessionBySocket.values())
        .filter((s) => s.accountId === own.accountId)
        .map((s) => ({
          deviceId: s.deviceId,
          displayName: s.displayName || "",
          userAgent: s.userAgent || "",
          connectedAt: s.connectedAt,
          avatarDataUrl: s.avatarDataUrl || ""
        }));
      client.send(JSON.stringify({ type: "sessions_v1", sessions }));
    }
  });
}

wss.on("connection", (socket) => {
  socket.on("close", () => {
    if (sessionBySocket.has(socket)) {
      sessionBySocket.delete(socket);
      broadcastSessions();
    }
  });

  socket.on("message", (rawMessage, isBinary) => {
    try {
      const text = rawToUtf8(rawMessage);
      const packet = JSON.parse(text);
      if (packet && packet.type === "announce_v1" && packet.from) {
        sessionBySocket.set(socket, {
          accountId: String(packet.accountId || ""),
          deviceId: String(packet.from),
          displayName: String(packet.displayName || ""),
          avatarDataUrl: String(packet.avatarDataUrl || ""),
          userAgent: String(packet.userAgent || ""),
          connectedAt: Date.now()
        });
        broadcastSessions();
      }
    } catch {
      // Non-JSON payloads are still valid chat transport.
    }

    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(rawMessage, { binary: isBinary });
      }
    });
  });
});

httpsServer.listen(HTTPS_PORT, () => {
  console.log(`HTTPS server running on https://localhost:${HTTPS_PORT}`);
});

http.createServer((req, res) => {
  const host = (req.headers.host || "").split(":")[0] || "localhost";
  const location = `https://${host}:${HTTPS_PORT}${req.url || "/"}`;
  res.writeHead(301, { Location: location });
  res.end();
}).listen(HTTP_PORT, () => {
  console.log(`HTTP redirect on http://localhost:${HTTP_PORT}`);
});
