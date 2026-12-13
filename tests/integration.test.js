import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { WebSocket } from "ws";
import { setTimeout as delay } from "node:timers/promises";
class Client {
  constructor(port, clients) {
    this.clients = clients;
    this.messages = [];
    this.ws = new WebSocket(`ws://localhost:${port}/ws`);
    this.ws.on("message", (raw) => {
      const m = JSON.parse(raw);
      this.messages.push(m);
      if (m.type === "session") this.session = { code: m.code, token: m.token };
      if (m.type === "state") this.state = m.state;
    });
  }
  async open() {
    await new Promise((resolve, reject) => {
      this.ws.once("open", resolve);
      this.ws.once("error", reject);
    });
  }
  async send(data) {
    this.messages = [];
    // Requests are sequential in this test, but every socket receives its own
    // projection. Do not reuse the narrator's previous ballot version when a
    // wolf's response happens to arrive first.
    const pending = this.clients
      .filter((c) => c.ws.readyState === WebSocket.OPEN)
      .map((c) => [c, c.state]);
    this.ws.send(JSON.stringify(data));
    for (let i = 0; i < 200; i++) {
      const m = this.messages.find(
        (m) => m.type === "state" || m.type === "error",
      );
      if (m?.type === "error") return m;
      if (m && pending.every(([c, previous]) => c.state !== previous)) return m;
      await delay(10);
    }
    throw Error("Timeout waiting for room projections after " + data.type);
  }
  close() {
    this.ws.close();
  }
}
test(
  "partida completa: narrador + 8 dispositivos, privacidade, votação, reconexão e persistência",
  { timeout: 30000 },
  async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "aldeia-test-"));
    let server;
    const clients = [];
    const port = 3097;
    async function boot() {
      server = spawn(process.execPath, ["server/index.js"], {
        env: {
          ...process.env,
          PORT: String(port),
          NODE_ENV: "production",
          DATA_DIR: dir,
        },
        stdio: "pipe",
      });
      let logs = "";
      server.stderr.on("data", (d) => (logs += d));
      for (let i = 0; i < 100; i++) {
        try {
          if ((await fetch(`http://localhost:${port}/health`)).ok) return;
        } catch {}
        await delay(30);
      }
      throw Error(logs || "Server failed");
    }
    async function connect() {
      const c = new Client(port, clients);
      await c.open();
      clients.push(c);
      return c;
    }
    try {
      await boot();
      const host = await connect();
      await host.send({ type: "create", name: "Integração" });
      const session = host.session;
      const players = [];
      for (let i = 0; i < 8; i++) {
        const c = await connect();
        await c.send({ type: "join", code: session.code, name: "Pessoa " + i });
        players.push(c);
      }
      assert.equal(host.state.players.length, 8);
      // Each connection must get only its own pong. A probe cannot broadcast
      // a state frame to the table or expose another participant's data.
      for (const c of clients) {
        assert.equal(c.messages.at(-1).canPing, true);
        c.messages.length = 0;
      }
      for (const c of clients) {
        const reply = once(c.ws, "message");
        c.ws.send(JSON.stringify({ type: "ping" }));
        await reply;
      }
      for (const c of clients) assert.deepEqual(c.messages, [{ type: "pong" }]);
      assert.equal(
        (await players[0].send({ type: "action", action: "start" })).type,
        "error",
      );
      await host.send({ type: "action", action: "start" });
      assert.equal(host.state.phase, "night");
      for (const c of players) {
        assert.ok(c.state.me.role);
        assert.ok(c.state.players.every((p) => !p.role));
        assert.ok(!JSON.stringify(c.state).includes(session.token));
        assert.ok(!c.state.privatePlayers);
      }
      await host.send({
        type: "action",
        action: "note",
        data: { text: "Segredo do narrador" },
      });
      assert.ok(
        players.every(
          (c) => !JSON.stringify(c.state).includes("Segredo do narrador"),
        ),
      );
      const resumed = await connect();
      await resumed.send({ type: "resume", ...players[0].session });
      assert.equal(resumed.state.me.id, players[0].state.me.id);
      // Exercise live disagreement, invalid confirmation, reset and recovery
      // through independent sockets before the normal complete-game loop.
      while (host.state.step.id !== "alcateia")
        await host.send({
          type: "action",
          action: "advance",
          data: { targets: [] },
        });
      const wolves = players.filter((c) => c.state.me.team === "lobos");
      const villagers = players.filter((c) => c.state.me.team !== "lobos");
      const first = villagers[0].state.me.id;
      const second = villagers[1].state.me.id;
      await wolves[0].send({ type: "packVote", round: 1, target: first });
      await wolves[1].send({ type: "packVote", round: 1, target: second });
      assert.equal(host.state.pack.consensus, false);
      assert.deepEqual(wolves[0].state.pack.votes, wolves[1].state.pack.votes);
      assert.ok(villagers.every((c) => !c.state.pack));
      assert.equal(
        (
          await wolves[0].send({
            type: "packConfirm",
            round: 1,
            version: host.state.pack.version,
          })
        ).type,
        "error",
      );
      assert.equal(
        (
          await host.send({
            type: "action",
            action: "advance",
            data: { targets: [] },
          })
        ).type,
        "error",
      );
      await wolves[1].send({ type: "packVote", round: 1, target: first });
      await wolves[0].send({
        type: "packConfirm",
        round: 1,
        version: host.state.pack.version,
      });
      assert.equal(host.state.pack.confirmations.length, 1);
      await wolves[1].send({ type: "packVote", round: 1, target: second });
      assert.equal(host.state.pack.confirmations.length, 0);
      for (const wolf of wolves)
        await wolf.send({ type: "packVote", round: 1, target: "none" });
      for (const wolf of wolves)
        await wolf.send({
          type: "packConfirm",
          round: 1,
          version: host.state.pack.version,
        });
      assert.equal(host.state.pack.locked, true);
      assert.equal(
        (await wolves[0].send({ type: "packVote", round: 1, target: first }))
          .type,
        "error",
      );
      const wolfResumed = await connect();
      await wolfResumed.send({ type: "resume", ...wolves[0].session });
      assert.equal(wolfResumed.state.pack.locked, true);
      assert.equal(wolfResumed.state.pack.target, "none");
      await host.send({
        type: "action",
        action: "advance",
        data: { targets: [] },
      });
      while (host.state.phase !== "ended") {
        if (host.state.phase === "night") {
          if (host.state.step.id === "alcateia") {
            const wolves = players.filter(
              (c) => c.state.me.alive && c.state.me.team === "lobos",
            );
            for (const c of wolves)
              await c.send({
                type: "packVote",
                round: host.state.round,
                target: "none",
              });
            for (const c of wolves) {
              const reply = await c.send({
                type: "packConfirm",
                round: host.state.round,
                version: host.state.pack.version,
              });
              assert.equal(reply.type, "state", reply.message);
            }
            assert.equal(host.state.pack.locked, true);
          }
          if (host.state.powerTurn) {
            for (const c of players) {
              if (c.state.myAction && !c.state.myAction.submitted) {
                assert.equal(
                  (
                    await c.send({
                      type: "powerChoice",
                      key: c.state.myAction.key,
                      targets: [],
                    })
                  ).type,
                  "state",
                );
              }
            }
          }
          await host.send({
            type: "action",
            action: "advance",
            data: { targets: [] },
          });
          continue;
        }
        if (host.state.phase === "day") {
          await host.send({
            type: "action",
            action: host.state.voted ? "nextNight" : "openVote",
          });
          continue;
        }
        assert.equal(host.state.phase, "vote");
        const wolf = host.state.players.find(
          (p) => p.alive && p.team === "lobos",
        );
        assert.ok(wolf);
        for (const c of players) {
          if (c.state.me.alive) await c.send({ type: "vote", target: wolf.id });
        }
        await host.send({ type: "action", action: "closeVote" });
      }
      assert.equal(host.state.winner.team, "aldeia");
      assert.equal(host.state.scores.length, 8);
      assert.ok(host.state.players.every((p) => p.role));
      const index = await fetch(`http://localhost:${port}`);
      assert.match(await index.text(), /A Aldeia/);
      const audio = await fetch(
        `http://localhost:${port}/assets/banda-sonora.mp3`,
        { headers: { Range: "bytes=0-1023" } },
      );
      assert.equal(audio.status, 206);
      assert.equal(audio.headers.get("content-type"), "audio/mpeg");
      assert.equal((await audio.arrayBuffer()).byteLength, 1024);
      const forbidden = await fetch(
        `http://localhost:${port}/.data/rooms.json`,
      );
      assert.equal(forbidden.status, 404);
      for (const c of clients) c.close();
      await delay(100);
      server.kill();
      await new Promise((resolve) => server.once("exit", resolve));
      await boot();
      const restored = await connect();
      await restored.send({ type: "resume", ...session });
      assert.equal(restored.state.phase, "ended");
      assert.equal(restored.state.hostNote, "Segredo do narrador");
    } finally {
      for (const c of clients) c.close();
      server?.kill();
      await rm(dir, { recursive: true, force: true });
    }
  },
);
