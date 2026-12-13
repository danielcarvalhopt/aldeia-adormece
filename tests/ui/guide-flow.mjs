// One narrator through the mobile UI, eight simulated seats in a disposable room.
import assert from "node:assert/strict";
import { once } from "node:events";
import { chromium, webkit, expect } from "@playwright/test";
import { WebSocket } from "ws";

const base = process.env.BASE_URL || "http://127.0.0.1:3018";
const browser =
  process.env.QA_BROWSER === "webkit"
    ? await webkit.launch({ executablePath: process.env.QA_WEBKIT })
    : await chromium.launch({ executablePath: process.env.CHROME_PATH });
const small = { width: 320, height: 568 };
const compact = { width: 402, height: 710 }; // Reduced viewport with the browser bars open.
const page = await browser.newPage({
  viewport: small,
  hasTouch: true,
  isMobile: true,
});
page.setDefaultTimeout(10000);
const players = [],
  errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const button = (name) => page.getByRole("button", { name, exact: true });
const content = page.locator(".room-content");

// Unlike locator.tap(), a coordinate tap will not scroll a clipped control into view.
async function action(name, mode = "check") {
  const control = button(name);
  if (mode === "wait") await expect(control).toBeDisabled();
  else await expect(control).toBeEnabled();
  await expect
    .poll(
      () =>
        control.evaluate((el) => {
          const { left, right, top, bottom, width, height } =
            el.getBoundingClientRect();
          const tabs = document
            .querySelector(".room-tabs")
            .getBoundingClientRect();
          const room = document
            .querySelector(".room-content")
            .getBoundingClientRect();
          const middle = left + width / 2,
            center = top + height / 2;
          const points = [
            [middle, top + 2],
            [middle, bottom - 2],
            [left + 2, center],
            [right - 2, center],
            [middle, center],
          ];
          if (
            left < 0 ||
            right > innerWidth ||
            height < 44 ||
            top < room.bottom - 1 ||
            room.height < 1 ||
            bottom > tabs.top ||
            tabs.bottom > innerHeight + 1 ||
            !points.every(([x, y]) =>
              el.contains(document.elementFromPoint(x, y)),
            )
          )
            return {
              top,
              bottom,
              contentBottom: room.bottom,
              tabs: tabs.top,
              width,
              viewport: [innerWidth, innerHeight],
            };
          return true;
        }),
      { message: name },
    )
    .toBe(true);
  if (mode === "tap") {
    const r = await control.boundingBox();
    await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
  }
}

async function join(code, index) {
  const ws = new WebSocket(base.replace(/^http/, "ws") + "/ws");
  const p = { ws, send: (data) => ws.send(JSON.stringify(data)) };
  players.push(p);
  ws.on("message", (raw) => {
    const msg = JSON.parse(raw);
    if (msg.type === "state") p.state = msg.state;
    if (msg.type === "error") errors.push(msg.message);
  });
  await once(ws, "open");
  p.send({ type: "join", code, name: "Pessoa " + index });
}

async function answer(id) {
  const actor = () => players.find((p) => p.state?.myAction?.id === id);
  await expect.poll(() => !!actor()).toBe(true);
  const p = actor(),
    turn = p.state.myAction;
  p.send({
    type: "powerChoice",
    key: turn.key,
    targets: id === "vidente" ? [turn.targets[0].id] : [],
  });
}

try {
  await page.goto(base);
  await button("Quero narrar").tap();
  await page.getByLabel("Nome da aldeia").fill("Uma noite na aldeia");
  await button("Criar aldeia").tap();
  const code = await page.locator(".room-code strong").innerText();
  await Promise.all(Array.from({ length: 8 }, (_, i) => join(code, i + 1)));
  await expect(page.locator(".lobby-person")).toHaveCount(8);
  await page.getByRole("button", { name: /Normal Segredos/ }).tap();
  await page.locator(".special-picker summary").tap();
  for (const name of ["Bruxa", "Caçador", "Menina"]) {
    const box = page.getByRole("checkbox", { name, exact: true });
    await box.tap();
    await expect(box).toBeChecked({ checked: name === "Menina" });
  }
  await button("Adormecer a aldeia").tap();
  await action("À espera dos jogadores", "wait");
  await answer("menina");
  await action("Já li · continuar", "tap");
  await action("À espera da alcateia", "wait");
  await action("A Menina foi vista a espreitar");
  const wolves = () => players.filter((p) => p.state?.pack);
  await expect.poll(() => wolves().length).toBe(2);
  for (const p of wolves())
    p.send({ type: "packVote", round: p.state.round, target: "none" });
  await expect
    .poll(() => wolves().every((p) => p.state.pack.consensus))
    .toBe(true);
  for (const p of wolves())
    p.send({
      type: "packConfirm",
      round: p.state.round,
      version: p.state.pack.version,
    });
  await action("Concluir e continuar");
  await action("A Menina foi vista a espreitar");
  await action("Concluir e continuar", "tap");

  await action("À espera dos jogadores", "wait");
  await page.setViewportSize(compact);
  await answer("vidente");
  await action("Já li · continuar");
  await page.locator(".script-help summary").tap();
  await expect(page.locator(".script-help")).toHaveAttribute("open", "");
  await page.setViewportSize(small);
  await action("Já li · continuar");
  const moved = await content.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
    return el.scrollTop;
  });
  assert(moved > 0);
  await action("Já li · continuar");
  await button("A mesa").tap();
  await expect(button("Já li · continuar")).toHaveCount(0);
  await button("A partida").tap();
  await action("Já li · continuar");
  // Crossing the layout breakpoint must move the same control back inline.
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(
    content.getByRole("button", { name: "Já li · continuar" }),
  ).toHaveCount(1);
  await page.setViewportSize(compact);
  await action("Já li · continuar", "tap");

  await action("Abrir votação");
  await action("Eleger a Insígnia");
  await page.setViewportSize(small);
  await action("Abrir votação");
  await action("Eleger a Insígnia");
  await page.setViewportSize({ width: 844, height: 332 });
  await action("Abrir votação");
  await action("Eleger a Insígnia");
  await action("Iniciar 3 minutos", "tap");
  await page.setViewportSize(small);
  await action("Parar", "tap");
  await action("Eleger a Insígnia", "tap");
  await action("À espera dos jogadores", "wait");
  await action("Cancelar eleição", "tap");
  await action("Eleger a Insígnia", "tap");
  await action("À espera dos jogadores", "wait");
  await expect
    .poll(() => players.every((p) => !!p.state.badgeElection))
    .toBe(true);
  for (const p of players)
    p.send({
      type: "badgeVote",
      key: p.state.badgeElection.key,
      target: players[7].state.me.id,
    });
  await action("Concluir eleição", "tap");
  await page.setViewportSize(compact);
  await action("Abrir votação", "tap");
  await action("Encerrar votação", "tap");
  await button("Continuar a votação").tap();
  await page.setViewportSize(small);
  await action("Encerrar votação");
  for (const p of players)
    p.send({ type: "vote", target: players[0].state.me.id });
  await page.locator(".all-voted").waitFor();
  await action("Encerrar votação", "tap");
  await action("Adormecer a aldeia", "tap");
  await action("À espera da alcateia", "wait");
  assert.deepEqual(errors, []);
  console.log("Guide UI OK", browser.browserType().name(), small, compact);
} finally {
  for (const p of players) p.ws.close();
  await browser.close();
}
