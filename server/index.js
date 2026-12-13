import {
  alreadyApplied,
  joinHash,
  recordReceipt,
  syncFor,
} from "./delivery.js";
import http from "node:http";
import { openStore } from "./storage.js";
import os from "node:os";
import { WebSocketServer } from "ws";
import { createHash, randomInt } from "node:crypto";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { createReadStream } from "node:fs";
import {
  createGame,
  addPlayer,
  action,
  vote,
  badgeVote,
  view,
  packAction,
  submitPower,
} from "./game.js";
const port = Number(process.env.PORT || 3017),
  production = process.env.NODE_ENV === "production";
const dataDir = path.resolve(process.env.DATA_DIR || ".data");
const store = await openStore(dataDir);
const rooms = store.rooms,
  clients = new Set();
let operations = Promise.resolve();
let draining = false,
  storageHealthy = true;
const configuredUrl =
  process.env.PUBLIC_URL ||
  (process.env.WEBSITE_HOSTNAME
    ? `https://${process.env.WEBSITE_HOSTNAME}`
    : null);
const publicUrl = configuredUrl ? new URL(configuredUrl).origin : null;
if (publicUrl && !/^https?:/.test(publicUrl))
  throw Error("PUBLIC_URL tem de usar HTTP ou HTTPS.");
async function commit(g) {
  const snapshot = new Map(rooms);
  snapshot.set(g.code, g);
  try {
    await store.save(snapshot);
    storageHealthy = true;
  } catch {
    storageHealthy = false;
    console.error("Falha na persistência das salas.");
    throw Error("Não foi possível guardar a jogada. Tenta novamente.");
  }
  rooms.set(g.code, g);
}

// Called inside the same serial queue as commit. A retry can arrive on a
// different socket, including while the first write is still in progress.
async function createOrRecoverRoom({ name, createKey }) {
  const title =
    String(name || "")
      .trim()
      .slice(0, 40) || "A tua aldeia";
  let digest;
  // Older clients send no key. A key is a private recovery credential, never
  // a room code, a public request ID or a field in a player's projection.
  if (createKey !== undefined) {
    if (typeof createKey !== "string" || !/^[0-9a-f]{64}$/.test(createKey))
      throw Error("Pedido de criação inválido.");
    digest = createHash("sha256").update(createKey).digest("hex");
    for (const room of rooms.values()) {
      if (room.creationHash !== digest) continue;
      if (room.name !== title) throw Error("O nome da aldeia mudou.");
      return room;
    }
  }
  if (rooms.size >= 2000) throw Error("O servidor está cheio.");
  let code;
  do {
    code = String(randomInt(100000, 1000000));
  } while (rooms.has(code));
  const room = createGame(code, title);
  if (digest) room.creationHash = digest;
  await commit(room);
  return room;
}
const vite = production
  ? null
  : await (
      await import("vite")
    ).createServer({
      server: {
        middlewareMode: true,
        fs: {
          deny: [
            "**/.data/**",
            "**/.git/**",
            "**/.env*",
            "**/server/**",
            "**/tests/**",
          ],
        },
      },
      appType: "spa",
    });
