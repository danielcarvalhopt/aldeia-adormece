// Disposable local room with one narrator and 25 independent mobile sessions.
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

// Test the scrollport before Playwright scrolls the target into view on tap.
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

async function otherPlayers(players, secret) {
  await Promise.all(
    players.map(async ({ page }) => {
      await expect(
        page.locator(
          ".seer-action, .seer-monitor, .seer-answer, .seer-delivery, .seer-eye, .vision-result",
        ),
      ).toHaveCount(0);
      await expect(page.locator(".room-content")).not.toContainText(secret);
      await expect(page.locator(".player-events")).not.toContainText(
        /Tens uma resposta|Revelar a visão|Rever a visão|Resposta entregue/i,
      );
    }),
  );
}

async function background(page) {
  // Headless tabs stay foregrounded. Only browser visibility is simulated.
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
    delete document.hidden;
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(page.locator(".vision-result")).toHaveCount(0);
  if (await page.locator(".private-screen").isVisible())
    await button(page, "Retomar a partida").tap();
}

try {
  const host = await enter("A noite da Vidente");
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
  await button(host, "Adormecer a aldeia").tap();
  await Promise.all(
    players.map(async (player) => {
      await button(player.page, "Revelar a minha carta").tap();
      player.role = await player.page.locator(".card-tools h2").innerText();
      await button(player.page, "Ocultar a minha carta").tap();
    }),
  );

  const wolves = players.filter((p) => p.role === "Lobeco");
  const seer = players.find((p) => p.role === "Vidente");
  const victim = players.find((p) => p.role === "Aldeão");
  const observers = players.filter((p) => p !== seer);
  assert.equal(wolves.length, 5);
  assert(seer && victim);
  for (const { page } of wolves) {
    const target = button(page.locator(".pack-targets"), victim.name);
    await target.evaluate((el) =>
      el.scrollIntoView({ block: "center", behavior: "instant" }),
    );
    await target.tap();
    await expect(target).toHaveAttribute("aria-pressed", "true");
  }
  await expect(host.locator(".consensus-status.unanimous")).toContainText(
    victim.name,
  );
  for (const { page } of wolves)
    await button(page, "Confirmar o alvo da alcateia").tap();
  await button(host, "Concluir e continuar").tap();

  const { page } = seer;
  const action = page.locator(".seer-action");
  const choices = action.locator(".pack-targets");
  const review = button(action, "Rever a minha escolha");
  const confirm = action.getByRole("button", {
    name: /^Confirmar escolha definitiva/,
  });
  const monitor = host.locator(".seer-monitor");
  const script = host.locator(".narrator-script");
  const advance = button(host, "Já li · continuar");
  await inView(monitor);
  await expect(host.locator(".step-footer button")).toBeDisabled();
  await expect(choices.locator("button").first()).toBeVisible();
  // Seat order can differ from connection order within each batch.
  const name = (await choices.locator("button").allInnerTexts())
    .map((s) => s.trim())
    .findLast((n) => n !== seer.name);
  const target = observers.find((p) => p.name === name);
  assert(target && target !== victim);
  const secret =
    name + " é " + (target.role === "Lobeco" ? "Lobo" : "Aldeão") + ".";
  await otherPlayers(observers, secret);
  await expect(page.locator(".seer-eye.open, .vision-result")).toHaveCount(0);
  const last = button(choices, name);
  await last.evaluate((el) =>
    el.scrollIntoView({ block: "center", behavior: "instant" }),
  );
  await inView(last);
  await last.tap();
  await expect(last).toHaveAttribute("aria-pressed", "true");
  const tabs = page.locator(".room-tabs button");
  await tabs.nth(1).tap();
  await page.locator(".turn-reminder").tap();
  await inView(last);
  await expect(last).toHaveAttribute("aria-pressed", "true");
  await inView(review);
  await review.tap();
  await expect(action.locator(".confirm-target")).toContainText(name);
  await button(action, "Voltar à escolha").tap();
  await expect(last).toHaveAttribute("aria-pressed", "true");
  await review.tap();
  await inView(confirm);
  await expect(host.locator(".step-footer button")).toBeDisabled();
  await confirm.tap();
  await expect(action.locator(".confirmed-choice")).toContainText(name);
  await expect(advance).toBeEnabled();
  await expect(monitor).toContainText(name);
  await expect(script).not.toContainText(name);
  await expect(
    page.locator(".seer-answer, .seer-eye.open, .vision-result"),
  ).toHaveCount(0);
  await expect(host.locator(".seer-delivery, .vision-result")).toHaveCount(0);
  await tabs.nth(1).tap();
  await button(monitor, "Lê agora").tap();
  await expect(script.locator("#seer-close")).toContainText("Lê agora");
  await advance.tap();
  await expect(page.locator(".turn-reminder")).toContainText(
    "Tens uma resposta",
  );
  await expect(page.locator(".room-content")).not.toContainText(secret);
  await page.locator(".turn-reminder").tap();

  const delivery = host.locator(".seer-delivery");
  const answer = page.locator(".seer-answer");
  const reveal = button(answer, "Revelar a visão");
  const hide = button(answer, "Ocultar a visão");
  const reopen = button(answer, "Rever a visão");
  const result = answer.locator(".vision-result");
  await expect(delivery).toContainText("Resposta entregue");
  await expect(script).not.toContainText(name);
  await expect(host.locator(".room-content")).not.toContainText(secret, {
    useInnerText: true,
  });
  await expect(answer).toContainText("Tens uma resposta");
  await expect(page.locator(".room-content")).not.toContainText(secret, {
    useInnerText: true,
  });
  await expect(result).toHaveCount(0);
  await inView(answer.locator(".seer-eye.closed"));
  await inView(reveal);
  await reveal.tap();
  await expect(answer.locator(".seer-eye.open")).toBeVisible();
  await expect(result).toContainText(secret);
  await expect(result).not.toContainText("Lobeco");
  await inView(result);
  await inView(hide);
  await otherPlayers(observers, secret);
  await expect(delivery.locator(".vision-result")).toHaveCount(0);
  await hide.tap();
  await expect(result).toHaveCount(0);
  await expect(answer.locator(".seer-eye.closed")).toBeVisible();

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.evaluate(() => {
    window.effects = [];
    for (const type of ["animationstart", "transitionrun"])
      document.addEventListener(type, (e) => {
        if (e.target.closest(".seer-answer"))
          window.effects.push(e.animationName || e.propertyName);
      });
  });
  await reopen.tap();
  await expect(result).toContainText(secret);
  await inView(result);
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
  assert.deepEqual(await page.evaluate(() => window.effects), []);
  await background(page);
  await expect(answer.locator(".seer-eye.closed")).toBeVisible();
  await reopen.tap();
  await expect(result).toContainText(secret);
  await tabs.nth(1).tap();
  await tabs.first().tap();
  await expect(answer.locator(".seer-eye.closed")).toBeVisible();
  await expect(result).toHaveCount(0);

  await button(delivery, "Consultar em privado").tap();
  await expect(delivery.locator(".vision-result")).toContainText(secret);
  await expect(script).not.toContainText(name);
  await expect(result).toHaveCount(0);
  await background(host);
  await expect(script).not.toContainText(name);
  // Reopening via the private table must not put the answer back in the script.
  for (const tab of ["A mesa", "Bloco de notas"]) {
    await button(host, tab).tap();
    const log = host.locator(".private-log");
    await expect(log).toHaveCount(1);
    await expect(host.locator(".room-content")).not.toContainText(secret);
    await log.locator("button").tap();
    await expect(log.locator("dialog")).toContainText(secret);
    await button(log, "Ocultar a resposta").tap();
    await expect(log.locator("dialog")).toHaveCount(0);
  }
  await button(host, "A partida").tap();
  await reopen.tap();
  await expect(result).toHaveText(secret);
  await button(host, "Abrir votação").tap();
  await expect(answer).toHaveClass(/compact/);
  await expect(result).toHaveCount(0);
  await expect(delivery).toHaveCount(0);
  await reopen.tap();
  await inView(result);
  await hide.tap();
  await expect(page.locator(".day-candidates")).toBeVisible();
  await button(host, "Encerrar votação").tap();
  await button(host, "Continuar a votação").tap();
  await expect(page.locator(".day-candidates")).toBeVisible();
  await button(host, "Encerrar votação").tap();
  await button(host, "Confirmar fecho").tap();
  await button(host, "Adormecer a aldeia").tap();
  const history = page.locator(".seer-history");
  await expect(answer).toHaveCount(0);
  await expect(page.locator(".room-content")).not.toContainText(secret);
  await history.locator("summary").tap();
  await button(history, "Noite 1").tap();
  await expect(history.locator(".vision-result")).toHaveText(secret);
  await button(history, "Ocultar a resposta").tap();
  await expect(history.locator(".vision-result")).toHaveCount(0);
  assert.deepEqual(errors, []);
  console.log(
    "Vidente OK · 25 jogadores · revelação privada · 320 × 568",
    code,
  );
} finally {
  await browser.close();
}
