// Run after npm run build. All connections go to a disposable local room server.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, expect, webkit } from "@playwright/test";

const probe = createServer().listen(0, "0.0.0.0");
await once(probe, "listening");
const port = probe.address().port;
await new Promise((resolve) => probe.close(resolve));
const base = `http://127.0.0.1:${port}`;
const dir = await mkdtemp(join(tmpdir(), "aldeia-join-"));
const room = async (code) =>
  JSON.parse(await readFile(join(dir, "rooms.json"), "utf8"))[code];
const app = spawn(process.execPath, ["server/index.js"], {
  env: {
    ...process.env,
    PORT: String(port),
    PUBLIC_URL: base,
    DATA_DIR: dir,
    NODE_ENV: "production",
  },
});
const exited = once(app, "exit");
let browser;
try {
  await Promise.race([
    once(app.stdout, "data"),
    exited.then(() => {
      throw Error("Local server failed to start");
    }),
  ]);
  browser =
    process.env.QA_BROWSER === "webkit"
      ? await webkit.launch({ executablePath: process.env.QA_WEBKIT })
      : await chromium.launch({ executablePath: process.env.CHROME_PATH });
  const errors = [];
  async function mobile() {
    // Separate browser contexts keep each participant's credentials private.
    const page = await browser.newPage({
      viewport: { width: 390, height: 680 },
      isMobile: true,
      hasTouch: true,
    });
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(10000);
    return page;
  }
  const button = (page, name) =>
    page.getByRole("button", { name, exact: true });
  const codeOf = (page) => page.locator(".room-code strong");
  const leave = async (page) => {
    await button(page, "Sair da sala").tap();
    await button(page, "Voltar ao início").tap();
    await expect(codeOf(page)).toHaveCount(0);
  };
  const host = await mobile();
  const player = await mobile();
  const create = async () => {
    await button(host, "Quero narrar").tap();
    await button(host, "Criar aldeia").tap();
    await expect(button(host, "Bloco de notas")).toBeVisible();
    return codeOf(host).innerText();
  };
  const enter = async (page, code, name, viaInvite = false) => {
    if (viaInvite) await page.goto(`${base}/?sala=${code}`);
    else await button(page, "Entrar na aldeia").tap();
    const dialog = page.getByRole("dialog");
    const input = dialog.getByLabel("Código da aldeia");
    if (viaInvite) await expect(input).toHaveValue(code);
    else await input.fill(code);
    await dialog.getByLabel("Como te chamas?").fill(name);
    await button(dialog, "Entrar na aldeia").tap();
  };

  let code,
    fault,
    closeAfterRemoval,
    identity,
    connections = 0;
  const keys = [],
    tokens = [],
    resumes = [];
  await player.routeWebSocket(/\/ws$/, (socket) => {
    connections++;
    const upstream = socket.connectToServer();
    let dropped = false;
    function drop(point) {
      if (fault !== point) return false;
      fault = null;
      dropped = true; // Ignore a state already queued behind the lost session.
      const interrupt = () => {
        void socket.close({ code: 1011, reason: "Test interruption" });
        void upstream.close();
      };
      if (point === "remove") closeAfterRemoval = interrupt;
      else interrupt();
      return true;
    }
    socket.onMessage((raw) => {
      if (dropped) return;
      const m = JSON.parse(raw);
      if (m.type === "join") {
        keys.push(m.joinKey);
        if (drop("before commit")) return;
      }
      if (m.type === "resume") resumes.push(m.code);
      upstream.send(raw);
    });
    upstream.onMessage((raw) => {
      if (dropped) return;
      const m = JSON.parse(raw);
      if (m.type === "session" && m.code === code) {
        tokens.push(m.token);
        if (drop("after commit") || drop("reload") || drop("remove")) return;
      }
      if (m.type === "state" && m.state.code === code) {
        if (drop("after session")) return;
        identity = m.state.me?.id;
      }
      socket.send(raw);
    });
  });
  await Promise.all([host.goto(base), player.goto(base)]);
  for (const point of [
    "before commit",
    "after commit",
    "after session",
    "reload",
  ]) {
    if (code) {
      await leave(player);
      await leave(host);
    }
    code = await create();
    keys.length = tokens.length = resumes.length = 0;
    identity = null;
    fault = point;
    // A previous invitation must not override a manual join on reload.
    await enter(player, code, "Rita", point === "after session");
    await expect.poll(() => fault).toBeNull();
    if (point === "reload") await player.reload();
    await expect(codeOf(player), point).toHaveText(code, { timeout: 10000 });
    await expect(button(player, "A minha carta")).toBeVisible();
    await expect(player.getByRole("dialog")).toHaveCount(0);
    const self = player
      .locator(".lobby-person")
      .getByText("Tu", { exact: true });
    await expect(self).toBeVisible();
    await expect(host.locator(".lobby-person")).toHaveCount(1);
    await expect(button(host, "Remover Rita")).toBeVisible();
    const saved = await room(code);
    assert.equal(saved.players.length, 1);
    assert.equal(saved.decisions.filter((d) => d.kind === "join").length, 1);
    assert.equal(saved.players[0].id, identity);
    assert.ok(
      tokens.length && tokens.every((t) => t === saved.players[0].token),
      "Recovered a different session",
    );
    assert.ok(/^[a-f0-9]{64}$/.test(keys[0]), "Missing join key");
    assert.equal(new Set(keys).size, 1, "The retry must reuse the join key");
    assert.equal(keys.length, point === "after session" ? 1 : 2);
    assert.deepEqual(resumes, point === "after session" ? [code] : []);
    console.log("Join recovered:", point);
  }

  // A second device cannot claim Rita's seat by knowing her name.
  const other = await mobile();
  await other.goto(base);
  await enter(other, code, "rita");
  const rejection = other.getByRole("dialog").getByRole("alert");
  await expect(rejection).toContainText(/nome já está na aldeia/i);
  await expect(rejection).toBeInViewport();
  await expect(codeOf(other)).toHaveCount(0);
  await expect(host.locator(".lobby-person")).toHaveCount(1);
  assert.equal((await room(code)).players[0].id, identity);
  await other.close();

  // Cancel while reconnecting. Wait for the next socket, then reload to catch
  // a pending request accidentally left behind in the same tab.
  await leave(player);
  await leave(host);
  code = await create();
  const count = connections;
  keys.length = 0;
  fault = "before commit";
  await enter(player, code, "Nuno");
  await expect.poll(() => fault).toBeNull();
  await button(player.getByRole("dialog"), "Fechar").tap();
  await expect(player.getByRole("dialog")).toHaveCount(0);
  await expect.poll(() => connections).toBeGreaterThan(count);
  await player.reload();
  await expect(button(player, "Sair da sala")).toBeVisible();
  await expect(codeOf(player)).not.toHaveText(code);
  assert.equal(keys.length, 1);
  assert.equal((await room(code)).players.length, 0);

  // The host can remove a player whose first acknowledgement never arrived.
  // Hold the dead connection until the host sees the removal take effect.
  await leave(player);
  keys.length = 0;
  fault = "remove";
  await enter(player, code, "Nuno");
  await expect.poll(() => fault).toBeNull();
  await button(host, "Remover Nuno").tap();
  await expect(host.locator(".lobby-person")).toHaveCount(0);
  closeAfterRemoval();
  const removed = player.getByRole("dialog").getByRole("alert");
  await expect(removed).toContainText(/narrador retirou-te/i);
  await expect(removed).toBeInViewport();
  assert.equal(keys.length, 2);
  assert.equal(new Set(keys).size, 1);
  assert.equal((await room(code)).players.length, 0);
  assert.deepEqual(errors, []);
  console.log(
    "Join ownership, cancellation and removal OK",
    browser.browserType().name(),
  );
} finally {
  await browser?.close();
  app.kill();
  await exited;
  await rm(dir, { recursive: true, force: true });
}
