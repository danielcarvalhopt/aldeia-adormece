// Run after npm run build. Only the local, disposable test room is interrupted.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, expect, webkit } from "@playwright/test";

const probe = createServer().listen(0, "0.0.0.0");
await once(probe, "listening");
const port = probe.address().port;
await new Promise((resolve) => probe.close(resolve));
const base = `http://127.0.0.1:${port}`;
const dir = await mkdtemp(join(tmpdir(), "aldeia-reconnect-"));
const app = spawn(process.execPath, ["server/index.js"], {
  env: {
    ...process.env,
    PORT: String(port),
    PUBLIC_URL: base,
    DATA_DIR: dir,
    NODE_ENV: "production",
  },
});
const exited = once(app, "exit");
const errors = [];
let browser;
const button = (root, name) => root.getByRole("button", { name, exact: true });
async function tap(node) {
  await node.evaluate((el) =>
    el.scrollIntoView({ block: "center", behavior: "instant" }),
  );
  await node.tap();
}

async function enter(name, code) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(15000);
  page.on("pageerror", (e) => errors.push(e.message));
  const peer = { name, page, epoch: 0 };
  let serial = 0;
  await page.routeWebSocket(/\/ws$/, (socket) => {
    const server = socket.connectToServer();
    const epoch = ++serial;
    let muted = false;
    peer.silence = () => {
      muted = true;
    };
    socket.onMessage((raw) => {
      if (muted) return;
      const fault = peer.fault;
      if (!fault || JSON.parse(raw).type !== fault.kind)
        return server.send(raw);
      peer.fault = null;
      // Do not deliver a reply, even if a state was queued before the close.
      muted = true;
      fault.close = () => {
        void socket.close({ code: 1011, reason: "Test interruption" });
        void server.close();
      };
      if (fault.point === "before") fault.close();
      else if (fault.point === "after") server.send(raw);
      // For the runoff test keep the link silent until the narrator closes voting.
    });
    server.onMessage((raw) => {
      if (muted) return;
      const m = JSON.parse(raw);
      if (m.type === "state") {
        peer.state = m.state;
        peer.epoch = epoch;
      }
      if (m.type === "error") errors.push([name, m.message]);
      socket.send(raw);
    });
  });
  await page.goto(base);
  await tap(button(page, code ? "Entrar na aldeia" : "Quero narrar"));
  const form = page.getByRole("dialog");
  if (code) {
    await form.getByLabel("Código da aldeia").fill(code);
    await form.getByLabel("Como te chamas?").fill(name);
  }
  await tap(button(form, code ? "Entrar na aldeia" : "Criar aldeia"));
  await page.locator(".room-code strong").waitFor();
  return peer;
}

