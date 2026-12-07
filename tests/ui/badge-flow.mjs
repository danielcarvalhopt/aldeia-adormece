// Run against a disposable candidate server: BASE_URL=http://127.0.0.1:3018
import { chromium } from "playwright-core";
import { WebSocket } from "ws";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
const base = process.env.BASE_URL || "http://127.0.0.1:3018";
const output = "output/badge-ui";
await fs.mkdir(output, { recursive: true });
const delay = (ms) => new Promise((r) => setTimeout(r, ms));
const clients = [];
async function client() {
  const c = {
    ws: new WebSocket(base.replace(/^http/, "ws") + "/ws"),
    messages: [],
  };
  clients.push(c);
  c.ws.on("message", (raw) => {
    const m = JSON.parse(raw);
    c.messages.push(m);
    if (m.type === "session") c.session = { code: m.code, token: m.token };
    if (m.type === "state") c.state = m.state;
  });
  await new Promise((r, j) => {
    c.ws.once("open", r);
    c.ws.once("error", j);
  });
  return c;
}
async function send(c, m) {
  c.messages = [];
  c.ws.send(JSON.stringify(m));
  for (let i = 0; i < 200; i++) {
    await delay(15);
    const r = c.messages.find((m) => m.type === "error" || m.type === "state");
    if (r) {
      assert.equal(r.type, "state", r.message);
      await delay(25);
      return;
    }
  }
  throw Error("Timeout");
}
const host = await client();
await send(host, { type: "create", name: "QA Insígnia mobile" });
const players = [];
for (let i = 0; i < 8; i++) {
  const c = await client();
  await send(c, { type: "join", code: host.session.code, name: `Pessoa ${i}` });
  players.push(c);
}
await send(host, { type: "action", action: "start" });
async function finishNight() {
  while (host.state.phase === "night") {
    if (host.state.pack) {
      for (const c of players.filter((c) => c.state.pack)) {
        await send(c, {
          type: "packVote",
          round: c.state.round,
          target: "none",
        });
      }
      for (const c of players.filter((c) => c.state.pack))
        await send(c, {
          type: "packConfirm",
          round: c.state.round,
          version: c.state.pack.version,
        });
    }
    for (const c of players)
      if (c.state.myAction && !c.state.myAction.submitted)
        await send(c, {
          type: "powerChoice",
          key: c.state.myAction.key,
          targets: [],
        });
    await send(host, { type: "action", action: "advance" });
  }
}
await finishNight();
const browser = await chromium.launch({
  headless: true,
  ...(process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : {}),
});
const errors = [];
async function pageFor(c) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    acceptDownloads: true,
  });
  await context.addInitScript(
    (session) =>
      sessionStorage.setItem("aldeia-session", JSON.stringify(session)),
    c.session,
  );
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(base);
  await page.getByRole("button", { name: "Sair da sala" }).waitFor();
  return page;
}
try {
  const hp = await pageFor(host),
    pp = await pageFor(players[7]),
    observer = await pageFor(players[6]);
  await hp
    .getByRole("button", { name: "Eleger a Insígnia", exact: true })
    .click();
  await pp.getByRole("heading", { name: "Quem recebe a Insígnia?" }).waitFor();
  await pp.getByRole("button", { name: /Pessoa 7.*votos/ }).click();
  await pp
    .getByRole("button", { name: "Votar para a Insígnia", exact: true })
    .click();
  for (const c of players.slice(0, 7))
    await send(c, {
      type: "badgeVote",
      key: c.state.badgeElection.key,
      target: players[7].state.me.id,
    });
  await hp.getByRole("button", { name: "Concluir eleição" }).waitFor();
  await hp.screenshot({ path: output + "/01-host-election.png" });
  await pp.screenshot({ path: output + "/02-player-election.png" });
  await hp.getByRole("button", { name: "Concluir eleição" }).click();
  await hp
    .getByRole("button", { name: "Abrir votação", exact: true })
    .waitFor();
  await hp.getByRole("button", { name: "Abrir votação", exact: true }).click();
  await delay(150);
  const ids = players.map((c) => c.state.me.id);
  // With a double-weight badge vote: 4 vs 4 and one third vote.
  for (let i = 0; i < 8; i++)
    await send(players[i], {
      type: "vote",
      target: ids[i < 2 || i === 7 ? 0 : i === 6 ? 2 : 1],
    });
  await hp.getByRole("button", { name: "Encerrar votação" }).click();
  await pp.getByRole("heading", { name: "A Insígnia desempata." }).waitFor();
  await observer
    .getByRole("heading", { name: "A Insígnia está a desempatar." })
    .waitFor();
  assert.equal(
    await observer.getByRole("button", { name: "Votar", exact: true }).count(),
    0,
  );
  const action = pp.locator(".power-action");
  await action.getByRole("button", { name: "Pessoa 0", exact: true }).click();
  await action.getByRole("button", { name: /Rever/ }).click();
  await pp.screenshot({ path: output + "/03-player-tiebreak-review.png" });
  await action.getByRole("button", { name: /Confirmar/ }).click();
  await hp.getByRole("button", { name: "Concluir e continuar" }).click();
  await hp.screenshot({ path: output + "/04-host-after-tiebreak.png" });
  // Complete this disposable game through its authenticated protocol to test export.
  while (host.state.phase !== "ended") {
    if (host.state.phase === "night") {
      await finishNight();
      continue;
    }
    if (host.state.step) {
      for (const c of players)
        if (c.state.myAction && !c.state.myAction.submitted)
          await send(c, {
            type: "powerChoice",
            key: c.state.myAction.key,
            targets: [c.state.myAction.targets[0].id],
          });
      await send(host, { type: "action", action: "advance" });
      continue;
    }
    if (host.state.phase === "day") {
      await send(host, {
        type: "action",
        action: host.state.voted ? "nextNight" : "openVote",
      });
      continue;
    }
    const wolf = host.state.players.find((p) => p.alive && p.team === "lobos");
    for (const c of players.filter((c) => c.state.me.alive))
      await send(c, { type: "vote", target: wolf.id });
    await send(host, { type: "action", action: "closeVote" });
  }
  await hp
    .getByRole("button", { name: "Descarregar histórico completo (JSON)" })
    .waitFor();
  const download = hp.waitForEvent("download");
  await hp
    .getByRole("button", { name: "Descarregar histórico completo (JSON)" })
    .click();
  await (await download).saveAs(output + "/export.json");
  const exported = JSON.parse(
    await fs.readFile(output + "/export.json", "utf8"),
  );
  assert.ok(exported.decisions.some((e) => e.kind === "badgeVote"));
  assert.ok(exported.events.some((e) => e.kind === "desempate"));
  assert.equal(exported.complete, true);
  await hp.screenshot({ path: output + "/05-host-export.png" });
  assert.deepEqual(errors, []);
  console.log(
    JSON.stringify({
      ok: true,
      room: host.session.code,
      exportedDecisions: exported.decisions.length,
      screenshots: 5,
    }),
  );
} finally {
  await browser.close();
  for (const c of clients) c.ws.close();
}
