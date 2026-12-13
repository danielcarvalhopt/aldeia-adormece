// Disposable local room. The narrator and all 25 players use the mobile UI.
import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:3018";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
});
const errors = [];
const button = (root, name) => root.getByRole("button", { name, exact: true });
const reveal = (page) => button(page, "Revelar o meu par");
const acknowledge = (page) => button(page, "Compreendi");

async function enter(name, code) {
  const page = await browser.newPage({
    viewport: { width: 320, height: 568 },
    hasTouch: true,
    isMobile: true,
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

// Test the actual viewport without letting Playwright scroll the control for us.
async function inView(locator) {
  await expect(locator).toBeVisible();
  await expect
    .poll(() =>
      locator.evaluate((el) => {
        const r = el.getBoundingClientRect();
        const room = document
          .querySelector(".room-content")
          .getBoundingClientRect();
        return (
          r.top >= room.top - 1 &&
          r.bottom <= room.bottom + 1 &&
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

async function observeNight(page) {
  await expect(
    page.locator(".power-action, .bond-progress, .lover-reveal, .cupid-thread"),
  ).toHaveCount(0);
  await expect(page.locator(".room-content")).not.toContainText(
    /Pessoa \d\d|Apaixonado|o teu par/i,
    { useInnerText: true },
  );
}

async function concealed(page, name) {
  await inView(reveal(page));
  await expect(page.locator(".room-content")).not.toContainText(name, {
    useInnerText: true,
  });
  await expect(
    page.getByRole("button", { name: "Compreendi", disabled: false }),
  ).toHaveCount(0);
}

// Headless tabs stay visible. Simulate only the browser visibility events.
async function background(page) {
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
    delete document.hidden;
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(page.locator(".private-screen")).toBeVisible();
  await button(page, "Retomar a partida").tap();
}

async function physicalCards() {
  const host = await enter("Cartas físicas");
  await host.locator(".add-physical summary").tap();
  for (let n = 1; n <= 8; n++) {
    await host.getByLabel("Nome do jogador presencial").fill("Lugar " + n);
    await button(host, "Adicionar jogador").tap();
  }
  await host.getByRole("button", { name: /Normal Segredos/ }).tap();
  await host.locator(".special-picker summary").tap();
  await host.getByRole("checkbox", { name: "Cupido", exact: true }).tap();
  await button(host, "Adormecer a aldeia").tap();
  const manual = host.locator(".power-player details");
  await manual.locator("summary").tap();
  const target = (n) => button(manual.locator(".pack-targets"), "Lugar " + n);
  await target(1).tap();
  await host.locator(".room-tabs button").nth(1).tap();
  await host.locator(".turn-reminder").tap();
  await manual.locator("summary").tap();
  await expect(target(1)).toHaveAttribute("aria-pressed", "true");
  await target(2).tap();
  await button(manual, "Rever a minha escolha").tap();
  await manual
    .getByRole("button", { name: /^Confirmar escolha definitiva/ })
    .tap();
  await expect(host.locator(".host-pair")).toContainText("Lugar 1 e Lugar 2");
  await button(host, "Já li · continuar").tap();
  for (const n of [1, 2]) {
    await expect(manual).toHaveCount(3 - n);
    const first = manual.first();
    await first.locator("summary").tap();
    await reveal(first).tap();
    await acknowledge(first).tap();
    await expect(host.locator(".bond-counter")).toHaveText(n + "/2");
  }
  await button(host, "Já li · continuar").tap();
  await expect(host.locator(".pack-panel")).toBeVisible();
  console.log("Cupido e Apaixonados OK · 8 jogadores com cartas físicas");
}

try {
  await physicalCards();
  const host = await enter("Noite do Cupido");
  const code = await host.locator(".room-code strong").innerText();
  const players = new Map();
  for (let n = 1; n <= 25; n += 5) {
    await Promise.all(
      Array.from({ length: 5 }, async (_, i) => {
        const name = "Pessoa " + String(n + i).padStart(2, "0");
        players.set(name, await enter(name, code));
      }),
    );
  }
  await host.getByRole("button", { name: /Normal Segredos/ }).tap();
  await host.locator(".special-picker summary").tap();
  const checkbox = host.getByRole("checkbox", { name: "Cupido", exact: true });
  await checkbox.tap();
  await expect(checkbox).toBeChecked();
  await button(host, "Adormecer a aldeia").tap();
  const pages = Array.from(players.values());
  await Promise.all(
    pages.map((page) => page.locator(".phase-moment > span").waitFor()),
  );
  const active = await Promise.all(
    pages.map((page) => page.locator(".power-action").count()),
  );
  assert.equal(active.filter(Boolean).length, 1);
  const cupid = pages[active.indexOf(1)];
  const choices = cupid.locator(".power-action .pack-targets");
  await expect(choices.locator("button")).toHaveCount(25);
  // Join order and roles vary. Always choose two other people near the bottom.
  const [a, b] = (await choices.locator("button").allInnerTexts())
    .map((name) => name.trim())
    .filter((name) => players.get(name) !== cupid)
    .slice(-2);
  const first = players.get(a),
    second = players.get(b);
  assert(first && second && first !== second);
  let villager;
  for (const page of pages) {
    if ([cupid, first, second].includes(page)) continue;
    await button(page, "Revelar a minha carta").tap();
    const role = await page.locator(".card-tools h2").innerText();
    await button(page, "Ocultar a minha carta").tap();
    if (role === "Aldeão") {
      villager = page;
      break;
    }
  }
  assert(villager);
  await observeNight(villager);
  const review = button(cupid, "Rever a minha escolha");
  const selected = button(choices, a);
  await selected.evaluate((el) =>
    el.scrollIntoView({ block: "center", behavior: "instant" }),
  );
  await inView(selected);
  await selected.tap();
  await expect(selected).toHaveAttribute("aria-pressed", "true");
  await expect(review).toBeDisabled();
  const top = () =>
    cupid.locator(".room-content").evaluate((el) => el.scrollTop);
  const before = await top();
  assert(before > 0);
  await cupid
    .locator(".room-tabs")
    .getByRole("button", { name: /Cartas em jogo/ })
    .tap();
  await cupid.locator(".turn-reminder").tap();
  await expect(selected).toHaveAttribute("aria-pressed", "true");
  await expect
    .poll(async () => Math.abs((await top()) - before))
    .toBeLessThan(3);
  await inView(selected);

  await button(choices, b).tap();
  await review.tap();
  await inView(cupid.locator(".power-review .cupid-thread"));
  await button(cupid, "Voltar à escolha").tap();
  await expect(cupid.locator(".power-review")).toHaveCount(0);
  await expect(choices.locator('[aria-pressed="true"]')).toHaveCount(2);
  await button(cupid, "Retirar " + b).tap();
  await expect(review).toBeDisabled();
  await button(choices, b).tap();
  await review.tap();
  await cupid.locator(".room-tabs button").nth(1).tap();
  await cupid.locator(".turn-reminder").tap();
  await expect(cupid.locator(".power-review.drawing")).toHaveCount(0);
  const pair = a + " e " + b;
  await expect(cupid.locator(".confirm-target")).toHaveText(pair);
  await host
    .locator(".room-tabs")
    .getByRole("button", { name: /A mesa/ })
    .tap();
  await cupid
    .getByRole("button", { name: /^Confirmar escolha definitiva/ })
    .tap();
  await expect(cupid.locator(".power-receipt .confirmed-choice")).toHaveText(
    pair,
  );
  await expect(host.locator(".turn-reminder")).toContainText(
    "Respostas recebidas",
  );
  await host.locator(".turn-reminder").tap();
  await expect(host.locator(".host-pair")).toContainText(pair);
  await expect(host.locator(".host-pair .tying")).toHaveCount(0);
  await cupid.locator(".room-tabs button").nth(1).tap();
  await cupid.locator(".room-tabs button").first().tap();
  await expect(cupid.locator(".power-receipt .cupid-pair.bound")).toBeVisible();
  await expect(cupid.locator(".tying")).toHaveCount(0);
  await observeNight(villager);

  // The pair is hidden on both devices, even when one has already read it.
  await second.emulateMedia({ reducedMotion: "reduce" });
  await second.evaluate(() => {
    window.loveMotion = [];
    for (const type of ["animationstart", "transitionrun"]) {
      document.addEventListener(type, (e) => {
        if (e.target.closest(".power-action"))
          window.loveMotion.push(e.animationName || e.propertyName);
      });
    }
  });
  await button(second, "O que faz a minha carta?").tap();
  await expect(second.locator(".role-detail")).toBeVisible();
  const advance = button(host, "Já li · continuar");
  await button(host, "Lê agora").tap();
  await inView(host.locator("#bond-close blockquote"));
  await advance.tap();
  const meter = host.locator(".bond-progress");
  await expect(meter).toContainText(/0\s*\/\s*2/);
  await inView(meter);
  await expect(host.locator(".step-footer button")).toBeDisabled();
  await concealed(first, b);
  await expect(second.locator(".role-detail")).toHaveCount(0);
  await concealed(second, a);
  await host.locator(".room-tabs button").last().tap();
  await background(host);
  await host.locator(".turn-reminder").tap();
  await observeNight(villager);
  await reveal(first).tap();
  await expect(first.locator(".lover-reveal strong")).toHaveText(b);
  await background(first);
  await concealed(first, b);
  for (const [page, partner] of [
    [first, b],
    [second, a],
  ]) {
    await reveal(page).tap();
    const name = page.locator(".lover-reveal strong");
    await expect(name).toHaveText(partner);
    await inView(name);
    await inView(acknowledge(page));
    await acknowledge(page).tap();
    await expect(page.locator(".lover-reveal")).toHaveCount(0);
    await expect(button(page, "Rever o meu par")).toBeVisible();
    if (page === first) {
      await expect(meter).toContainText(/1\s*\/\s*2/);
      await inView(meter);
      await expect(host.locator(".step-footer button")).toBeDisabled();
      await button(page, "Rever o meu par").tap();
      await expect(name).toHaveText(partner);
      await expect(acknowledge(page)).toHaveCount(0);
      await button(page, "Ocultar o meu par").tap();
      await concealed(second, a);
      await observeNight(villager);
    }
  }
  await expect(meter).toContainText(/2\s*\/\s*2/);
  await inView(meter);
  await expect(advance).toBeEnabled();
  await button(host, "Lê agora").tap();
  await inView(host.locator("#bond-close blockquote"));
  assert.deepEqual(await second.evaluate(() => window.loveMotion), []);
  await advance.tap();
  await expect(host.locator(".pack-panel")).toBeVisible();
  await expect(meter).toHaveCount(0);
  for (const page of [cupid, first, second]) {
    await expect(page.locator(".cupid-thread, .lover-reveal")).toHaveCount(0);
  }
  assert.deepEqual(errors, []);
  console.log("Cupido e Apaixonados OK · 25 jogadores · 320 × 568", code);
} finally {
  await browser.close();
}
