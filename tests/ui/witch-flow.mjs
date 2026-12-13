// Local rooms for physical cards and 26 isolated mobile sessions.
import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:3018";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
});
const button = (root, name) => root.getByRole("button", { name, exact: true });
const errors = [];

async function enter(name, code) {
  const page = await browser.newPage({
    viewport: { width: 320, height: 568 },
    isMobile: true,
    hasTouch: true,
  });
  page.setDefaultTimeout(10000);
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(base);
  await button(page, code ? "Entrar na aldeia" : "Quero narrar").tap();
  const form = page.getByRole("dialog");
  if (code) await form.getByLabel("Código da aldeia").fill(code);
  await form.getByLabel(code ? "Como te chamas?" : "Nome da aldeia").fill(name);
  await button(form, code ? "Entrar na aldeia" : "Criar aldeia").tap();
  await page.locator(".room-code strong").waitFor();
  return page;
}

// Check the actual scrollport before Playwright has a chance to scroll on tap.
async function inView(locator) {
  await expect(locator).toBeVisible();
  await expect
    .poll(() =>
      locator.evaluate((el) => {
        const r = el.getBoundingClientRect();
        const room = document
          .querySelector(".room-content")
          .getBoundingClientRect();
        const tabs = document
          .querySelector(".room-tabs")
          .getBoundingClientRect();
        return (
          r.top >= room.top - 1 &&
          r.bottom <= Math.min(room.bottom, tabs.top) + 1 &&
          r.left >= 0 &&
          r.right <= innerWidth &&
          (!el.matches("button") ||
            el.contains(
              document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
            ))
        );
      }),
    )
    .toBe(true);
}

async function otherPlayers(players) {
  await Promise.all(
    players.map(async ({ page }) => {
      await expect(
        page.locator(".witch-action, .witch-monitor, .elixir, .cure-note"),
      ).toHaveCount(0);
      await expect(page.locator(".player-events")).toContainText(
        "A aldeia adormece.",
      );
      await expect(page.locator(".player-events")).not.toContainText(
        /Pessoa \d\d|Bruxa|poção|curaste|veneno/i,
      );
    }),
  );
}

async function revisit(page) {
  const tabs = page.locator(".room-tabs button");
  await tabs.nth(1).tap();
  await expect(page.locator(".witch-action")).toHaveCount(0);
  await tabs.first().tap();
  await expect(page.locator(".witch-action .confirmed-choice")).toBeVisible();
  await expect(page.locator(".elixir.animating")).toHaveCount(0);
}

async function start(host) {
  await host.getByRole("button", { name: /Normal Segredos/ }).tap();
  await host.locator(".special-picker summary").tap();
  for (const label of await host.locator(".special-picker label").all()) {
    const input = label.locator("input");
    const wanted = (await label.innerText()).trim() === "Bruxa";
    if ((await input.isChecked()) !== wanted) await input.tap();
    await expect(input).toBeChecked({ checked: wanted });
  }
  await button(host, "Adormecer a aldeia").tap();
}

async function noVictim() {
  const host = await enter("Sem vítimas");
  await host.locator(".add-physical summary").tap();
  for (let i = 1; i <= 8; i++) {
    await host.getByLabel("Nome do jogador presencial").fill("Lugar " + i);
    await button(host, "Adicionar jogador").tap();
  }
  await start(host);
  const pack = host.locator(".manual-pack");
  await pack.locator("summary").tap();
  for (const select of await pack.locator("select").all()) {
    await select.selectOption({ label: "Não atacar" });
    await expect(select).toHaveValue("none");
  }
  for (const lock of await pack.locator("button").all()) await lock.tap();
  await button(host, "Concluir e continuar").tap();
  const action = host.locator(".witch-action");
  const monitor = host.locator(".witch-monitor");
  for (const kind of ["cura", "veneno"]) {
    await host.locator(".power-player summary").tap();
    if (kind === "cura") {
      await expect(action).toContainText("não há vítimas");
      await expect(action.locator(".pack-targets button")).toHaveCount(0);
    }
    await button(action, "Guardar a poção").tap();
    await action
      .getByRole("button", { name: /^Confirmar escolha definitiva/ })
      .tap();
    await expect(monitor.locator(".elixir." + kind + ".sealed")).toBeVisible();
    await expect(monitor.locator(".elixir.poured")).toHaveCount(0);
    await button(host, "Já li · continuar").tap();
  }
  await expect(button(host, "Abrir votação")).toBeEnabled();
  await expect(host.locator(".table-shortcut")).toContainText("8 vivos");
  await host.close();
  console.log(
    "Bruxa OK · 8 cartas físicas · sem ataque · duas poções guardadas",
  );
}

