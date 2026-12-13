// Disposable room. All actions use the same controls as the players.
import { chromium, webkit } from "playwright-core";
import { witchAction, checkPotion } from "./witch.mjs";
import assert from "node:assert/strict";
const base = process.env.BASE_URL || "http://127.0.0.1:3018";
const browser =
  process.env.QA_BROWSER === "webkit"
    ? await webkit.launch({ executablePath: process.env.QA_WEBKIT })
    : await chromium.launch({ executablePath: process.env.CHROME_PATH });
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
    p.setDefaultTimeout(base.startsWith("https:") ? 30000 : 6000);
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
  const advance = () =>
    host
      .getByRole("button", {
        name: /^(Concluir e continuar|Já li · continuar)$/,
      })
      .tap();
  await host.getByRole("button", { name: /Normal Segredos/ }).tap();
  await host.locator(".special-picker summary").click();
  for (const label of await host.locator(".special-picker label").all()) {
    const input = label.locator("input");
    const wanted = ["Cupido", "Caçador", "Bruxa"].includes(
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
      const name = await p.locator(".card-tools h2").innerText();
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
  const pair = people.slice(0, 2);
  for (const name of pair) await target(cupid, name);
  await tap(cupid, "Rever a minha escolha");
  const review = cupid.locator(".power-review");
  assert.equal(
    await animation(review.locator(".cupid-thread"), "::before"),
    "draw-thread",
  );
  assert.equal(await review.locator(".cupid-pair.bound").count(), 0);
  await tap(cupid, "Voltar à escolha");
  assert.equal(await review.count(), 0);
  await tap(cupid, "Rever a minha escolha");
  assert.equal(
    await cupid.locator(".confirm-target").innerText(),
    pair.join(" e "),
  );
  await cupid
    .getByRole("button", { name: /^Confirmar escolha definitiva/ })
    .tap();
  const receipt = cupid.locator(".power-receipt");
  await receipt.locator(".cupid-pair.bound").waitFor();
  assert.equal(
    await animation(receipt.locator(".cupid-thread svg")),
    "bond-seal",
  );
  assert.equal(await animation(host.locator(".host-pair svg")), "bond-seal");
  assert.equal(
    await receipt.locator(".confirmed-choice").innerText(),
    pair.join(" e "),
  );
  await cupid.getByText("A aguardar o narrador").waitFor();
  assert.equal(await cupid.getByText("É a tua vez").count(), 0);
  assert.equal(await cupid.locator(".power-action > p").count(), 0);
  await advance();
  for (const [index, name] of pair.entries()) {
    const player = pages[Number(name.split(" ")[1])];
    const action = player.locator(".power-action");
    const partner = action.locator(".lover-reveal strong");
    await button(action, "Revelar o meu par").waitFor();
    assert.equal(await partner.isVisible(), false);
    await tap(action, "Revelar o meu par");
    assert.equal(await partner.innerText(), pair[1 - index]);
    assert.equal(await animation(partner), "bond-name");
    assert.equal(
      await animation(action.locator(".cupid-thread svg")),
      "bond-seal",
    );
    await tap(action, "Compreendi");
  }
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
  const witch = players[roles.indexOf("Bruxa")];
  const names = pages.map((_, i) => "Pessoa " + i);
  if (process.env.QA_USE_POTIONS === "1") {
    await target(witch, victim);
    await tap(witch, "Rever a minha escolha");
    await witch
      .getByRole("button", { name: /^Confirmar escolha definitiva/ })
      .tap();
    await witch.locator(".elixir.cura.poured").waitFor();
    await advance();
    await witch.locator(".cure-note").waitFor();
    assert((await witch.locator(".cure-note").innerText()).includes(victim));
    assert.equal(
      await witch
        .locator(".pack-targets")
        .getByRole("button", { name: victim, exact: true })
        .count(),
      0,
    );
    assert.equal(await hunter.locator(".cure-note").count(), 0);
    await target(witch, people[2]);
    await tap(witch, "Rever a minha escolha");
    await witch
      .getByRole("button", { name: /^Confirmar escolha definitiva/ })
      .tap();
    await witch.locator(".elixir.veneno.poured").waitFor();
    await advance();
    await button(host, "Abrir votação").waitFor();
    assert.match(await host.locator(".table-shortcut").innerText(), /7 vivos/);
    await tap(host, "Abrir votação");
    await hunter.locator(".day-candidates").waitFor();
    assert.equal(await hunter.locator(".day-candidates button").count(), 7);
    console.log("Witch real UI OK", code);
  } else {
    for (const kind of ["heal", "poison"]) {
      const save = button(witch, "Guardar a poção");
      await save.waitFor();
      const options = (
        await witch
          .locator(".power-action .pack-targets button")
          .allInnerTexts()
      ).map((s) => names.indexOf(s.trim()));
      assert(options.length && options.every((n) => n > 0));
      const action = witchAction({
        me: pages.indexOf(witch),
        kind,
        round: 1,
        options,
      });
      assert.equal(action.type, "save");
      await save.tap();
      checkPotion(
        action,
        names,
        options,
        await witch.locator(".confirm-target").innerText(),
      );
      await witch
        .getByRole("button", { name: /^Confirmar escolha definitiva/ })
        .tap();
      assert.equal(
        await witch.locator(".confirmed-choice").innerText(),
        "Poção guardada",
      );
      await host.getByText("Poção guardada", { exact: true }).waitFor();
      await advance();
    }
    await hunter.locator(".power-action").waitFor();
    await target(hunter, people[2]);
    await tap(hunter, "Rever a minha escolha");
    assert.equal(await hunter.locator(".hunter-seal").count(), 0);
    assert.equal(
      await hunter.locator(".confirm-target").innerText(),
      people[2],
    );
    await hunter
      .getByRole("button", { name: /^Confirmar escolha definitiva/ })
      .tap();
    const seal = hunter.locator(".hunter-seal");
    assert.equal(await animation(seal), "mark-receipt");
    await hunter.emulateMedia({ reducedMotion: "reduce" });
    assert.equal(await animation(seal), "none");
    assert(await seal.isVisible());
    await advance();
    await tap(host, "Abrir votação");
    const alive = players.filter(
      (p) => p !== hunter && names[pages.indexOf(p)] !== people[2],
    );
    assert.equal(alive.length, 6);
    await host.locator(".vote-wait").waitFor();
    assert.equal(await host.locator(".compact-table").isVisible(), false);
    assert.equal(await host.locator(".vote-meter").getAttribute("max"), "6");
    // Split 3–3, then repeat. Nobody can carry a pending vote across ballots.
    for (const runoff of [false, true]) {
      for (const [i, p] of alive.entries()) {
        const name = names[pages.indexOf(alive[1 - (i % 2)])];
        const choices = p.locator(".day-candidates");
        await choices.waitFor();
        if (runoff) {
          await p.locator(".runoff-call").waitFor();
          assert.equal(await choices.locator("button").count(), 2);
          assert(await button(p, "Confirmar voto").isDisabled());
        }
        await choices.getByRole("button", { name, exact: true }).tap();
        await tap(p, "Confirmar voto");
      }
      await host.locator(".vote-wait").waitFor({ state: "detached" });
      await tap(host, "Encerrar votação");
      if (!runoff) {
        await host.locator(".runoff-call").waitFor();
        assert.equal(
          await animation(host.locator(".runoff-call svg")),
          "weigh",
        );
      }
    }
    await button(host, "Adormecer a aldeia").waitFor();
    assert.match(await host.locator(".table-shortcut").innerText(), /6 vivos/);
    console.log("Mobile motion OK", code);
  }
} finally {
  await browser.close();
}