const mime = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".pdf": "application/pdf",
  ".mp3": "audio/mpeg",
};
const server = http.createServer(async (req, res) => {
  if (req.url === "/health") {
    const ok = !draining && storageHealthy;
    res.writeHead(ok ? 200 : 503, {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    });
    res.end(JSON.stringify({ ok }));
    return;
  }
  if (vite) {
    if (/(?:^|\/)(?:\.data|\.git|server|tests)(?:\/|$)/.test(req.url)) {
      res.writeHead(403);
      res.end("Forbidden");
      return;
    }
    vite.middlewares(req, res);
    return;
  }
  try {
    const url = new URL(req.url, "http://localhost");
    let file = path.resolve("dist", "." + decodeURIComponent(url.pathname));
    if (!file.startsWith(path.resolve("dist") + path.sep))
      file = path.resolve("dist/index.html");
    if (file.endsWith(".mp3")) {
      const info = await stat(file);
      const range = req.headers.range;
      const match = range?.match(/^bytes=(\d+)-(\d*)$/);
      const start = match ? Number(match[1]) : 0;
      const end =
        match && match[2]
          ? Math.min(Number(match[2]), info.size - 1)
          : info.size - 1;
      if (range && (!match || start > end || start >= info.size)) {
        res.writeHead(416, { "Content-Range": `bytes */${info.size}` });
        res.end();
        return;
      }
      res.writeHead(match ? 206 : 200, {
        "Content-Type": "audio/mpeg",
        "Accept-Ranges": "bytes",
        "Content-Length": end - start + 1,
        ...(match
          ? { "Content-Range": `bytes ${start}-${end}/${info.size}` }
          : {}),
      });
      createReadStream(file, { start, end }).pipe(res);
      return;
    }
    let bytes;
    try {
      bytes = await readFile(file);
    } catch {
      if (path.extname(url.pathname)) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      file = path.resolve("dist/index.html");
      bytes = await readFile(file);
    }
    res.writeHead(200, {
      "Content-Type": mime[path.extname(file)] || "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
    });
    res.end(bytes);
  } catch {
    res.writeHead(400);
    res.end("Bad request");
  }
});
const wss = new WebSocketServer({ noServer: true, maxPayload: 16384 });
server.on("upgrade", (req, socket, head) => {
  if (draining || req.url !== "/ws") return socket.destroy();
  const origin = req.headers.origin;
  try {
    if (
      origin &&
      new URL(origin).origin !==
        (publicUrl || new URL(origin).protocol + "//" + req.headers.host)
    ) {
      socket.destroy();
      return;
    }
  } catch {
    socket.destroy();
    return;
  }
  wss.handleUpgrade(req, socket, head, (ws) => wss.emit("connection", ws, req));
});
const send = (ws, data) => {
  if (ws.readyState === 1) ws.send(JSON.stringify(data));
};
function sendState(c, g) {
  send(c, {
    type: "state",
    state: { ...view(g, c.token), inviteBase: c.inviteBase },
    sync: syncFor(g, c.token),
    canPing: true,
  });
}
function broadcast(g) {
  for (const c of clients)
    if (c.code === g.code) {
      try {
        sendState(c, g);
      } catch {
        send(c, { type: "revoked" });
        c.code = null;
      }
    }
}
wss.on("connection", (ws, req) => {
  const addresses = Object.values(os.networkInterfaces())
    .flat()
    .filter((a) => a.family === "IPv4" && !a.internal)
    .map((a) => a.address);
  const lan =
    addresses.find((a) => a.startsWith("192.168.")) ||
    addresses.find((a) => a.startsWith("10.")) ||
    addresses.find((a) => /^172\.(1[6-9]|2[0-9]|3[01])\./.test(a));
  ws.inviteBase =
    publicUrl ||
    (/^(localhost|127\.0\.0\.1)(:|$)/.test(req.headers.host) && lan
      ? `http://${lan}:${port}`
      : req.headers.origin || `http://${req.headers.host}`);
  clients.add(ws);
  ws.count = 0;
  ws.window = Date.now();
  ws.alive = true;
  ws.on("pong", () => {
    ws.alive = true;
  });
  ws.on("message", (raw) => {
    if (draining)
      return send(ws, {
        type: "error",
        message: "Servidor a reiniciar. Aguarda a reconexão.",
      });
    // Bound accepted work before enqueuing, including while storage is slow.
    if (Date.now() - ws.window > 10000) {
      ws.count = 0;
      ws.window = Date.now();
    }
    if (++ws.count > 100)
      return send(ws, {
        type: "error",
        message: "Demasiados pedidos. Aguarda alguns segundos.",
      });
    operations = operations.then(async () => {
      let m;
      try {
        m = JSON.parse(raw);
        // Browser JS cannot observe the WebSocket protocol's ping frames.
        // A probe never mutates the game or wakes the rest of the table.
        if (m.type === "ping") return send(ws, { type: "pong" });
        let g;
        if (m.type === "create") {
          g = await createOrRecoverRoom(m);
          ws.code = g.code;
          ws.token = g.host;
          send(ws, { type: "session", code: g.code, token: g.host });
        } else if (m.type === "join") {
          g = structuredClone(rooms.get(String(m.code)));
          if (!g)
            throw Error("Não encontrámos essa aldeia. Confirma o código.");
          const digest = joinHash(m.joinKey);
          let p = digest && g.players.find((q) => q.joinHash === digest);
          if (p) {
            if (
              p.name !==
              String(m.name || "")
                .trim()
                .slice(0, 24)
            )
              throw Error("O nome do jogador mudou.");
          } else {
            if (digest && g.removedJoins?.[digest] > Date.now())
              throw Error("O narrador retirou-te desta aldeia.");
            p = addPlayer(g, m.name);
            if (digest) p.joinHash = digest;
            await commit(g);
          }
          ws.code = g.code;
          ws.token = p.token;
          send(ws, { type: "session", code: g.code, token: p.token });
        } else if (m.type === "resume") {
          g = rooms.get(String(m.code));
          if (!g) throw Error("Esta aldeia já não está disponível.");
          view(g, m.token);
          ws.code = g.code;
          ws.token = m.token;
        } else {
          g = rooms.get(ws.code);
          if (!g) throw Error("Entra numa aldeia primeiro.");
          if (alreadyApplied(g, ws.token, m)) return sendState(ws, g);
          const draft = structuredClone(g);
          if (m.type === "action") {
            if (ws.token !== g.host)
              throw Error("Só o narrador pode fazer isso.");
            action(draft, m.action, m.data);
          } else if (m.type === "powerChoice") {
            const p = g.players.find((p) => p.token === ws.token);
            if (!p) throw Error("Só os jogadores podem escolher.");
            submitPower(draft, p.id, m);
          } else if (m.type === "packVote" || m.type === "packConfirm") {
            const p = g.players.find((p) => p.token === ws.token);
            if (!p) throw Error("Só os jogadores podem votar.");
            packAction(
              draft,
              p.id,
              m.type === "packVote" ? "vote" : "confirm",
              m,
            );
          } else if (m.type === "badgeVote") {
            const p = g.players.find((p) => p.token === ws.token);
            if (!p) throw Error("Só os jogadores podem votar.");
            badgeVote(draft, p.id, m.key, m.target);
          } else if (m.type === "vote") {
            const p = g.players.find((p) => p.token === ws.token);
            if (!p) throw Error("Só os jogadores podem votar.");
            vote(draft, p.id, m.target);
          } else throw Error("Pedido desconhecido.");
          recordReceipt(draft, ws.token, m.delivery);
          g = draft;
          await commit(g);
        }
        broadcast(g);
      } catch (e) {
        send(ws, {
          type: "error",
          message: e.message,
          ...(m?.type === "resume" && { invalidSession: true }),
        });
      }
    });
  });
  ws.on("close", () => clients.delete(ws));
});
server.listen(port, "0.0.0.0", () =>
  console.log(`A Aldeia Adormece — http://localhost:${port}`),
);

const heartbeat = setInterval(() => {
  for (const ws of clients) {
    if (!ws.alive) {
      ws.terminate();
      continue;
    }
    ws.alive = false;
    ws.ping();
  }
}, 30000);
heartbeat.unref();
async function shutdown() {
  if (draining) return;
  draining = true;
  clearInterval(heartbeat);
  const deadline = setTimeout(() => process.exit(1), 20000);
  deadline.unref();
  server.close();
  await operations;
  for (const ws of clients) ws.close(1001, "Servidor a reiniciar");
  await new Promise((resolve) => wss.close(resolve));
  await vite?.close();
  clearTimeout(deadline);
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
