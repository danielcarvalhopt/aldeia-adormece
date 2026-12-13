// Disposable local room. All 26 sessions join, vote and confirm by touch.
import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:3018";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
});
const errors = [];
const button = (root, name) => root.getByRole("button", { name, exact: true });
const status = (page) => page.locator(".consensus-status");
const confirm = (page) => button(page, "Confirmar o alvo da alcateia");
const target = (page, name) => button(page.locator(".pack-targets"), name);
const noAttack = "Não atacar nesta noite";

async function enter(code, name) {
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

// Playwright visibility alone doesn't detect a summary hidden by a scrollport,
// a sticky control or the bottom tabs. Do not scroll the summary into view.
async function inView(locator) {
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
          el.contains(
            document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
          )
        );
      }),
    )
    .toBe(true);
}

async function choose(page, name) {
  const choice = target(page, name);
  await choice.evaluate((el) =>
    el.scrollIntoView({ block: "center", behavior: "instant" }),
  );
  await inView(choice);
  await choice.tap();
  await expect(choice).toHaveAttribute("aria-pressed", "true");
}

async function privateNight(villager) {
  await expect(
    villager.locator(".pack-panel, .consensus-status, .pack-votes"),
  ).toHaveCount(0);
  await expect(villager.locator(".room-content")).not.toContainText(
    /confirmações anuladas|Não atacar|consenso/i,
  );
}

try {
  const host = await enter(null, "Noite da alcateia");
  const code = await host.locator(".room-code strong").innerText();
  const players = [];
  for (let i = 0; i < 25; i += 5) {
    players.push(
      ...(await Promise.all(
        Array.from({ length: 5 }, (_, j) => enter(code, `Pessoa ${i + j + 1}`)),
      )),
    );
  }
  await button(host, "Adormecer a aldeia").tap();
  await Promise.all(
    players.map((p) => p.locator(".phase-moment > span").waitFor()),
  );
  const wolves = [],
    others = [];
  for (const p of players) {
    ((await p.locator(".pack-panel").count()) ? wolves : others).push(p);
  }
  assert.equal(wolves.length, 5);
  let villager;
  for (const p of others) {
    await button(p, "Revelar a minha carta").tap();
    const role = await p.locator(".card-tools h2").innerText();
    await button(p, "Ocultar a minha carta").tap();
    if (role === "Aldeão") {
      villager = p;
      break;
    }
  }
  assert(villager);
  const [first, second, reduced] = wolves;
  await reduced.emulateMedia({ reducedMotion: "reduce" });
  await reduced.evaluate(() => {
    window.packMotion = [];
    for (const type of ["animationstart", "transitionrun"])
      document.addEventListener(type, (event) => {
        if (event.target.closest(".pack-panel"))
          window.packMotion.push(event.animationName || event.propertyName);
      });
  });
  await inView(status(host));
  await privateNight(villager);
  // Measure actual events as well as the persistent state. A restored tab
  // must not claim there was a new vote or a second lock.
  await host.evaluate(() => {
    window.effects = [];
    for (const type of ["animationstart", "transitionrun"])
      document.addEventListener(type, (e) => {
        if (e.target.closest(".pack-panel"))
          window.effects.push(e.animationName || e.propertyName);
      });
  });
  const startingTop = await host
    .locator(".narrator-script")
    .evaluate((el) => el.getBoundingClientRect().top);
  const options = first.locator(".pack-targets button");
  await expect(options).toHaveCount(21);
  const lastName = (await options.nth(19).innerText()).trim();
  for (const page of wolves) await choose(page, lastName);
  await expect(host.locator(".consensus-status.unanimous")).toContainText(
    lastName,
  );
  await inView(status(host));
  await inView(status(first));
  await expect
    .poll(() => host.evaluate(() => window.effects))
    .toContain("stroke-dashoffset");
  await confirm(first).tap();
  await confirm(second).tap();
  await expect(
    host.locator(".pack-votes [aria-label='Confirmado']"),
  ).toHaveCount(2);
  await expect(first.locator(".pack-confirm")).toBeDisabled();
  await privateNight(villager);
  await first.locator(".room-tabs button").nth(1).tap();
  await expect(first.locator(".turn-reminder")).toContainText(
    "Voto confirmado",
  );

  // Someone else changes the target while two wolves have already confirmed.
  await choose(reduced, noAttack);
  await expect(first.locator(".turn-reminder")).toContainText("O alvo mudou");
  await first.locator(".turn-reminder").tap();
  await expect(first.locator(".pack-update")).toHaveCount(0);
  await expect(target(first, lastName)).toHaveAttribute("aria-pressed", "true");
  // Headless tabs stay visible. Simulate only the browser visibility events.
  await second.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
    delete document.hidden;
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(second.locator(".private-screen")).toBeVisible();
  await button(second, "Retomar a partida").tap();
  await expect(target(second, lastName)).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  for (const page of [host, ...wolves]) {
    await expect(status(page)).toContainText("2 confirmações anuladas");
    await expect(
      page.locator(".pack-votes [aria-label='Confirmado']"),
    ).toHaveCount(0);
    await inView(status(page));
    if (page !== host)
      await expect(page.locator(".pack-confirm")).toBeDisabled();
  }
  await privateNight(villager);
  for (const page of wolves.filter((p) => p !== reduced))
    await choose(page, noAttack);
  for (const page of [host, ...wolves]) {
    await expect(page.locator(".consensus-status.unanimous")).toContainText(
      /Não atacar/i,
    );
    await expect(status(page)).not.toContainText("anuladas");
    await inView(status(page));
  }
  for (const page of wolves) {
    await expect(host.locator(".consensus-status.locked")).toHaveCount(0);
    await expect(confirm(page)).toBeEnabled();
    await confirm(page).tap();
  }
  for (const page of [host, ...wolves]) {
    await expect(page.locator(".consensus-status.locked")).toContainText(
      /Não atacar/i,
    );
    await inView(status(page));
    if (page !== host) {
      await expect(page.locator(".pack-confirm")).toBeDisabled();
      await expect(page.locator(".pack-targets button:enabled")).toHaveCount(0);
    }
  }
  await privateNight(villager);
  assert.deepEqual(await reduced.evaluate(() => window.packMotion), []);
  await expect
    .poll(() =>
      host.evaluate(
        () => window.effects.filter((n) => n === "pack-stamp").length,
      ),
    )
    .toBe(1);
  assert.equal(
    await host
      .locator(".narrator-script")
      .evaluate((el) => el.getBoundingClientRect().top),
    startingTop,
  );
  await host.locator(".pack-jump").tap();
  await inView(host.locator("#pack-close"));
  await expect(host.locator("#pack-close")).toContainText("Lê agora");
  await button(host, "A mesa").tap();
  await expect(host.locator(".turn-reminder")).toContainText("voltar ao guião");
  await host.locator(".turn-reminder").tap();
  await expect(host.locator(".consensus-status.locked")).toHaveCount(1);
  await expect(host.locator(".sealed-now, .pack-update")).toHaveCount(0);
  await host.locator(".pack-jump").tap();
  await inView(host.locator("#pack-close"));
  assert.equal(
    await host.evaluate(
      () => window.effects.filter((n) => n === "pack-stamp").length,
    ),
    1,
  );
  await button(host, "Concluir e continuar").tap();
  await expect(host.locator(".pack-panel")).toHaveCount(0);
  for (const page of wolves) await expect(status(page)).toHaveCount(0);
  assert.deepEqual(errors, []);
  console.log("Pack UI OK · 25 players · 5 wolves · 320 × 568", code);
} finally {
  await browser.close();
}
