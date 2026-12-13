import http from "node:http";
import assert from "node:assert/strict";
import { WebSocket } from "ws";
import { setTimeout as delay } from "node:timers/promises";
// This loopback-only relay drives the other seats in disposable rooms.
// The two Safari roles use the public controls directly.
const base = process.argv[2];
assert(
  [
    "http://127.0.0.1:3191",
    "https://aldeia-adormece-dc.azurewebsites.net",
  ].includes(base),
);
const names = [
  "Marta",
  "Duarte",
  "Bruna",
  "Lara",
  "Nuno",
  "Teresa",
  "Rita",
  "Joao",
];
let clients = [],
  host;
const until = async (fn) => {
  for (let i = 0; i < 200; i++) {
    if (fn()) return;
    await delay(35);
  }
  throw Error("Timeout: " + fn);
};
async function connect(msg) {
  const ws = new WebSocket(base.replace(/^http/, "ws") + "/ws");
  const p = { ws };
  ws.on("message", (raw) => {
    const m = JSON.parse(raw);
    if (m.type === "state") p.s = m.state;
    if (m.type === "session") p.code = m.code;
    if (m.type === "error") p.err = m.message;
  });
  await new Promise((ok, no) => {
    ws.once("open", ok);
    ws.once("error", no);
  });
  await send(p, msg);
  return p;
}
async function send(p, msg) {
  const before = p.s;
  p.ws.send(JSON.stringify(msg));
  await until(() => p.err || p.s !== before);
  if (p.err) throw Error(p.err);
}
const reset = () => {
  host?.ws.close();
  for (const c of clients) c.ws.close();
  clients = [];
  host = null;
};
const wolves = () => clients.filter((c) => c.s.pack);
async function pack(c, to = "none") {
  await send(c, { type: "packVote", round: c.s.round, target: to });
}
async function lock(c) {
  await send(c, {
    type: "packConfirm",
    round: c.s.round,
    version: c.s.pack.version,
  });
}
const action = (action) => send(host, { type: "action", action });
async function run(path) {
  const [op, code] = path.split("/");
  console.log(new Date().toISOString(), op);
  switch (op) {
    case "join":
    case "create": {
      reset();
      let room = code;
      if (op === "create") {
        host = await connect({ type: "create", name: "Safari - jogador" });
        room = host.code;
      }
      assert.match(room, /^\d{6}$/);
      for (let name of names.slice(0, host ? 7 : 8))
        clients.push(await connect({ type: "join", code: room, name }));
      return room;
    }
    case "split": {
      await until(() => wolves().length === 2);
      const [a, b] = wolves();
      await pack(a, a.s.pack.targets[0].id);
      await pack(b);
      break;
    }
    case "agree": {
      const [a, b] = wolves();
      await pack(a);
      await until(() => b.s.pack.consensus);
      await lock(b);
      break;
    }
    case "lock":
      await lock(wolves()[0]);
      break;
    case "seer": {
      await until(() => clients.some((c) => c.s.myAction?.id === "vidente"));
      const s = clients.find((c) => c.s.myAction?.id === "vidente");
      await send(s, {
        type: "powerChoice",
        key: s.s.myAction.key,
        targets: [s.s.myAction.targets[0].id],
      });
      break;
    }
    case "votes": {
      await until(() => clients.every((c) => c.s.phase === "vote"));
      for (const c of clients)
        await send(c, { type: "vote", target: clients[0].s.me.id });
      break;
    }
    case "start": {
      await until(() => host.s.players.length === 8);
      await action("start");
      await until(() => clients.every((c) => c.s.phase === "night"));
      const role = host.s.players.find((p) => p.name === "Safari").role;
      console.log("Role", role);
      for (const c of wolves()) await pack(c);
      return role;
    }
    case "night": {
      const safari = host.s.players.find((p) => p.name === "Safari");
      if (safari.role === "lobeco")
        await until(() => host.s.pack.confirmations.includes(safari.id));
      for (const c of wolves()) await lock(c);
      await until(() => host.s.pack?.locked);
      await action("advance");
      await until(() => clients.every((c) => !c.s.pack));
      await until(() => host.s.step?.id === "vidente");
      if (safari.role !== "vidente")
        await until(() => clients.some((c) => c.s.myAction?.id === "vidente"));
      const s = clients.find((c) => c.s.myAction?.id === "vidente");
      if (s)
        await send(s, {
          type: "powerChoice",
          key: s.s.myAction.key,
          targets: [s.s.myAction.targets[0].id],
        });
      break;
    }
    case "morning":
      await until(() => host.s.powerTurn?.ready);
      await action("advance");
      assert.equal(host.s.phase, "day");
      break;
    case "open":
      await action("openVote");
      break;
    case "first":
    case "second": {
      const p = host.s.players.find((p) => p.name === "Safari");
      await until(
        () => host.s.votes[p.id] === clients[op === "first" ? 0 : 1].s.me.id,
      );
      break;
    }
    case "close": {
      for (const c of clients)
        await send(c, { type: "vote", target: clients[1].s.me.id });
      await until(() => host.s.voteCount === 8);
      await action("closeVote");
      assert(!host.s.players.find((p) => p.name === "Duarte").alive);
      break;
    }
    case "end":
      reset();
      break;
    default:
      throw Error(op);
  }
  return "OK";
}
http
  .createServer(async (req, res) => {
    if (req.headers["x-local"] !== "safari-gameplay" || req.method !== "POST") {
      res.writeHead(403);
      res.end();
      return;
    }
    try {
      res.end(await run(req.url.slice(1)));
    } catch (e) {
      console.error(e.message);
      res.writeHead(500);
      res.end("ERR " + e.message);
    }
  })
  .listen(3192, "127.0.0.1", () => console.log("Ready"));
