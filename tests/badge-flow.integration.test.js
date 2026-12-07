import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { WebSocket } from "ws";
import { createGame, addPlayer, start } from "../server/game.js";
import { gameExport } from "../src/history.js";

test(
  "eleição, desempate e sucessão por WebSocket protocol: autorização, reconexão, restart e exportação final",
  { timeout: 30000 },
  async (t) => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "aldeia-badge-"));
    const g = createGame("909090", "Integração da Insígnia");
    for (let i = 0; i < 10; i++) addPlayer(g, `Jogador ${i}`);
    start(g);
    g.players.forEach((p, i) => {
      p.role = i < 2 ? "lobeco" : "aldeao";
      p.team = i < 2 ? "lobos" : "aldeia";
    });
    g.phase = "day";
    g.queue = [];
    await writeFile(
      path.join(dir, "rooms.json"),
      JSON.stringify({ [g.code]: g }),
    );
    let server,
      clients = [];
    const id = (i) => g.players[i].id;
    async function stop() {
      for (const c of clients) c.ws.terminate();
      clients = [];
      if (server && server.exitCode === null) {
        const exited = once(server, "exit");
        server.kill();
        await exited;
      }
    }
    t.after(async () => {
      await stop();
      await rm(dir, { recursive: true, force: true });
    });
    async function boot() {
      server = spawn(process.execPath, ["server/index.js"], {
        env: {
          ...process.env,
          PORT: "3099",
          NODE_ENV: "production",
          DATA_DIR: dir,
        },
        stdio: "pipe",
      });
      for (let i = 0; i < 200; i++) {
        try {
          if ((await fetch("http://127.0.0.1:3099/health")).ok) return;
        } catch {}
        await delay(20);
      }
      throw Error("Server did not start");
    }
    async function connect(token) {
      const c = {
        ws: new WebSocket("ws://127.0.0.1:3099/ws"),
        messages: [],
        state: null,
      };
      clients.push(c);
      c.ws.on("message", (raw) => {
        const m = JSON.parse(raw);
        c.messages.push(m);
        if (m.type === "state") c.state = m.state;
      });
      await once(c.ws, "open");
      await request(c, { type: "resume", code: g.code, token });
      return c;
    }
    async function request(c, message) {
      c.messages = [];
      c.ws.send(JSON.stringify(message));
      for (let i = 0; i < 200; i++) {
        await delay(10);
        const m = c.messages.find(
          (m) => m.type === "error" || m.type === "state",
        );
        if (m) {
          await delay(15);
          return m;
        }
      }
      throw Error("Timeout " + message.type);
    }
    let host, players;
    async function resumeAll() {
      host = await connect(g.host);
      players = [];
      for (const p of g.players) players.push(await connect(p.token));
    }
    const hostAction = async (action, data = {}) => {
      const m = await request(host, { type: "action", action, data });
      assert.equal(m.type, "state", m.message);
    };
    await boot();
    await resumeAll();
    await hostAction("openBadgeElection");
    const key = host.state.badgeElection.key;
    assert.equal(
      (
        await request(players[0], {
          type: "action",
          action: "closeBadgeElection",
        })
      ).type,
      "error",
    );
    assert.equal(
      (
        await request(players[0], {
          type: "badgeVote",
          key: "old",
          target: id(9),
        })
      ).type,
      "error",
    );
    for (let i = 0; i < 3; i++)
      assert.equal(
        (
          await request(players[i], {
            type: "badgeVote",
            id: id(8),
            key,
            target: id(9),
          })
        ).type,
        "state",
      );
    assert.equal(
      host.state.badgeElection.votes[id(8)],
      undefined,
      "client supplied actor is ignored",
    );
    assert.equal(players[1].state.badgeElection.votes, undefined);
    await stop();
    await boot();
    await resumeAll();
    assert.equal(host.state.badgeElection.key, key);
    assert.equal(host.state.badgeElection.voteCount, 3);
    for (let i = 3; i < 10; i++)
      await request(players[i], { type: "badgeVote", key, target: id(9) });
    await hostAction("closeBadgeElection");
    assert.equal(host.state.badge, id(9));
    await hostAction("openVote");
    for (let i = 0; i < 10; i++)
      await request(players[i], {
        type: "vote",
        target: id(i < 3 || i === 9 ? 0 : i === 8 ? 2 : 1),
      });
    assert.equal(host.state.tally[id(0)], 5);
    assert.equal(host.state.tally[id(1)], 5);
    await hostAction("closeVote");
    const turn = players[9].state.myAction;
    assert.equal(turn.id, "desempate");
    assert.equal(players[0].state.myAction, null);
    assert.equal(
      (
        await request(host, {
          type: "action",
          action: "closeVote",
          data: { target: id(0) },
        })
      ).type,
      "error",
    );
    assert.equal(
      (await request(players[0], { type: "vote", target: id(1) })).type,
      "error",
    );
    assert.equal(
      (
        await request(players[0], {
          type: "powerChoice",
          key: turn.key,
          targets: [id(0)],
        })
      ).type,
      "error",
    );
    assert.equal(
      (
        await request(players[9], {
          type: "powerChoice",
          key: turn.key,
          targets: [id(2)],
        })
      ).type,
      "error",
    );
    assert.equal(
      (
        await request(players[9], {
          type: "powerChoice",
          key: turn.key,
          targets: [id(0)],
        })
      ).type,
      "state",
    );
    await stop();
    await boot();
    await resumeAll();
    assert.equal(players[9].state.myAction.submitted, true);
    assert.equal(host.state.powerTurn.ready, true);
    await hostAction("advance");
    assert.equal(host.state.players[0].alive, false);
    await hostAction("nextNight");
    await request(players[1], { type: "packVote", round: 2, target: id(9) });
    await request(players[1], {
      type: "packConfirm",
      round: 2,
      version: players[1].state.pack.version,
    });
    await hostAction("advance");
    await hostAction("advance");
    assert.equal(players[9].state.me.alive, false);
    assert.equal(players[9].state.myAction.id, "sucessor");
    await request(players[9], {
      type: "powerChoice",
      key: players[9].state.myAction.key,
      targets: [id(8)],
    });
    await hostAction("advance");
    const succession = host.state.events.find((e) => e.kind === "sucessor");
    assert.equal(succession.actors[0].id, id(9));
    assert.equal(succession.targets[0].id, id(8));
    await hostAction("openVote");
    for (let i = 1; i < 9; i++)
      await request(players[i], { type: "vote", target: id(1) });
    await hostAction("closeVote");
    assert.equal(host.state.phase, "ended");
    const exported = gameExport(host.state);
    assert.equal(
      exported.decisions.filter((e) => e.kind === "vote").length,
      18,
    );
    assert.equal(
      exported.decisions.filter((e) => e.kind === "voteResult").length,
      2,
    );
    assert.equal(
      exported.decisions.filter((e) => e.kind === "badgeVote").length,
      10,
    );
    assert.ok(
      exported.events.some(
        (e) => e.kind === "desempate" && e.actors[0].id === id(9),
      ),
    );
    assert.ok(
      players.every((c) => !c.state.decisionHistory && !c.state.events),
    );
    const serialized = JSON.stringify(exported);
    assert.ok(!serialized.includes(g.host));
    assert.ok(g.players.every((p) => !serialized.includes(p.token)));
    await stop();
    await boot();
    await resumeAll();
    assert.deepEqual(host.state.decisionHistory, exported.decisions);
  },
);
