// One narrator and 25 independent mobile sessions. Every decision is made by touch.
import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
});
const base = process.env.BASE_URL || "http://127.0.0.1:3018";
const errors = [];
const button = (parent, name) =>
  parent.getByRole("button", { name, exact: true });

async function join(name, code) {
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

// Test the actual hit point before Playwright scrolls a covered button into view.
async function reachable(locator) {
  await expect(locator).toBeVisible();
  await expect
    .poll(() =>
      locator.evaluate((el) => {
        const r = el.getBoundingClientRect();
        const area = document
          .querySelector(".room-content")
          .getBoundingClientRect();
        return (
          r.left >= 0 &&
          r.right <= innerWidth &&
          r.top >= area.top - 1 &&
          r.bottom <= area.bottom + 1 &&
          el.contains(
            document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
          )
        );
      }),
    )
    .toBe(true);
}

async function pick(page, name) {
  const choice = button(page.locator(".pack-targets"), name);
  await choice.evaluate((el) =>
    el.scrollIntoView({ block: "center", behavior: "instant" }),
  );
  await reachable(choice);
  await choice.tap();
  await expect(choice).toHaveAttribute("aria-pressed", "true");
  return choice;
}

async function confirm(host, page, names) {
  const action = page.locator(".role-action");
  const monitor = host.locator(".role-monitor");
  const script = host.locator(".narrator-script");
  const review = button(action, "Rever a minha escolha");
  await reachable(review);
  await review.tap();
  const summary = names.join(" e ");
  await expect(action.locator(".confirm-target")).toHaveText(summary);
  await button(action, "Voltar à escolha").tap();
  for (const name of names)
    await expect(button(action, name)).toHaveAttribute("aria-pressed", "true");
  await review.tap();
  const commit = action.getByRole("button", {
    name: /^Confirmar escolha definitiva/,
  });
  await reachable(commit);
  await expect(host.locator(".step-footer button")).toBeDisabled();
  await commit.tap();
  await expect(action.locator(".confirmed-choice")).toHaveText(summary);
  await expect(monitor.locator("strong")).toHaveText(summary);
  for (const name of names) await expect(script).not.toContainText(name);
  await button(monitor, "Lê agora").tap();
  await expect(script.locator("#role-close")).toContainText("Lê agora");
}

const mail = (page) => page.locator(".secret-mail");
const dialog = (page) => page.locator(".private-reply");

async function consult(page) {
  await expect(mail(page)).toContainText("Tens uma mensagem");
  await expect(
    page.locator(".role-action,.private-reply,.message-text,.turn-card"),
  ).toHaveCount(0);
  const reveal = button(mail(page), "Consultar em privado");
  await reachable(reveal);
  await reveal.tap();
  await expect(dialog(page)).toBeVisible();
  return dialog(page);
}

try {
  const host = await join("Vale da Lua");
  const code = await host.locator(".room-code strong").innerText();
  await host.getByRole("button", { name: /Avançada/ }).tap();
  await host.locator(".special-picker summary").tap();
  for (const label of await host.locator(".special-picker label").all()) {
    const enabled = ["Raposa", "Careto"].includes(
      (await label.innerText()).trim(),
    );
    const input = label.locator("input");
    if ((await input.isChecked()) !== enabled) await input.tap();
    await expect(input).toBeChecked({ checked: enabled });
  }
  const players = [];
  for (let offset = 0; offset < 25; offset += 5)
    players.push(
      ...(await Promise.all(
        Array.from({ length: 5 }, async (_, i) => {
          const name = "Pessoa " + String(offset + i + 1).padStart(2, "0");
          return { name, page: await join(name, code) };
        }),
      )),
    );
  await button(host, "Adormecer a aldeia").tap();
  await Promise.all(
    players.map(async (p) => {
      await button(p.page, "Revelar a minha carta").tap();
      p.role = await p.page.locator(".card-tools h2").innerText();
      await button(p.page, "Ocultar a minha carta").tap();
    }),
  );
  const fox = players.find((p) => p.role === "Raposa").page;
  const mask = players.find((p) => p.role === "Careto").page;
  const wolves = players.filter((p) => p.role === "Lobeco");
  assert.equal(wolves.length, 5);
  for (const p of wolves) await pick(p.page, "Não atacar nesta noite");
  for (const p of wolves)
    await button(p.page, "Confirmar o alvo da alcateia").tap();
  await button(host, "Concluir e continuar").tap();

  // Read seat order from the live list. The last player's right neighbour is the first.
  const choices = fox.locator(".raposa-action .pack-targets button");
  await expect(choices).toHaveCount(25);
  const seats = (await choices.allInnerTexts()).map((s) =>
    players.find((p) => p.name === s.trim()),
  );
  const trio = [seats.at(-2), seats.at(-1), seats[0]];
  const wolf = seats.findLast((p) => p.role === "Lobeco");
  const villager = seats.findLast((p) => p.role === "Aldeão");
  const observer = seats.find(
    (p) => p.role === "Aldeão" && p !== villager,
  ).page;
  const centre = trio[1].name;
  const names = trio.map((p) => p.name);
  const danger = trio.some((p) => p.role === "Lobeco");
  const last = await pick(fox, centre);
  await expect(fox.locator(".role-trio span")).toHaveText(names);
  await fox.locator(".room-tabs button").nth(1).tap();
  await fox.locator(".turn-reminder").tap();
  await reachable(last);
  await expect(fox.locator(".role-trio span")).toHaveText(names);
  await confirm(host, fox, [centre]);
  await expect(mail(fox)).toHaveCount(0);
  const advance = button(host, "Já li · continuar");
  await advance.tap();
  const result = await consult(fox);
  await expect(
    observer.locator(".role-trio,.secret-mail,.private-reply"),
  ).toHaveCount(0);
  await expect(observer.locator(".room-content")).not.toContainText(
    /trio|Raposa/,
  );
  await expect(result.locator(".seer-eye.open")).toBeVisible();
  await expect(result).toContainText(
    new Intl.ListFormat("pt-PT").format(names),
  );
  await expect(result).toContainText(
    danger ? "Manténs o teu poder" : "Perdeste o teu poder",
  );
  await button(result, "Ocultar a resposta").tap();
  await expect(dialog(fox)).toHaveCount(0);
  const delivery = host.locator(".seer-delivery");
  await expect(delivery).toContainText("Resposta entregue");
  await expect(host.locator(".narrator-script")).not.toContainText(
    /trio|Raposa/,
  );
  await expect(dialog(host)).toHaveCount(0);
  await button(delivery, "Consultar em privado").tap();
  await expect(dialog(host)).toContainText(
    danger ? "Há pelo menos um Lobo" : "Não há Lobos",
  );
  await button(dialog(host), "Ocultar a resposta").tap();

  // A real exchange between two different teams. Neither recipient gets a preview.
  await villager.page.emulateMedia({ reducedMotion: "reduce" });
  await villager.page.evaluate(() => {
    window.effects = [];
    for (const event of ["animationstart", "transitionrun"])
      document.addEventListener(event, (e) => {
        if (e.target.closest(".secret-mail"))
          window.effects.push(e.animationName || e.propertyName);
      });
  });
  await pick(mask, wolf.name);
  await expect(button(mask, "Rever a minha escolha")).toBeDisabled();
  await pick(mask, villager.name);
  await confirm(host, mask, [wolf.name, villager.name]);
  for (const p of [wolf, villager]) await expect(mail(p.page)).toHaveCount(0);
  await advance.tap();
  await expect(observer.locator(".chapter")).toBeVisible();
  await expect(mask.locator(".role-action,.secret-mail")).toHaveCount(0);
  await expect(
    observer.locator(
      ".secret-mail,.role-monitor,.role-action,.role-trio,.private-reply",
    ),
  ).toHaveCount(0);
  await expect(host.locator(".narrator-script")).not.toContainText(
    /Pessoa|Lobeco|Careto/,
  );
  for (const [person, expected] of [
    [wolf, villager.role],
    [villager, wolf.role],
  ]) {
    const page = person.page;
    await expect(page.locator(".secret-card")).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    const opened = await consult(page);
    await expect(opened.locator(".turn-card")).toBeVisible();
    await expect(opened.locator("h2")).toHaveText(expected);
    await button(opened, "Ocultar a resposta").tap();
    await expect(dialog(page)).toHaveCount(0);
    await button(page, "Revelar a minha carta").tap();
    await expect(page.locator(".card-tools h2")).toHaveText(expected);
    await button(page, "Ocultar a minha carta").tap();
  }
  assert.deepEqual(await villager.page.evaluate(() => window.effects), []);
  assert.deepEqual(errors, []);
  console.log("Raposa e Careto OK · 25 jogadores · 320 × 568", code);
} finally {
  await browser.close();
}
