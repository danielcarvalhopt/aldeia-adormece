import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, mkdir, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { WebSocket } from "ws";

test(
  "Azure origin, concurrent joins, durable acknowledgement, failed save and graceful shutdown",
  { timeout: 20000 },
  async (t) => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "aldeia-deploy-"));
    const clients = [];
    const server = spawn(process.execPath, ["server/index.js"], {
      env: {
        ...process.env,
        PORT: "3098",
        NODE_ENV: "production",
        DATA_DIR: dir,
        PUBLIC_URL: "",
        WEBSITE_HOSTNAME: "aldeia.example.test",
      },
      stdio: "pipe",
    });
    const exited = once(server, "exit");
    let errors = "";
    server.stderr.on("data", (chunk) => (errors += chunk));
    t.after(async () => {
      for (const ws of clients) ws.terminate();
      if (server.exitCode === null) server.kill("SIGKILL");
      await exited;
      await rm(dir, { recursive: true, force: true });
    });
    let ready = false;
    for (let i = 0; i < 100; i++) {
      try {
        if ((await fetch("http://localhost:3098/health")).ok) {
          ready = true;
          break;
        }
      } catch {}
      await delay(30);
    }
    assert.ok(ready, errors);
    async function connect(origin = "https://aldeia.example.test") {
      const ws = new WebSocket("ws://localhost:3098/ws", { origin });
      clients.push(ws);
      ws.messages = [];
      ws.on("message", (raw) => ws.messages.push(JSON.parse(raw)));
      await once(ws, "open");
      return ws;
    }
    async function wait(ws, predicate) {
      for (let i = 0; i < 300; i++) {
        const message = ws.messages.find(predicate);
        if (message) return message;
        await delay(10);
      }
      throw Error("Timed out waiting for server response");
    }
    await assert.rejects(connect("https://unrelated.example.test"));
    const host = await connect();
    host.send(JSON.stringify({ type: "create", name: "Deployment" }));
    const session = await wait(host, (m) => m.type === "session");
    // Receiving success implies disk already contains the authenticated session.
    const saved = () =>
      readFile(path.join(dir, "rooms.json"), "utf8").then(JSON.parse);
    assert.equal((await saved())[session.code].host, session.token);
    assert.equal(
      (await wait(host, (m) => m.type === "state")).state.inviteBase,
      "https://aldeia.example.test",
    );
    const players = await Promise.all(
      Array.from({ length: 25 }, () => connect()),
    );
    await Promise.all(
      players.map(async (ws, i) => {
        ws.send(
          JSON.stringify({
            type: "join",
            code: session.code,
            name: `Pessoa ${i}`,
          }),
        );
        const joined = await wait(ws, (m) => m.type === "session");
        assert.ok(
          (await saved())[session.code].players.some(
            (p) => p.token === joined.token,
          ),
        );
      }),
    );
    assert.equal((await saved())[session.code].players.length, 25);
    const anotherHost = await connect();
    await mkdir(path.join(dir, "rooms.tmp"));
    anotherHost.send(JSON.stringify({ type: "create", name: "Falha" }));
    await wait(anotherHost, (m) => m.type === "error");
    assert.ok(!anotherHost.messages.some((m) => m.type === "session"));
    assert.equal(Object.keys(await saved()).length, 1);
    assert.equal((await fetch("http://localhost:3098/health")).status, 503);
    await rm(path.join(dir, "rooms.tmp"), { recursive: true });
    anotherHost.send(JSON.stringify({ type: "create", name: "Recuperada" }));
    await wait(anotherHost, (m) => m.type === "session");
    assert.equal((await fetch("http://localhost:3098/health")).status, 200);
    const closed = once(host, "close");
    server.kill("SIGTERM");
    const [code] = await closed;
    assert.equal(code, 1001);
    assert.equal((await exited)[0], 0);
    assert.equal(Object.keys(await saved()).length, 2);
  },
);
