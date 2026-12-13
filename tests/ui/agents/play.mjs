import { chromium } from "playwright-core";
import fs from "node:fs";
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { checkPotion } from "../witch.mjs";
import { choose, defend, potionDecision, rebut, traits } from "./strategy.mjs";
import { publicMemory, decisionSeed, seededDecision } from "./memory.mjs";
const control = process.env.QA_MEMORY === "initial";
const series = control ? "fifthControl" : "fifth";
const n = 25,
  trial = Number(process.argv[2]);
const deal = JSON.parse(
  fs.readFileSync(new URL("./deals.json", import.meta.url)),
)[trial - 1];
assert(deal);
// Replay only relative speaking order, never old choices or roles.
const orders = JSON.parse(
  fs.readFileSync(new URL("./order.json", import.meta.url)),
)[trial - 1];
function orderVoters(voters, key) {
  const order = (orders[key] || []).filter((n) => voters.includes(n));
  let seed = trial * 1009 + Number(key.match(/\d+/)[0]) * 31 + key.length;
  for (const n of voters.filter((n) => !order.includes(n))) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    order.splice(Math.floor((seed / 2 ** 32) * (order.length + 1)), 0, n);
  }
  voters.splice(0, voters.length, ...order);
}
const out = "output/" + series + "/" + n + "-" + trial + "/",
  dir = out,
  base = "http://127.0.0.1:" + ((control ? 3280 : 3270) + trial);
if (fs.existsSync(out + "clicks.jsonl"))
  throw Error("Use an empty output directory for each trial");
fs.mkdirSync(out, { recursive: true });
const agents = await Promise.all(
  Array.from(
    { length: n },
    async (_, i) =>
      (
        await import(
          "./profiles/p" + (1 + ((i + 5 * (trial - 1)) % 25)) + ".mjs"
        )
      ).default,
  ),
);
const errors = [];
const browser = await chromium.launch({
  args: [
    "--disable-gpu",
    "--disable-background-timer-throttling",
    "--disable-renderer-backgrounding",
    "--disable-backgrounding-occluded-windows",
  ],
  executablePath: process.env.QA_CHROME,
});
const names = [
  "Narrador",
  "Ana",
  "Bento",
  "Cátia",
  "Diogo",
  "Elsa",
  "Fábio",
  "Gabi",
  "Hélder",
  "Isa",
  "José",
  "Luz",
  "Mário",
  "Noa",
  "Olga",
  "Pedro",
  "Rita",
  "Sofia",
  "Tomás",
  "Vera",
  "Xavier",
  "Yara",
  "Zé",
  "Inês",
  "Luís",
  "Marta",
].map((n, i) => "P" + String(i).padStart(2, "0") + " " + n);
const pages = [],
  log = (...s) => console.log(...s),
  btn = (i, name) => pages[i].getByRole("button", { name, exact: true }),
  click = async (i, name) => {
    await btn(i, name).tap();
    fs.appendFileSync(
      out + "clicks.jsonl",
      JSON.stringify({ i, name, at: Date.now() }) + "\n",
    );
  },
  shot = async (i, k) => {
    if (trial > 1 && !["failure", "end", "total-vote1"].includes(k)) return;
    await pages[i]
      .screenshot({ path: out + k + ".jpg", quality: 78, timeout: 6000 })
      .catch((e) => log("screenshot unavailable", k));
  };
