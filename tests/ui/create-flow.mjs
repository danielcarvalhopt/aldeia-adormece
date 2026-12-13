// Run after npm run build. This test injects faults only into a disposable local server.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdir, mkdtemp, readFile, rm, rmdir } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, expect, webkit } from "@playwright/test";

const probe = createServer().listen(0, "0.0.0.0");
await once(probe, "listening");
const port = probe.address().port;
await new Promise((resolve) => probe.close(resolve));
const base = `http://127.0.0.1:${port}`;
const dir = await mkdtemp(join(tmpdir(), "aldeia-create-"));
const rooms = async () =>
  Object.keys(JSON.parse(await readFile(join(dir, "rooms.json"), "utf8")));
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
  // Wait for this child's own listening event before making requests.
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
  const page = await browser.newPage({
    viewport: { width: 402, height: 710 },
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const button = (name) => page.getByRole("button", { name, exact: true });
  const dialog = page.getByRole("dialog");
  const code = page.locator(".room-code strong");
  const create = button("Criar aldeia");
  const name = dialog.getByLabel("Nome da aldeia");
  const lobby = button("Bloco de notas");
  const leave = async () => {
    await button("Sair da sala").tap();
    await button("Voltar ao início").tap();
    await expect(code).toHaveCount(0);
  };

  let fault;
  const creates = [],
    sessions = [],
    resumed = [];
  await page.routeWebSocket(/\/ws$/, (socket) => {
    const server = socket.connectToServer();
    // Discard all further frames on this connection, including a state that
    // may already be queued behind the missing session acknowledgement.
    let dropped = false;
    function drop(point) {
      if (fault !== point) return false;
      fault = null;
      dropped = true;
      void socket.close({ code: 1011, reason: "Test interruption" });
      void server.close();
      return true;
    }
    socket.onMessage((raw) => {
      if (dropped) return;
      const m = JSON.parse(raw);
      if (m.type === "create") {
        creates.push(m.createKey);
        if (drop("before commit")) return;
      }
      if (m.type === "resume") resumed.push(m.code);
      server.send(raw);
    });
    server.onMessage((raw) => {
      if (dropped) return;
      const m = JSON.parse(raw);
      if (m.type === "session") {
        sessions.push(m.code);
        if (drop("after commit")) return;
      }
      if (m.type === "state" && drop("after session")) return;
      socket.send(raw);
    });
  });
  await page.goto(base);
  await button("Quero narrar").tap();
  await create.tap();
  await expect(lobby).toBeVisible();

  for (const point of ["before commit", "after commit", "after session"]) {
    const previous = await code.innerText();
    const before = await rooms();
    await page.reload();
    await expect(code).toHaveText(previous);
    await leave();
    await button("Quero narrar").tap();
    creates.length = sessions.length = resumed.length = 0;
    fault = point;
    await create.tap();
    await expect(lobby, point).toBeVisible({ timeout: 10000 });
    const current = await code.innerText();
    assert.equal(fault, null);
    assert.notEqual(current, previous, `${point}: restored the previous room`);
    assert.deepEqual(
      (await rooms()).filter((id) => !before.includes(id)),
      [current],
    );
    assert.ok(/^[a-f0-9]{64}$/.test(creates[0]), "Missing creation key");
    assert.equal(
      new Set(creates).size,
      1,
      "The retry must reuse its creation key",
    );
    assert.equal(creates.length, point === "after session" ? 1 : 2);
    assert.deepEqual(resumed, point === "after session" ? [current] : []);
    assert.deepEqual(
      sessions,
      point === "after commit" ? [current, current] : [current],
    );
    await expect(dialog).toHaveCount(0);
    console.log("Create recovered:", point);
  }

  // Force a real storage rejection and check that the alert is inside the
  // active modal. A toast behind a native dialog is inert, even if in the DOM.
  await leave();
  const before = await rooms();
  await button("Quero narrar").tap();
  await name.fill("Noite na serra");
  const temporary = join(dir, "rooms.tmp");
  await mkdir(temporary);
  await create.tap();
  const alert = dialog.getByRole("alert");
  await expect(alert).toContainText(/guardar/i);
  await expect(alert).toBeInViewport();
  await expect(name).toHaveValue("Noite na serra");
  await expect(create).toBeEnabled();
  assert.deepEqual(await rooms(), before);
  await rmdir(temporary);
  await create.tap();
  await expect(lobby).toBeVisible();
  assert.equal((await rooms()).length, before.length + 1);
  await leave();

  await button("Entrar na aldeia").tap();
  await dialog.getByLabel("Código da aldeia").fill("000000");
  await dialog.getByLabel("Como te chamas?").fill("Safari");
  await dialog.getByRole("button", { name: "Entrar na aldeia" }).tap();
  await expect(alert).toContainText(/Não encontrámos essa aldeia/i);
  await expect(alert).toBeInViewport();
  await expect(code).toHaveCount(0);
  assert.deepEqual(errors, []);
  console.log(
    "Creation and join errors in dialog OK",
    browser.browserType().name(),
  );
} finally {
  await browser?.close();
  app.kill();
  await exited;
  await rm(dir, { recursive: true, force: true });
}
