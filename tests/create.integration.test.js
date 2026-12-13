import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { once } from "node:events";
import { access, mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { WebSocket } from "ws";

test(
  "criação de sala: perda da confirmação, reinício, concorrência e privacidade",
  { timeout: 20000 },
  async (t) => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "aldeia-create-"));
    const port = 3224;
    const clients = [];
    let server,
      logs = "";
    async function boot() {
      // Resolve the runtime from cwd so this also exercises an extracted ZIP.
      server = spawn(process.execPath, ["server/index.js"], {
        env: {
          ...process.env,
          PORT: String(port),
          DATA_DIR: dir,
          NODE_ENV: "production",
        },
        stdio: "pipe",
      });
      server.stdout.on("data", (chunk) => (logs += chunk));
      server.stderr.on("data", (chunk) => (logs += chunk));
      await Promise.race([
        once(server.stdout, "data"),
        once(server, "exit").then(() => {
          throw Error("Servidor não arrancou");
        }),
      ]);
    }
    async function stop() {
      for (const ws of clients.splice(0)) ws.terminate();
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
    async function connect() {
      const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`);
      clients.push(ws);
      await once(ws, "open");
      return ws;
    }
    async function request(data, ws) {
      ws ??= await connect();
      let session;
      const reply = new Promise((resolve, reject) => {
        ws.on("error", reject);
        ws.on("message", (raw) => {
          const m = JSON.parse(raw);
          if (m.type === "session") session = m;
          if (m.type === "error" || m.type === "state")
            resolve({ ...m, session });
        });
      });
      ws.send(JSON.stringify(data));
      return reply;
    }
    const file = path.join(dir, "rooms.json");
    const saved = async () =>
      Object.values(JSON.parse(await readFile(file, "utf8")));
    const key = () => randomBytes(32).toString("hex");
    const create = { type: "create", name: "A nossa aldeia" };
    const lost = { ...create, createKey: key() };
    const concurrent = { ...create, createKey: key() };
    const secrets = [lost.createKey, concurrent.createKey].flatMap((value) => [
      value,
      createHash("sha256").update(value).digest("hex"),
    ]);
    function checkPrivate(text) {
      for (const value of secrets) assert.ok(!text.includes(value));
    }
    await boot();
    // Drop the link after the room is durable but before the client consumes
    // the session. This avoids relying on the relative speed of TCP and disk.
    const interrupted = await connect();
    interrupted.pause();
    let received = false;
    interrupted.on("message", () => (received = true));
    interrupted.send(JSON.stringify(lost));
    for (let i = 0; i < 200; i++) {
      try {
        await access(file);
        break;
      } catch (e) {
        if (e.code !== "ENOENT") throw e;
        await delay(10);
      }
    }
    const [original] = await saved();
    assert.equal(received, false);
    interrupted.terminate();
    await stop();
    await boot();
    const invalid = await request({
      type: "resume",
      code: original.code,
      token: "expired",
    });
    assert.equal(invalid.type, "error");
    assert.equal(invalid.invalidSession, true);
    const recovered = await request(lost);
    assert.equal(recovered.session.code, original.code);
    assert.equal(recovered.session.token, original.host);
    assert.ok(recovered.state.isHost);
    checkPrivate(JSON.stringify(recovered.state));
    assert.equal((await saved()).length, 1);

    const pair = await Promise.all([connect(), connect()]);
    const [first, second] = await Promise.all(
      pair.map((ws) => request(concurrent, ws)),
    );
    assert.ok(first.state.isHost && second.state.isHost);
    assert.equal(first.session.code, second.session.code);
    assert.equal(first.session.token, second.session.token);
    assert.notEqual(first.session.code, original.code);
    assert.equal((await saved()).length, 2);
    const player = await request({
      type: "join",
      code: first.session.code,
      name: "Lara",
    });
    const replay = await request(concurrent);
    assert.equal(replay.state.players.length, 1);
    assert.deepEqual(
      replay.state.decisionHistory.map((d) => d.kind),
      ["create", "join"],
    );
    assert.equal(replay.session.token, first.session.token);
    checkPrivate(JSON.stringify(player.state));
    checkPrivate(JSON.stringify(replay.state));

    for (const data of [
      { ...lost, name: "Outro nome" },
      ...[
        null,
        "",
        42,
        [key()],
        "a".repeat(63),
        "a".repeat(65),
        "A".repeat(64),
        "z".repeat(64),
      ].map((createKey) => ({ ...create, createKey })),
    ]) {
      const response = await request(data);
      assert.equal(response.type, "error");
      assert.equal(response.session, undefined);
      checkPrivate(JSON.stringify(response));
    }
    assert.equal((await saved()).length, 2);
    const legacy = await request(create);
    assert.ok(legacy.state.isHost);
    assert.equal((await saved()).length, 3);
    await stop();
    checkPrivate(logs);
  },
);