async function create(i) {
  const [width, height] = [
    [375, 667],
    [390, 844],
    [320, 568],
    [412, 915],
  ][i % 4];
  const p = (pages[i] = await browser.newPage({
    viewport: { width, height },
    hasTouch: true,
    isMobile: true,
    reducedMotion: i === 6 ? "reduce" : "no-preference",
  }));
  p.setDefaultTimeout(90000);
  p.on("pageerror", (e) => errors.push([i, e.message]));
  await p.goto(base);
  await p.evaluate(() => {
    window.motion = [];
    for (const event of ["animationstart", "animationend", "animationcancel"])
      document.addEventListener(event, (e) => {
        if (
          [
            "pack-flash",
            "phase-fade",
            "draw-thread",
            "mark-receipt",
            "weigh",
            "deal-final",
            "open-eye",
            "tilt-flask",
          ].includes(e.animationName)
        )
          window.motion.push([
            Date.now(),
            event,
            e.animationName,
            e.elapsedTime,
            document.querySelector(".phase-moment")?.innerText,
          ]);
      });
  });
  log("build", i, await p.locator("script[src]").first().getAttribute("src"));
  await click(i, i ? "Entrar na aldeia" : "Quero narrar");
  const form = p.getByRole("dialog");
  if (i) {
    await form.getByLabel("Código da aldeia").fill(code);
    await form.getByLabel("Como te chamas?").fill(names[i]);
  } else await form.getByLabel("Nome da aldeia").fill("Pinhal das Sombras");
  await form
    .getByRole("button", { name: i ? "Entrar na aldeia" : "Criar aldeia" })
    .tap();
  await p.locator(".room-code strong").waitFor();
}

// Rebuild the private notes from this player's screen on each ballot. Reading
// the same night again during a runoff must not double its weight in memory.
async function readSeerNotes(page) {
  const notes = [];
  async function readResult(area, hide) {
    const result = area.locator(".vision-result");
    await result.waitFor();
    const note = (await result.innerText()).replace(/\s+/g, " ").trim();
    await area.getByRole("button", { name: hide, exact: true }).tap();
    await result.waitFor({ state: "hidden" });
    assert.match(note, /\bP\d+\b.* é (Lobo|Aldeão)\b/i);
    return note;
  }
  const history = page.locator(".seer-history");
  if (await history.count()) {
    const closed = (await history.getAttribute("open")) === null;
    if (closed) await history.locator("summary").tap();
    const nights = history.getByRole("button", { name: /^Noite \d+/ });
    for (const button of await nights.all()) {
      const round = Number((await button.innerText()).match(/\d+/)[0]);
      await button.tap();
      notes[round] = await readResult(
        page.getByRole("dialog"),
        "Ocultar a resposta",
      );
    }
    if (closed) await history.locator("summary").tap();
  }
  const answer = page.locator(".seer-answer");
  if (await answer.count()) {
    await answer
      .getByRole("button", { name: /^(Revelar|Rever) a visão$/ })
      .tap();
    notes.push(await readResult(answer, "Ocultar a visão"));
  }
  return notes.filter(Boolean);
}

await create(0);
const h = pages[0],
  code = await h.locator(".room-code strong").innerText();
log("sala", code);
const ids = names.slice(1, n + 1).map((_, i) => i + 1);
for (const [i] of deal.seats) await create(i);
await h.getByRole("button", { name: /Normal Segredos/ }).tap();
await h.locator(".special-picker summary").click();
await delay(150);
for (const label of await h.locator(".special-picker label").all()) {
  const el = label.locator("input"),
    x = (await label.innerText()).trim();
  if (
    (await el.isChecked()) !==
    ["Vidente", "Caçador", "Cupido", "Bruxa"].includes(x)
  ) {
    await el.tap();
    await label
      .locator(
        ["Vidente", "Caçador", "Cupido", "Bruxa"].includes(x)
          ? "input:checked"
          : "input:not(:checked)",
      )
      .waitFor();
  }
  log(x, await el.isChecked());
}
await shot(0, "setup");
await click(0, "Adormecer a aldeia");
for (let j = 0; j < n; j += 4)
  await Promise.all(
    ids.slice(j, j + 4).map((i) => click(i, "Revelar a minha carta")),
  );
await delay(900);
for (const i of [0, 2]) await shot(i, "card" + i);
const roles = await Promise.all(
  pages.map(async (p, i) =>
    i ? await p.locator(".card-tools h2").innerText() : "",
  ),
);
assert(
  roles.includes("Bruxa") &&
    roles.includes("Cupido") &&
    roles.includes("Vidente") &&
    roles.includes("Caçador"),
);

