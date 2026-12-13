import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { once } from "node:events";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { WebSocket } from "ws";

const key = () => randomBytes(32).toString("hex");
const action = (action, data = {}) => ({ type: "action", action, data });
const envelope = ({ sync }, command) => ({
  ...command,
  delivery: { ...sync, id: key() },
});
const count = ({ state }, kind) =>
  state.decisionHistory.filter((d) => d.kind === kind).length;

async function table(t) {
  const dir = await mkdtemp(path.join(os.tmpdir(), "aldeia-delivery-"));
  const clients = new Set();
  let server;
  async function boot() {
    server = spawn(process.execPath, ["server/index.js"], {
      env: {
        ...process.env,
        PORT: "3233",
        NODE_ENV: "production",
        DATA_DIR: dir,
      },
      stdio: ["ignore", "pipe", "inherit"],
    });
    await Promise.race([
      once(server.stdout, "data"),
      once(server, "exit").then(() => {
        throw Error("Servidor não arrancou");
      }),
    ]);
  }
  async function stop() {
    for (const ws of clients) ws.terminate();
    if (server?.exitCode === null) {
      const exited = once(server, "exit");
      server.kill("SIGTERM");
      await exited;
    }
  }
  t.after(async () => {
    await stop();
    await rm(dir, { recursive: true, force: true });
  });
  await boot();
  async function connect() {
    const ws = new WebSocket("ws://127.0.0.1:3233/ws");
    clients.add(ws);
    ws.on("close", () => clients.delete(ws));
    await once(ws, "open");
    return ws;
  }
  async function request(ws, data, expected = "state") {
    let session;
    const reply = new Promise((resolve, reject) => {
      ws.once("error", reject);
      function receive(raw) {
        const m = JSON.parse(raw);
        if (m.type === "session") {
          session = { type: "resume", code: m.code, token: m.token };
          return;
        }
        ws.off("message", receive);
        ws.off("error", reject);
        resolve({ ...m, session });
      }
      ws.on("message", receive);
    });
    ws.send(JSON.stringify(data));
    const m = await reply;
    assert.equal(m.type, expected, m.message || data.type);
    if (expected === "error") assert.equal(session, undefined);
    else {
      assert.match(m.sync.turn, /^[a-f0-9]{64}$/);
      if (data.delivery) assert.equal(m.sync.last, data.delivery.id);
    }
    return m;
  }
  // Authenticate on a fresh socket before each command. A broadcast queued
  // on the old connection can never be mistaken for an acknowledgement.
  async function read(entry, expected) {
    const ws = await connect();
    try {
      return await request(ws, entry, expected);
    } finally {
      ws.terminate();
    }
  }
  async function send(session, data, expected) {
    const ws = await connect();
    try {
      const current = await request(ws, session);
      return await request(
        ws,
        typeof data === "function" ? data(current) : data,
        expected,
      );
    } finally {
      ws.terminate();
    }
  }
  const play = (session, data) => send(session, (m) => envelope(m, data));
  const host = (await read({ type: "create", name: "Aldeia" })).session;
  const join = (name) => ({
    type: "join",
    name,
    code: host.code,
    joinKey: key(),
  });
  const restart = async () => {
    await stop();
    await boot();
  };
  // Stop reading before sending. The host sees the committed mutation while
  // its author loses the reply, even when both sockets are on localhost.
  async function loseReply(data, session) {
    const player = await connect();
    if (session) await request(player, session);
    player.pause();
    let received = false;
    player.on("message", () => (received = true));
    const observer = await connect();
    await request(observer, host);
    const committed = once(observer, "message");
    player.send(JSON.stringify(data));
    const response = JSON.parse((await committed)[0]);
    assert.equal(received, false);
    player.terminate();
    observer.terminate();
    return response;
  }
  return { dir, loseReply, restart, read, send, play, host, join };
}

test(
  "entrada perdida antes da sessão, reinício, nova partida e privacidade",
  { timeout: 20000 },
  async (t) => {
    const { dir, loseReply, restart, read, send, play, host, join } =
      await table(t);
    const entry = join("Joana");
    const { state, sync } = await loseReply(entry);
    assert.equal(sync.last, null);
    assert.equal(state.players.length, 1);
    await restart();

    const [a, b] = await Promise.all([read(entry), read(entry)]);
    assert.deepEqual(a.session, b.session);
    assert.equal(a.state.me.id, state.players[0].id);
    assert.equal(a.sync.last, null);
    assert.equal(count(await read(host), "join"), 1);
    const disk = await readFile(path.join(dir, "rooms.json"), "utf8");
    assert.ok(!disk.includes(entry.joinKey));
    const hash = createHash("sha256").update(entry.joinKey).digest("hex");
    for (const view of [state, a.state, b.state, (await read(host)).state]) {
      const json = JSON.stringify(view);
      for (const secret of [entry.joinKey, hash, a.session.token, host.token])
        assert.ok(!json.includes(secret));
    }
    await read({ ...entry, name: "João" }, "error");
    await read(join("Joana"), "error");
    for (const joinKey of [
      null,
      "",
      42,
      [key()],
      "0".repeat(63),
      "A".repeat(64),
      "z".repeat(64),
    ])
      await read({ ...join("Ana"), joinKey }, "error");
    // Legacy clients can still enter and play without a delivery envelope.
    const legacy = await read({ type: "join", code: host.code, name: "Rui" });
    assert.equal(legacy.state.players.length, 2);
    await send(host, action("add", { name: "Bia" }));
    for (let i = 3; i < 8; i++) await read(join("Pessoa " + i));
    const lateStart = envelope(await read(host), action("start"));
    const extra = join("Rita");
    const guest = await read(extra);
    await send(host, lateStart, "error");
    await play(host, action("remove", { id: guest.state.me.id }));
    await read(extra, "error");
    assert.ok((await read(guest.session, "error")).invalidSession);
    await play(host, action("start"));
    assert.deepEqual((await read(entry)).session, a.session);
    await play(host, action("reset"));
    await restart();
    await read(extra, "error");
    const recovered = await read(entry);
    assert.deepEqual(recovered.session, a.session);
    assert.equal(recovered.state.players.length, 8);
    assert.equal(recovered.state.phase, "lobby");
  },
);