try {
  await noVictim();
  const host = await enter("A noite das poções");
  const code = await host.locator(".room-code strong").innerText();
  const players = [];
  for (let i = 1; i <= 25; i += 5) {
    players.push(
      ...(await Promise.all(
        Array.from({ length: 5 }, async (_, j) => {
          const name = "Pessoa " + String(i + j).padStart(2, "0");
          return { name, page: await enter(name, code) };
        }),
      )),
    );
  }
  await start(host);
  await Promise.all(
    players.map(async (player) => {
      await button(player.page, "Revelar a minha carta").tap();
      player.role = await player.page.locator(".card-tools h2").innerText();
      await button(player.page, "Ocultar a minha carta").tap();
    }),
  );
  const wolves = players.filter((p) => p.role === "Lobeco");
  const witch = players.find((p) => p.role === "Bruxa");
  const observers = players.filter((p) => p !== witch);
  assert.equal(wolves.length, 5);
  assert(witch);
  for (const { page } of wolves) {
    const victim = button(page.locator(".pack-targets"), witch.name);
    await victim.evaluate((el) =>
      el.scrollIntoView({ block: "center", behavior: "instant" }),
    );
    await victim.tap();
    await expect(victim).toHaveAttribute("aria-pressed", "true");
  }
  await expect(host.locator(".consensus-status.unanimous")).toContainText(
    witch.name,
  );
  for (const { page } of wolves)
    await button(page, "Confirmar o alvo da alcateia").tap();
  await button(host, "Concluir e continuar").tap();

  const page = witch.page;
  const action = page.locator(".witch-action");
  const targets = action.locator(".pack-targets");
  const review = button(action, "Rever a minha escolha");
  const confirm = action.getByRole("button", {
    name: /^Confirmar escolha definitiva/,
  });
  const monitor = host.locator(".witch-host .witch-monitor");
  const advance = button(host, "Já li · continuar");
  const waiting = host.locator(".guide-actions .step-footer button");
  const cure = action.locator(".elixir.cura");
  const poison = action.locator(".elixir.veneno");
  await expect(monitor).toBeVisible();
  await expect(waiting).toBeDisabled();
  await expect(targets.locator("button")).toHaveCount(1);
  await otherPlayers(observers);
  await button(targets, witch.name).tap();
  await review.tap();
  await expect(action.locator(".confirm-target")).toHaveText(witch.name);
  await expect(action.locator(".elixir.poured, .elixir.animating")).toHaveCount(
    0,
  );
  await inView(cure);
  await inView(confirm);
  await expect(waiting).toBeDisabled();
  await page.evaluate(() => {
    window.pours = [];
    document.addEventListener("animationstart", (e) => {
      if (e.target.closest(".elixir.cura.animating"))
        window.pours.push(e.animationName);
    });
  });
  await confirm.tap();
  await expect(action.locator(".confirmed-choice")).toHaveText(witch.name);
  await expect(cure).toHaveClass(/poured/);
  await inView(cure);
  await expect
    .poll(() => page.evaluate(() => window.pours.length))
    .toBeGreaterThan(0);
  await expect(monitor).toContainText(witch.name);
  await expect(advance).toBeEnabled();
  await revisit(page);
  await expect(cure).toHaveClass(/poured/);
  await expect(action.locator(".confirmed-choice")).toHaveText(witch.name);
  await page.reload();
  await expect(cure).toHaveClass(/poured/);
  await expect(action.locator(".elixir.animating")).toHaveCount(0);
  await host.locator(".room-tabs button").last().tap();
  await host.locator(".turn-reminder").tap();
  await expect(monitor.locator(".elixir.cura.poured")).toBeVisible();
  await expect(monitor.locator(".elixir.animating")).toHaveCount(0);
  await advance.tap();

  // The cured player cannot be poisoned. Undo the last target, then save.
  await expect(targets.locator("button")).toHaveCount(24);
  await expect(button(targets, witch.name)).toHaveCount(0);
  await expect(cure).toHaveClass(/poured/);
  await expect(poison).not.toHaveClass(/poured/);
  await expect(waiting).toBeDisabled();
  const last = targets.locator("button").last();
  const name = (await last.innerText()).trim();
  assert(observers.some((p) => p.name === name));
  await last.evaluate((el) =>
    el.scrollIntoView({ block: "center", behavior: "instant" }),
  );
  await inView(last);
  await last.tap();
  await expect(last).toHaveAttribute("aria-pressed", "true");
  await page.locator(".room-tabs button").nth(1).tap();
  await page.locator(".turn-reminder").tap();
  await inView(last);
  await expect(last).toHaveAttribute("aria-pressed", "true");
  await review.tap();
  await expect(action.locator(".confirm-target")).toHaveText(name);
  await inView(poison);
  await inView(confirm);
  await button(action, "Voltar à escolha").tap();
  await expect(last).toHaveAttribute("aria-pressed", "true");
  await expect(waiting).toBeDisabled();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.evaluate(() => {
    window.effects = [];
    for (const type of ["animationstart", "transitionrun"])
      document.addEventListener(type, (e) => {
        if (e.target.closest(".witch-action"))
          window.effects.push(e.animationName || e.propertyName);
      });
  });
  await button(action, "Guardar a poção").tap();
  await expect(action.locator(".confirm-target")).toHaveText("Guardar a poção");
  await expect(poison).not.toHaveClass(/sealed|poured/);
  await confirm.tap();
  await expect(action.locator(".confirmed-choice")).toHaveText(
    "Poção guardada",
  );
  await expect(poison).toHaveClass(/sealed/);
  await expect(poison).not.toHaveClass(/poured/);
  await expect(monitor).toContainText("Poção guardada");
  await otherPlayers(observers);
  await revisit(page);
  await expect(poison).toHaveClass(/sealed/);
  await expect(cure).toHaveClass(/poured/);
  assert.deepEqual(await page.evaluate(() => window.effects), []);
  await advance.tap();
  await expect(button(host, "Abrir votação")).toBeEnabled();
  await expect(host.locator(".table-shortcut")).toContainText("25 vivos");
  await expect(action).toHaveCount(0);
  await expect(monitor).toHaveCount(0);
  await expect(page.locator(".potions")).toHaveCount(0);
  await button(page, "Revelar a minha carta").tap();
  await expect(page.locator(".my-role .elixir.cura")).toHaveClass(/poured/);
  await expect(page.locator(".my-role .elixir.veneno")).not.toHaveClass(
    /poured/,
  );
  await expect(page.locator(".elixir.animating")).toHaveCount(0);
  await button(page, "Ocultar a minha carta").tap();
  await expect(page.locator(".potions")).toHaveCount(0);
  assert.deepEqual(errors, []);
  console.log(
    "Bruxa OK · 25 jogadores · cura própria e veneno guardado · 320 × 568",
    code,
  );
} finally {
  await browser.close();
}
