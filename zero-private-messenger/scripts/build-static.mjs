import fs from "fs";
import path from "path";

const root = process.cwd();
const publicDir = path.join(root, "public");
const distDir = path.join(root, "dist");
const signalingUrl = (process.env.SIGNALING_URL || "").trim();

function rmrf(target) {
  fs.rmSync(target, { recursive: true, force: true });
}

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const dstPath = path.join(dst, entry.name);
    if (entry.isDirectory()) copyDir(srcPath, dstPath);
    else fs.copyFileSync(srcPath, dstPath);
  }
}

rmrf(distDir);
copyDir(publicDir, distDir);

const cfgPath = path.join(distDir, "config.js");
const cfg = `window.__ZPM_CONFIG__ = ${JSON.stringify({ signalingUrl }, null, 2)};\n`;
fs.writeFileSync(cfgPath, cfg, "utf8");
fs.writeFileSync(path.join(distDir, ".nojekyll"), "", "utf8");

console.log(`Static build ready: ${distDir}`);
if (signalingUrl) {
  console.log(`Configured signalingUrl=${signalingUrl}`);
} else {
  console.log("No SIGNALING_URL set. Frontend will use same-origin WebSocket.");
}