test(
  "confirmações privadas após reconexão, poderes, votação e desempate",
  { timeout: 30000 },
  async (t) => {
    const { loseReply, restart, read, send, play, host, join } = await table(t);
    const sessions = new Map();
    for (let i = 0; i < 8; i++) {
      const { state, session } = await read(join("Pessoa " + i));
      sessions.set(state.me.id, session);
    }
    const before = await read(host);
    const start = envelope(before, action("start"));
    for (const delivery of [
      null,
      {},
      { ...start.delivery, id: "x" },
      { ...start.delivery, turn: key() },
      { ...start.delivery, last: key() },
    ])
      await send(host, { ...start, delivery }, "error");
    const started = await send(host, start);
    assert.equal(count(await send(host, start), "host:start"), 1);
    const { players } = started.state;
    const wolves = players
      .filter((p) => p.team === "lobos")
      .map((p) => sessions.get(p.id));
    const seer = sessions.get(players.find((p) => p.role === "vidente").id);
    const [a, b] = players
      .filter((p) => p.role === "aldeao")
      .map((p) => sessions.get(p.id));
    const [x, y] = players.map((p) => p.id);
    const vote = { type: "packVote", round: 1, target: "none" };
    const ballots = await Promise.all(
      wolves.map(async (w) => envelope(await read(w), vote)),
    );
    for (const [i, wolf] of wolves.entries()) {
      await send(wolf, ballots[i]);
      await send(wolf, ballots[i]);
    }
    const pack = await read(host);
    assert.equal(count(pack, "packVote"), wolves.length);
    for (const wolf of wolves) {
      const confirmation = envelope(await read(wolf), {
        type: "packConfirm",
        round: 1,
        version: pack.state.pack.version,
      });
      await send(wolf, confirmation);
      await send(wolf, confirmation);
    }
    const locked = await read(host);
    assert.ok(locked.state.pack.locked);
    assert.equal(count(locked, "packConfirm"), wolves.length);
    assert.equal((await read(a)).state.pack, undefined);
    const advance = envelope(locked, action("advance"));
    await send(host, advance);
    const turn = await read(seer);
    const choice = envelope(turn, {
      type: "powerChoice",
      key: turn.state.myAction.key,
      targets: [x],
    });
    const committed = await loseReply(choice, seer);
    assert.ok(committed.state.powerTurn.ready);
    await restart();
    const restored = await send(seer, choice);
    assert.deepEqual(restored.state.myAction.choice.targets, [x]);
    // A retry of the previous narration command must not apply the now-ready power.
    const stillWaiting = await send(host, advance);
    assert.equal(stillWaiting.state.step.id, "vidente");
    assert.equal(stillWaiting.state.powerTurn.ready, true);
    assert.equal(count(stillWaiting, "powerChoice"), 1);
    const other = await read(a);
    assert.equal(other.state.myAction, null);
    assert.equal(other.sync.last, null);
    assert.ok(
      !JSON.stringify([other, stillWaiting, committed]).includes(
        choice.delivery.id,
      ),
    );
    const day = await play(host, action("advance"));
    assert.equal(day.state.phase, "day");
    assert.equal((await read(seer)).state.me.visions.length, 1);
    assert.equal((await read(a)).state.me.visions, undefined);

    const election = await play(host, action("openBadgeElection"));
    const badge = envelope(await read(a), {
      type: "badgeVote",
      key: election.state.badgeElection.key,
      target: x,
    });
    await send(a, badge);
    await send(a, badge);
    assert.equal(count(await read(host), "badgeVote"), 1);
    await play(host, action("cancelBadgeElection"));
    await play(host, action("openVote"));
    const first = await read(a);
    const old = envelope(first, { type: "vote", target: x });
    const concurrent = envelope(await read(b), { type: "vote", target: y });
    const voted = await send(a, old);
    await send(a, envelope(first, { type: "vote", target: y }), "error");
    const earlyClose = envelope(await read(host), action("closeVote"));
    await send(b, concurrent);
    await send(host, earlyClose, "error");
    const tie = await read(host);
    assert.equal(count(tie, "vote"), 2);
    const close = envelope(tie, action("closeVote"));
    await send(host, close);
    const runoff = await send(host, close);
    assert.ok(runoff.state.runoff);
    assert.equal(runoff.state.phase, "vote");
    assert.notEqual(runoff.sync.turn, tie.sync.turn);
    assert.equal(count(runoff, "voteResult"), 1);
    // This unsent vote has the correct previous receipt but belongs to ballot 1.
    await send(a, envelope(voted, { type: "vote", target: x }), "error");
    assert.equal((await send(a, old)).state.voteCount, 0);
    await play(a, { type: "vote", target: x });
    await play(b, { type: "vote", target: y });
    const end = await play(host, action("closeVote"));
    assert.equal(end.state.phase, "day");
    assert.ok(end.state.players.every((p) => p.alive));
    assert.equal(count(end, "vote"), 4);
  },
);