try {
  await Promise.race([
    once(app.stdout, "data"),
    exited.then(() => {
      throw Error("Local server failed to start");
    }),
  ]);
  browser =
    process.env.QA_BROWSER === "webkit"
      ? await webkit.launch({ executablePath: process.env.QA_WEBKIT })
      : await chromium.launch({ executablePath: process.env.CHROME_PATH });
  const host = await enter("Narrador");
  const hp = host.page;
  const code = await hp.locator(".room-code strong").innerText();
  const players = await Promise.all(
    ["Ana", "Bruno", "Carla", "Duarte", "Eva", "Filipe", "Lara", "Rita"].map(
      (name) => enter(name, code),
    ),
  );
  await expect(hp.locator(".lobby-person")).toHaveCount(8);
  await tap(button(hp, "Adormecer a aldeia"));
  await expect(hp.locator(".pack-panel")).toBeVisible();
  const byRole = (role) =>
    players.filter((p) =>
      host.state.players.some((a) => a.name === p.name && a.role === role),
    );
  const wolves = byRole("lobeco");
  const [seer] = byRole("vidente");
  const candidates = byRole("aldeao").slice(0, 2);
  assert.equal(wolves.length, 2);
  assert.ok(seer);
  assert.equal(candidates.length, 2);
  const cuts = ["before", "after"];
  const decisions = () => host.state.decisionHistory;
  async function submit(peer, kind, point, node) {
    const entries = () =>
      decisions().filter((d) => d.kind === kind && d.actor.name === peer.name);
    const n = entries().length;
    const epoch = peer.epoch;
    const fault = { kind, point };
    if (point) peer.fault = fault;
    await tap(node);
    const effect = () =>
      expect
        .poll(() => entries().length, {
          message: `${kind} · ${peer.name} · ${point || "uninterrupted"} on narrator`,
          timeout: 6000,
        })
        .toBe(n + 1);
    if (point) {
      await expect.poll(() => !!fault.close).toBe(true);
      // The narrator's independent connection proves persistence before we
      // disconnect the sender, who never received the acknowledgement.
      if (point === "after") {
        await effect();
        fault.close();
      }
      await expect
        .poll(() => peer.epoch, { timeout: 10000 })
        .toBeGreaterThan(epoch);
    }
    await effect();
    assert.equal(entries()[n].actor.id, peer.state.me.id);
    assert.deepEqual(errors, []);
    if (point) console.log(kind, point, "OK");
  }
  async function night(index) {
    // Leave everyone alive for a full election and a second Seer turn.
    for (const [i, w] of wolves.entries()) {
      const choice = button(
        w.page.locator(".pack-targets"),
        "Não atacar nesta noite",
      );
      if (index === 1 && i === 0) {
        // Both observers miss a vote. Neither socket gets a close event.
        // Only the narrator gets a network-change notification.
        const other = wolves[1];
        const hostEpoch = host.epoch;
        const wolfEpoch = other.epoch;
        host.silence();
        other.silence();
        await tap(choice);
        await expect(choice).toHaveAttribute("aria-pressed", "true");
        await hp.evaluate(() => {
          window.dispatchEvent(new Event("offline"));
          window.dispatchEvent(new Event("online"));
        });
        await expect.poll(() => host.epoch).toBeGreaterThan(hostEpoch);
        await expect(
          hp
            .locator(".pack-votes .vote-arrival")
            .filter({ hasText: "Não atacar" }),
        ).toHaveCount(1);
        await expect
          .poll(() => other.epoch, { timeout: 17000 })
          .toBeGreaterThan(wolfEpoch);
        await expect(
          other.page
            .locator(".pack-votes .vote-arrival")
            .filter({ hasText: "Não atacar" }),
        ).toHaveCount(1);
        assert.equal(other.state.pack.votes[w.state.me.id], "none");
        console.log("Silent sockets · narrator and wolf resumed OK");
      } else {
        await submit(w, "packVote", index === 0 && cuts[i], choice);
      }
      await expect(choice).toHaveAttribute("aria-pressed", "true");
      await expect(
        hp
          .locator(".pack-votes .vote-arrival")
          .filter({ hasText: "Não atacar" }),
      ).toHaveCount(i + 1);
    }
    await expect(hp.locator(".consensus-status.unanimous")).toContainText(
      "Não atacar",
    );
    for (const [i, w] of wolves.entries()) {
      await submit(
        w,
        "packConfirm",
        index === 0 && cuts[i],
        button(w.page, "Confirmar o alvo da alcateia"),
      );
      await expect(w.page.locator(".pack-confirm")).toHaveText(
        i === 0 ? "Confirmado · à espera dos outros" : "Voto bloqueado",
      );
      await expect(
        hp.locator(".pack-votes [aria-label='Confirmado']"),
      ).toHaveCount(i + 1);
    }
    await expect(hp.locator(".consensus-status.locked")).toContainText(
      "Não atacar",
    );
    await tap(button(hp, "Concluir e continuar"));
    const action = seer.page.locator(".seer-action");
    const target = wolves[index];
    await tap(button(action.locator(".pack-targets"), target.name));
    await tap(button(action, "Rever a minha escolha"));
    await submit(
      seer,
      "powerChoice",
      cuts[index],
      action.getByRole("button", { name: /^Confirmar escolha definitiva/ }),
    );
    await expect(action.locator(".confirmed-choice")).toHaveText(target.name);
    await expect(hp.locator(".seer-monitor.ready")).toContainText(
      "Escolheu " + target.name,
    );
    await tap(button(hp, "Já li · continuar"));
    await tap(button(seer.page, "Revelar a visão"));
    await expect(seer.page.locator(".vision-result")).toHaveText(
      target.name + " é Lobo.",
    );
    await expect(target.page.locator(".vision-result")).toHaveCount(0);
    await tap(button(seer.page, "Ocultar a visão"));
  }
  async function ballot(runoff) {
    for (const [i, p] of players.entries()) {
      const victim = candidates[i % 2];
      await tap(button(p.page.locator(".day-candidates"), victim.name));
      await submit(
        p,
        "vote",
        !runoff && cuts[i],
        button(p.page, "Confirmar voto"),
      );
      await expect(p.page.locator(".vote-feedback")).toContainText(
        "Voto registado em " + victim.name + ".",
      );
      await expect(hp.locator(".vote-progress")).toContainText(i + 1 + " de 8");
    }
    await expect(hp.locator(".all-voted")).toBeVisible();
  }
  await night(0);
  await tap(button(hp, "Abrir votação"));
  await ballot(false);
  // Both suspects are still eligible after a 4–4 tie. A stale change would
  // therefore be accepted silently if the two ballots shared the same scope.
  const [voter] = players;
  const epoch = voter.epoch;
  await tap(button(voter.page.locator(".day-candidates"), candidates[1].name));
  const pending = { kind: "vote", point: "runoff" };
  voter.fault = pending;
  await tap(button(voter.page, "Atualizar voto"));
  await expect.poll(() => !!pending.close).toBe(true);
  await expect(voter.page.locator(".vote-feedback")).toHaveText(
    "A confirmar o voto em " + candidates[1].name + "…",
  );
  await tap(button(hp, "Encerrar votação"));
  await expect(hp.locator(".runoff-call")).toContainText("Desempate");
  pending.close();
  await expect
    .poll(() => voter.epoch, { timeout: 10000 })
    .toBeGreaterThan(epoch);
  await expect(voter.page.getByRole("alert")).toContainText(
    "A mesa mudou durante a interrupção. Revê a tua escolha.",
  );
  await tap(button(voter.page, "Fechar aviso"));
  await expect(voter.page.locator(".vote-feedback")).toContainText(
    "Seleciona uma pessoa.",
  );
  await expect(hp.locator(".vote-progress")).toContainText("0 de 8");
  assert.equal(decisions().filter((d) => d.kind === "vote").length, 8);
  console.log("vote runoff · stale choice discarded");
  await ballot(true);
  await tap(button(hp, "Encerrar votação"));
  await tap(button(hp, "Eleger a Insígnia"));
  for (const [i, p] of players.entries()) {
    const panel = p.page.locator(".badge-election");
    await tap(
      panel.locator(".vote-options button").filter({ hasText: seer.name }),
    );
    await submit(
      p,
      "badgeVote",
      cuts[i],
      button(panel, "Votar para a Insígnia"),
    );
    await expect(button(panel, "Atualizar escolha")).toBeVisible();
    await expect(
      hp
        .locator(".election-result")
        .filter({ hasText: seer.name })
        .locator("strong"),
    ).toHaveText(String(i + 1));
  }
  await tap(button(hp, "Concluir eleição"));
  await tap(button(hp, "Adormecer a aldeia"));
  await night(1);
  for (const [kind, count] of Object.entries({
    packVote: 4,
    packConfirm: 4,
    powerChoice: 2,
    badgeVote: 8,
    vote: 16,
  })) {
    assert.equal(
      decisions().filter((d) => d.kind === kind).length,
      count,
      kind,
    );
  }
  assert.deepEqual(errors, []);
  console.log(
    "OK · 11 interrupted commands, 2 silent observers, 34 player decisions, 2 nights",
  );
} finally {
  await browser?.close();
  app.kill();
  await exited;
  await rm(dir, { recursive: true, force: true });
}
