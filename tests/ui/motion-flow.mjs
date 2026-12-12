// Disposable local room. All actions use the same controls as the players.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const base = process.env.BASE_URL || "http://127.0.0.1:3018";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
});
const pages = [];
const button = (p, name) => p.getByRole("button", { name, exact: true });
const tap = async (p, name) => button(p, name).tap();
const animation = (locator, pseudo = null) =>
  locator.evaluate(
    (el, pseudo) => getComputedStyle(el, pseudo).animationName,
    pseudo,
  );
try {
  let code;
  for (let n = 0; n <= 8; n++) {
    const p = await browser.newPage({
      viewport: { width: 320, height: 568 },
      hasTouch: true,
      isMobile: true,
    });
    p.setDefaultTimeout(6000);
    pages.push(p);
    await p.goto(base);
    await tap(p, n ? "Entrar na aldeia" : "Quero narrar");
    const form = p.getByRole("dialog");
    if (n) {
      await form.getByLabel("Código da aldeia").fill(code);
      await form.getByLabel("Como te chamas?").fill("Pessoa " + n);
    } else await form.getByLabel("Nome da aldeia").fill("Teste de movimento");
    await form
      .getByRole("button", { name: n ? "Entrar na aldeia" : "Criar aldeia" })
      .tap();
    code = await p.locator(".room-code strong").innerText();
  }
  const [host, ...players] = pages;
  const advance = () => tap(host, "Concluir e continuar");
  await host.getByRole("button", { name: /Normal Segredos/ }).tap();
  await host.locator(".special-picker summary").click();
  for (const label of await host.locator(".special-picker label").all()) {
    const input = label.locator("input");
    const wanted = ["Cupido", "Caçador"].includes(
      (await label.innerText()).trim(),
    );
    if ((await input.isChecked()) !== wanted) {
      await input.tap();
      await label
        .locator(wanted ? "input:checked" : "input:not(:checked)")
        .waitFor();
    }
  }
  const header = async () =>
    (await host.locator(".room-content").boundingBox()).y;
  const before = await header();
  await tap(host, "Adormecer a aldeia");
  await host.locator(".phase-moment > span").waitFor();
  assert.equal(await header(), before);
  assert.equal(
    await animation(host.locator(".phase-moment > span")),
    "phase-fade",
  );
  const roles = await Promise.all(
    players.map(async (p) => {
      await tap(p, "Revelar a minha carta");
      const name = await p.locator(".my-role h2").innerText();
      await tap(p, "Ocultar a minha carta");
      return name;
    }),
  );
  const cupid = players[roles.indexOf("Cupido")];
  const hunter = players[roles.indexOf("Caçador")];
  assert(hunter);
  const people = roles.flatMap((r, i) =>
    r === "Aldeão" ? ["Pessoa " + (i + 1)] : [],
  );
  const target = async (p, name) =>
    p.locator(".pack-targets").getByRole("button", { name, exact: true }).tap();
  for (const name of people.slice(0, 2)) await target(cupid, name);
  await tap(cupid, "Rever a minha escolha");
  assert.equal(
    await animation(cupid.locator(".cupid-thread"), "::before"),
    "draw-thread",
  );
  await tap(cupid, "Voltar à escolha");
  assert.equal(await cupid.locator(".cupid-thread").count(), 0);
  await tap(cupid, "Rever a minha escolha");
  await tap(cupid, "Confirmar escolha definitiva");
  await advance();
  for (const name of people.slice(0, 2))
    await tap(pages[Number(name.split(" ")[1])], "Compreendi");
  await advance();
  await host.locator(".pack-panel").waitFor();
  const wolves = players.filter((_, i) => roles[i] === "Lobeco");
  assert.equal(wolves.length, 2);
  const victim = "Pessoa " + (players.indexOf(hunter) + 1);
  for (const wolf of wolves) await target(wolf, victim);
  await host.locator(".unanimous").waitFor();
  assert.equal(
    await animation(host.locator(".pack-update").first()),
    "pack-flash",
  );
  assert.match(await host.locator(".consensus-status").innerText(), /Falta/);
  for (const wolf of wolves) await tap(wolf, "Confirmar o alvo da alcateia");
  await advance();
  await hunter.locator(".power-action").waitFor();
  await target(hunter, people[2]);
  await tap(hunter, "Rever a minha escolha");
  assert.equal(await hunter.locator(".hunter-seal").count(), 0);
  await tap(hunter, "Confirmar escolha definitiva");
  const seal = hunter.locator(".hunter-seal");
  assert.equal(await animation(seal), "mark-receipt");
  await hunter.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(await animation(seal), "none");
  assert(await seal.isVisible());
  console.log("Mobile motion OK", code);
} finally {
  await browser.close();
}