const symbols = {
  lobeco: "Lobeco",
  bruxa: "Bruxa",
  vidente: "Vidente",
  cacador: "Caçador",
  aldeao: "Aldeão",
  cupido: "Cupido",
};
for (const [id, card] of deal.seats) assert.equal(roles[id], symbols[card]);
log("ready");
const s = {};
try {
  await run();
  assert(fs.existsSync(out + "history.json"));
  assert.deepEqual(errors, []);
  log("PASS", n, trial, code);
} catch (e) {
  log("FAIL", e);
  await shot(0, "failure");
  fs.writeFileSync(out + "fail.txt", await h.locator("body").innerText());
  process.exitCode = 1;
} finally {
  await browser.close();
}
async function run() {
  const active = async (sel) =>
    (
      await Promise.all(
        ids.map(async (i) =>
          (await pages[i].locator(sel).first().isVisible()) ? i : null,
        ),
      )
    ).filter(Boolean);
  const options = async (i, sel = ".pack-targets button") =>
    (await pages[i].locator(sel).allInnerTexts())
      .map((v) => names.indexOf(v.trim()))
      .filter((v) => v > 0);
  const tap = async (i, j, sel = ".pack-targets") => {
    const el = pages[i]
      .locator(sel)
      .getByRole("button", { name: names[j], exact: true });
    await el.evaluate((e) =>
      e.scrollIntoView({ block: "center", behavior: "instant" }),
    );
    await el.tap();
    log("target", i, j);
  };
  const see = async (i, sel, key) => {
    if (trial > 1) return;
    await pages[i]
      .locator(sel)
      .first()
      .evaluate((e) =>
        e.scrollIntoView({ block: "center", behavior: "instant" }),
      );
    await delay(120);
    await shot(i, key);
  };
  const save = (i, t) => fs.appendFileSync(dir + "live" + i + ".txt", t + "\n");
  const journal = (file, d) =>
    fs.appendFileSync(
      out + file + ".jsonl",
      JSON.stringify({ time: new Date().toISOString(), ...d }) + "\n",
    );
  s.memory ??= pages.map((_, me) => ({
    me,
    profile: 1 + ((me - 1 + 5 * (trial - 1)) % 25),
    past: [],
    revealed: {},
    history: [],
    team: [],
    mate: 0,
    news: "",
    notes: "",
  }));
  const role = (i) => roles[i];
  const decide = async (me, kind, arr, extra = {}) => {
    const opts = arr.filter((x) => x !== me),
      options = opts.length ? opts : arr;
    const input = structuredClone({
      me,
      round: s.round,
      kind,
      options,
      ...s.memory[me],
      pack: [],
      debate: [],
      ...extra,
    });
    const seed = decisionSeed(trial, s.round, extra.stage ?? kind, me, kind);
    let { target, reason, claim } = seededDecision(seed, () =>
      choose(input, agents[me - 1], (assessment, candidate) =>
        journal("bluff", { round: s.round, me, candidate, ...assessment }),
      ),
    );
    assert(
      options.includes(target),
      JSON.stringify({ me, kind, arr, target, reason }),
    );
    journal("choices", {
      seed,
      me,
      round: s.round,
      kind,
      target,
      reason,
      options: input.options,
      pack: input.pack,
    });
    s.memory[me].history.push({ round: s.round, kind, target, reason });
    return { by: me, target, reason, ...(claim ? { claim: true } : {}) };
  };
  const report = async (i, tag, sel) => {
    const a = await pages[i].evaluate((sel) => {
      const b = (e) => {
        const t = e?.getBoundingClientRect();
        return t ? [t.y, t.bottom, t.height, t.width].map(Math.round) : null;
      };
      return {
        w: innerWidth,
        h: innerHeight,
        nav: b(document.querySelector(".room-tabs")),
        content: b(document.querySelector(".room-content")),
        element: b(document.querySelector(sel)),
        extra: document.querySelector(".room-content").scrollHeight,
        overflow: document.documentElement.scrollWidth - innerWidth,
      };
    }, sel);
    journal("geometry", { i, tag, ...a });
  };
  if (!s.start) {
    for (let j = 0; j < n; j += 4)
      await Promise.all(
        ids.slice(j, j + 4).map((i) => click(i, "Ocultar a minha carta")),
      );
    await see(0, ".narrator-script", "script");
    await click(0, "A mesa");
    await delay(200);
    await shot(0, "table");
    await click(0, "A partida");
    s.start = true;
  }
  for (let k = 0; k < 155; k++) {
    await delay(250);
    if (await h.locator(".ending").count()) {
      await delay(1150);
      await shot(0, "end");
      await shot(1, "end-player");
      fs.writeFileSync(
        out + "motion.json",
        JSON.stringify(
          await Promise.all(pages.map((p) => p.evaluate(() => window.motion))),
        ),
      );
      const dl = h.waitForEvent("download");
      await click(0, "Descarregar histórico completo (JSON)");
      await (await dl).saveAs(out + "history.json");
      return true;
    }
    const title = await h.locator(".phase-moment").innerText();
    s.round = Number(title.match(/\d+/)?.[0] || s.round || 1);
    s.round = Number(title.match(/(?:Dia|Noite) (\d+)/)?.[1] || s.round || 1);
    const r = s.round;
    log("stage", title.slice(0, 115));
    await report(0, title.slice(0, 40), ".narrator-script");
    for (const i of await active(".power-action:not(:has(.power-receipt))")) {
      const p = pages[i],
        area = p.locator(".power-action");
      const needsReveal = await area
        .getByRole("button", {
          name: "Revelar o meu par",
          exact: true,
        })
        .isVisible();
      // Older builds show the partner immediately on this same call.
      const partner = area.locator(".lover-reveal strong");
      if (needsReveal || (await partner.isVisible())) {
        if (needsReveal) await click(i, "Revelar o meu par");
        await partner.waitFor();
        const mate = names.indexOf((await partner.innerText()).trim());
        assert(mate > 0 && mate !== i, "Par inválido no ecrã dos Apaixonados");
        s.memory[i].mate = mate;
        await shot(i, "lover" + i);
        await click(i, "Compreendi");
        continue;
      }
      const says = await area.innerText();
      const kind = {
        Cupido: "cupid",
        Vidente: "seer",
        Caçador: "hunter",
        Bruxa: /poção venenosa|envenena/i.test(says) ? "poison" : "heal",
      }[role(i)];
      const arr = await options(i);
      if (kind === "seer") {
        await p.locator(".seer-action .seer-eye.closed").waitFor();
        assert.equal(await area.locator(".vision-result").count(), 0);
      }
      save(
        i,
        JSON.stringify({
          kind,
          round: r,
          screen: says,
          options: arr,
          ...s.memory[i],
        }),
      );
      let targets, potion;
      if (kind === "heal" || kind === "poison") {
        if (kind === "poison" && s.cured?.r === r) {
          assert(!arr.includes(s.cured.id));
          assert(
            (await area.locator(".cure-note").innerText()).includes(
              names[s.cured.id],
            ),
          );
          await shot(i, "cure-excluded");
        }
        if (kind === "heal") {
          s.memory[i].attacked = arr;
          s.memory[i].healRound = r;
        } else if (s.memory[i].healRound !== r) s.memory[i].attacked = [];
        potion = potionDecision(s.memory[i], arr, kind, s.debate || []);
        if (potion.type === "use")
          s.memory[i].history.push({ round: r, kind, target: potion.target });
        targets = potion.type === "save" ? [] : [potion.target];
        if (kind === "heal" && potion.target)
          s.cured = { r, id: potion.target };
        journal("potions", {
          style: traits(s.memory[i]).witch,
          round: r,
          i,
          kind,
          action: potion,
          options: arr,
        });
      } else {
        if (kind === "cupid") targets = [...deal.pair];
        else
          targets = [
            (await decide(i, kind, arr, { debate: s.debate || [] })).target,
          ];
      }
      if (!targets.length) await click(i, "Guardar a poção");
      else for (const j of targets) await tap(i, j);
      if (
        !(await btn(i, "Confirmar escolha definitiva").count()) &&
        !(await area.locator(".power-review").count())
      )
        await click(i, "Rever a minha escolha");
      const confirmation = area.locator(".confirm-target");
      const label = await confirmation.innerText();
      if (potion) checkPotion(potion, names, arr, label);
      for (const j of targets) assert(label.includes(names[j]));
      if (r === 1 || kind === "hunter")
        await see(i, ".power-review", kind + "-review" + r);
      await area
        .getByRole("button", { name: /^Confirmar escolha definitiva/ })
        .tap();
      await area.locator(".power-receipt").waitFor();
      if (potion?.type === "use") await delay(1150);
      const isPotionSaved =
        potion?.type === "save" &&
        (await area.locator(".elixir.sealed").count());
      assert.equal(
        await area.locator(".confirmed-choice").innerText(),
        isPotionSaved ? "Poção guardada" : label,
      );
      assert(!(await area.innerText()).includes("É a tua vez"));
      assert((await area.innerText()).includes("A aguardar o narrador"));
      if (r === 1 || kind === "hunter")
        await see(i, ".power-receipt", kind + "-receipt" + r);
    }
    if (
      (await h.locator(".pack-panel").count()) &&
      !(await h.locator(".consensus-status.locked").count())
    ) {
      const wolves = await active(".pack-panel");
      for (const i of wolves) {
        s.memory[i].team = wolves;
        save(
          i,
          JSON.stringify({
            round: r,
            screen: await pages[i].locator(".pack-panel").innerText(),
            options: await options(i),
            ...s.memory[i],
          }),
        );
      }
      // Each wolf can object to a target without announcing the reason.
      const veto = wolves.map((i) => s.memory[i].mate).filter(Boolean);
      const packOptions = async (i) => {
        const all = await options(i),
          allowed = all.filter((n) => !veto.includes(n));
        return allowed.length ? allowed : all;
      };
      const pack = [];
      for (const i of wolves) {
        const d = await decide(i, "wolf", await packOptions(i), {
          pack,
          debate: s.debate || [],
        });
        pack.push(d);
        await tap(i, d.target);
      }
      await delay(160);
      if (new Set(pack.map((d) => d.target)).size > 1) {
        await h.locator(".consensus-status:not(.unanimous)").waitFor();
        assert(await pages[wolves[0]].locator(".pack-confirm").isDisabled());
        await see(0, ".pack-votes", "pack-host" + r);
        await see(wolves[0], ".pack-votes", "pack-player" + r);
        for (const i of wolves)
          save(
            i,
            JSON.stringify({
              round: r,
              pack,
              screen: await pages[i].locator(".pack-panel").innerText(),
              mate: s.memory[i].mate,
            }),
          );
        for (const i of wolves) {
          const old = pack.find((x) => x.by === i);
          const d = await decide(i, "agree", await packOptions(i), {
            pack,
            debate: s.debate || [],
          });
          if (d.target !== old.target) {
            await tap(i, d.target);
            old.target = d.target;
          }
        }
        if (new Set(pack.map((d) => d.target)).size > 1) {
          const compromise = pack
            .map((d) => d.target)
            .sort(
              (a, b) =>
                pack.filter((d) => d.target === b).length -
                pack.filter((d) => d.target === a).length,
            )[0];
          for (const d of pack)
            if (d.target !== compromise) {
              journal("choices", {
                me: d.by,
                round: r,
                kind: "compromise",
                target: compromise,
              });
              await tap(d.by, compromise);
            }
        }
      }
      await h.locator(".unanimous").waitFor();
      for (const i of wolves) {
        await click(i, "Confirmar o alvo da alcateia");
        if (r === 1 && i === wolves[0] && wolves.length > 1) {
          await h.getByText(/Falta/).first().waitFor();
          await see(0, ".consensus-status", "partial-host" + r);
          await see(i, ".consensus-status", "partial-player" + r);
        }
      }
      await h.locator(".consensus-status.locked").waitFor();
      await see(0, ".consensus-status", "locked" + r);
    }

    if (await btn(0, "Encerrar votação").count()) {
      await h.locator(".vote-wait").waitFor({ timeout: 4000 });
      const voters = await active(".day-candidates");
      assert.equal(await h.locator(".compact-table").isVisible(), false);
      assert.equal(
        Number(await h.locator(".vote-meter").getAttribute("max")),
        voters.length,
      );
      const runoff = !!(await h.getByText("Vamos desempatar.").count());
      const kind = runoff ? "runoff" : "vote",
        key = kind + r;
      if (runoff) {
        await h.locator(".runoff-call").waitFor();
        await Promise.all(
          voters.map((i) => pages[i].locator(".runoff-call").waitFor()),
        );
        await delay(720);
        await shot(voters[0], "runoff");
      }
      const choices = {};
      await Promise.all(
        voters.map(async (i) => {
          const p = pages[i],
            mem = s.memory[i];
          const news = p.locator(".player-news");
          if (await news.count()) {
            const toggle = news.locator("summary");
            const closed = (await toggle.count()) && (await news.getAttribute("open")) === null;
            if (closed) await toggle.tap();
            mem.news = (await news.locator("p").allInnerTexts()).join("\n");
            if (closed) await toggle.tap();
          }
          const notes = [];
          const box = p.locator(".private-inbox");
          if (await box.count()) {
            if ((await box.getAttribute("open")) === null)
              await box.locator("summary").tap();
            notes.push(await box.innerText());
            if (r === 1) {
              await shot(i, "inbox" + r);
            }
            await box.locator("summary").tap();
          }
          if (role(i) === "Vidente") notes.push(...(await readSeerNotes(p)));
          if (notes.length) mem.notes = notes.join("\n");
          choices[i] = await options(i, ".day-candidates button");
        }),
      );
      assert(!s[key]);
      // Eliminated roles are public. Read them from one living player's village tab.
      const observer = voters[0];
      await click(observer, "A aldeia");
      const grid = pages[observer].locator(".village-person");
      await grid.last().waitFor();
      const revealed = await grid.evaluateAll((list) =>
        Object.fromEntries(
          list
            .filter((e) => e.classList.contains("eliminated"))
            .map((e) => [
              Number(e.querySelector("strong").innerText.slice(1, 3)),
              e.querySelector("small").innerText.split(" · ")[0],
            ]),
        ),
      );
      await click(observer, "A minha carta");
      await pages[observer].locator(".day-candidates").waitFor();
      for (const i of voters) s.memory[i].revealed = revealed;
      const proposals = [];
      orderVoters(voters, key);
      for (const i of voters)
        proposals.push(
          await decide(i, "propose", choices[i], {
            debate: proposals,
            stage: key,
          }),
        );
      const defences = voters
        .filter((i) => proposals.some((d) => d.target === i))
        .map((i) => defend(s.memory[i], proposals));
      const replies = voters
        .map((i) => rebut(s.memory[i], proposals, defences))
        .filter(Boolean);
      for (const i of voters) s.memory[i].replies = replies;
      const revised = [];
      for (const i of voters) {
        const next = await decide(i, "reconsider", choices[i], {
          debate: proposals,
          stage: key,
          defences,
        });
        const original = proposals.find((d) => d.by === i);
        revised.push({
          ...next,
          reason:
            next.target === original.target
              ? "Mantenho a suspeita."
              : "Mudei de opinião depois da defesa.",
        });
      }
      // A revision replaces the speaker's previous position. Preserve original claims in memory.
      const debate = revised.map(
        (d) =>
          proposals.find(
            (a) => a.by === d.by && a.target === d.target && a.claim,
          ) || d,
      );
      s[key] = true;
      s.debate = debate;
      journal("debate", {
        key,
        proposals,
        defences,
        replies,
        revised,
        revealed,
      });
      for (const i of voters)
        save(
          i,
          JSON.stringify({
            me: i,
            round: r,
            kind,
            options: choices[i].filter((j) => j !== i),
            ...s.memory[i],
            debate,
          }),
        );
      log(
        "debate",
        key,
        voters.join(","),
        debate.map((d) => d.target),
      );
      const order = voters
        .filter((i) => i % 2)
        .concat(voters.filter((i) => !(i % 2)));
      for (let j0 = 0; j0 < order.length; j0 += 5)
        await Promise.all(
          order.slice(j0, j0 + 5).map(async (i) => {
            const p = pages[i];

            const j = (await decide(i, kind, choices[i], { debate, defences }))
              .target;
            await tap(i, j, ".day-candidates");
            assert(
              (await p.locator(".vote-feedback").innerText()).includes(
                names[j],
              ),
            );
            await report(i, key, ".ballot-confirmation");
            if (i === 2 && r === 1) await shot(i, key + "-" + i);
            await click(i, "Confirmar voto");
            await p.locator(".success-message").first().waitFor();
            if (
              i === order[0] &&
              !s.demo &&
              choices[i].length > 2 &&
              trial === 1
            ) {
              await shot(i, "confirmed");
              const alt = choices[i].find((x) => x !== j && x !== i);
              await tap(i, alt, ".day-candidates");
              await see(i, ".vote-feedback", "pending");
              await tap(i, j, ".day-candidates");
              s.demo = true;
            }
          }),
        );
      const remembered = control ? proposals : publicMemory(proposals, revised);
      journal("memory", { key, series, remembered });
      for (const i of voters) s.memory[i].past.push(remembered);
      await h
        .getByText(
          new RegExp(
            voters.length + " de " + voters.length + " jogadores votaram",
          ),
        )
        .waitFor();
      await h.locator(".vote-wait").waitFor({ state: "detached" });
      const votes = await h.locator(".vote-results strong").allTextContents();
      const ranking = votes
        .map(Number)
        .sort((a, b) => b - a)
        .filter(Boolean);
      assert.deepEqual(
        (await h.locator(".vote-leaders b").allTextContents()).map(Number),
        ranking.slice(0, 2),
      );
      assert.equal(
        (await h.locator(".vote-leaders").innerText()).includes("Empate"),
        ranking.length > 1 && ranking[0] === ranking[1],
      );
      if (r === 1 || runoff) await see(0, ".vote-progress", "total-" + key);
      await report(0, key, ".vote-results");
      if (r === 1 || runoff) {
        await h.locator(".vote-breakdown summary").tap();
        await see(0, ".vote-results", "result-" + key);
        await h.getByRole("button", { name: "Ir para o fecho" }).tap();
      }
      const was = await h.locator(".vote-title").innerText();
      await click(0, "Encerrar votação");
      await h.waitForFunction(
        (t) => document.querySelector(".vote-title")?.innerText !== t,
        was,
      );
      if (await h.locator(".vote-title").count())
        await Promise.all(
          voters.map((i) =>
            pages[i]
              .getByText("Há um empate. Vota novamente entre os suspeitos.")
              .waitFor(),
          ),
        );
      continue;
    }

    await delay(80);
    let found = false;
    for (const x of [
      "Já li · continuar",
      "Concluir e continuar",
      "Abrir votação",
      "Adormecer a aldeia",
    ])
      if (await btn(0, x).count()) {
        await click(0, x);
        if (x === "Adormecer a aldeia") {
          await h
            .locator(".phase-moment")
            .filter({ hasText: "Noite" })
            .waitFor();
        }
        if (x === "Abrir votação") {
          await h.locator(".vote-title").waitFor({ state: "attached" });
          await Promise.all(
            ids.map((i) =>
              pages[i]
                .locator(".phase-moment")
                .filter({ hasText: "Votação" })
                .waitFor({ timeout: 4000 })
                .catch(() => {}),
            ),
          );
        }
        found = true;
        break;
      }
    if (!found) {
      await delay(500);
      if (await h.locator(".ending,.vote-title,.pack-panel").count()) continue;
      const next = (await btn(0, "Já li · continuar").count())
        ? "Já li · continuar"
        : "Concluir e continuar";
      if (!(await btn(0, next).count()))
        throw Error(
          (await h.locator(".narrative-panel").innerText()).slice(-450),
        );
      await click(0, next);
    }
  }
}
