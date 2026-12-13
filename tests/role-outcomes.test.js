import { test } from "node:test";
import assert from "node:assert/strict";
import {
  action,
  addPlayer,
  createGame,
  packAction,
  start,
  submitPower,
  view,
  vote,
} from "../server/game.js";
import { role } from "../src/game-data.js";

// Fix the seats only. Selections, confirmations, public reveals and end-of-day
// transitions still go through the engine.
function room(cards, queue = ["alcateia"]) {
  const g = createGame("121212", "Os sinais da noite");
  for (let i = 0; i < 8; i++) addPlayer(g, "P" + i);
  start(g);
  g.specials = cards.filter((id) => !["lobeco", "aldeao"].includes(id));
  g.players.forEach((p, i) => {
    p.role = cards[i] || "aldeao";
    p.team = role(p.role).team;
  });
  g.queue = queue;
  return g;
}
const player = (g, n) => view(g, g.players[n].token);
const host = (g) => view(g, g.host);
const next = (g) => action(g, "advance");
function choose(g, seat, data = {}) {
  const { key } = player(g, seat).myAction;
  submitPower(g, g.players[seat].id, { key, ...data });
}
function target(g, seat, ...ids) {
  choose(g, seat, { targets: ids.map((i) => g.players[i].id) });
}
function hunt(g, seat) {
  const { voters } = host(g).pack;
  for (const { id } of voters)
    packAction(g, id, "vote", {
      round: g.round,
      target: g.players[seat]?.id || "none",
    });
  for (const { id } of voters)
    packAction(g, id, "confirm", { round: g.round, version: g.pack.version });
  next(g);
}
function verdict(g, seat) {
  action(g, "openVote");
  if (seat != null) vote(g, g.players[7].id, g.players[seat].id);
  action(g, "closeVote");
}
function onlyRecipients(g, ...seats) {
  for (let i = 0; i < g.players.length; i++) {
    const state = player(g, i);
    assert.equal("notices" in state.me, seats.includes(i));
    assert(
      !state.players.some(
        (p) => "notices" in p || "notes" in p || "visions" in p,
      ),
    );
    for (const key of [
      "feedback",
      "feedbackFor",
      "feedbackOffline",
      "step",
      "powerTurn",
    ])
      assert(!(key in state));
  }
}

test("a Raposa pode centrar o trio em si própria e recebe os nomes dos vizinhos vivos, sem a posição do Lobo", () => {
  const g = room(["raposa", "aldeao", "lobeco", "lobeco"], ["raposa"]);
  g.players[1].alive = false;
  g.players[1].revealed = true;
  g.players[0].offline = true;
  target(g, 0, 0);
  onlyRecipients(g);
  next(g);
  const loaded = JSON.parse(JSON.stringify(g));
  assert.deepEqual(player(loaded, 0).me.notices, [
    {
      round: 1,
      kind: "raposa",
      trio: ["P7", "P0", "P2"],
      danger: true,
      noteIndex: 0,
    },
  ]);
  assert.equal(host(loaded).feedbackOffline, true);
  assert.equal(host(loaded).feedback, player(loaded, 0).me.notes[0]);
  assert.equal(host(loaded).feedbackFor, "P0");
  assert(!loaded.players[0].used.raposa);
  onlyRecipients(loaded, 0);
});

test("sem Lobos, a Raposa perde o poder e a Herdeira recebe a informação só ao concluir a troca", () => {
  const g = room(["lobeco", "lobeco", "raposa", "herdeira"], ["raposa"]);
  target(g, 2, 5);
  next(g);
  assert.equal(player(g, 2).me.notices[0].danger, false);
  assert(g.players[2].used.raposa);
  verdict(g, 2);
  assert.equal(host(g).step.nextTitle, "Resolver a eliminação.");
  assert.equal(host(g).step.victimName, "P2");
  assert.equal(player(g, 3).myAction.victimName, "P2");
  assert(!("role" in player(g, 3).players[2]));
  choose(g, 3, { use: true });
  assert.equal(player(g, 5).morning.verdict, null);
  onlyRecipients(g, 2);
  next(g);
  assert.deepEqual(player(g, 3).me.notices, [
    {
      kind: "raposa",
      round: 1,
      trio: ["P4", "P5", "P6"],
      danger: false,
      noteIndex: 0,
    },
    { kind: "herdeira", round: 1, role: "raposa", team: "aldeia" },
  ]);
  assert.equal(player(g, 5).morning.verdict, "P2");
  assert.equal(player(g, 2).me.notices.length, 1);
  onlyRecipients(g, 2, 3);
  action(g, "reset");
  onlyRecipients(g);
  assert.equal(host(g).morning, undefined);
});

test("só o Médium aguarda e recebe a letra. A mensagem não volta na noite sem remetente", () => {
  const g = room(["lobeco", "lobeco", "medium"]);
  hunt(g);
  verdict(g, 3);
  action(g, "nextNight");
  hunt(g);
  assert.equal(player(g, 2).me.awaitingLetter, true);
  assert.equal(player(g, 3).me.awaitingLetter, undefined);
  assert.equal(player(g, 4).me.awaitingLetter, undefined);
  choose(g, 3, { letter: "á" });
  assert.equal(player(g, 2).me.awaitingLetter, true);
  assert(!JSON.stringify(player(g, 2)).includes("Á"));
  next(g);
  assert.equal(player(g, 2).me.awaitingLetter, undefined);
  assert.deepEqual(player(g, 2).me.notices, [
    { kind: "medium", round: 2, letter: "Á", noteIndex: 0 },
  ]);
  assert.equal(host(g).feedback, player(g, 2).me.notes[0]);
  assert.equal(host(g).feedbackFor, "P2");
  assert(!JSON.stringify(player(g, 4)).includes("Á"));
  onlyRecipients(g, 2);
  verdict(g);
  action(g, "nextNight");
  hunt(g);
  assert(!host(g).step.enabled);
  assert(!player(g, 2).me.awaitingLetter);
  next(g);
  assert.equal(player(g, 2).me.notices.length, 1);
  assert(!host(g).feedback);
});

test("o Ladrão e o Careto recebem a nova carta em privado sem alterar o catálogo inicial", () => {
  const g = room(
    ["lobeco", "lobeco", "ladrao", "careto", "javali"],
    ["ladrao", "careto"],
  );
  const initialCounts = structuredClone(host(g).deckCounts);
  g.reserve = ["policia", "aldeao"];
  choose(g, 2, { reserve: 0 });
  onlyRecipients(g);
  next(g);
  assert.deepEqual(player(g, 2).me.notices, [
    { kind: "ladrao", round: 1, role: "policia", team: "aldeia" },
  ]);
  target(g, 3, 3, 0);
  onlyRecipients(g, 2);
  next(g);
  assert.deepEqual(player(g, 3).me.notices, [
    { kind: "careto", round: 1, role: "lobeco", team: "lobos" },
  ]);
  assert.deepEqual(player(g, 0).me.notices, [
    { kind: "careto", round: 1, role: "careto", team: "aldeia" },
  ]);
  assert(g.players[0].used.careto);
  assert.deepEqual(player(g, 6).deckCounts, initialCounts);
  onlyRecipients(g, 0, 2, 3);
});

test("o Modelo é privado. A morte muda a equipa e o Alfa não pode amaldiçoar sem uma vítima", () => {
  const g = room(
    ["lobo-alfa", "lobeco", "menino-selvagem"],
    ["menino-selvagem", "alcateia", "alfa"],
  );
  target(g, 2, 3);
  next(g);
  hunt(g, 3);
  assert.equal(player(g, 0).myAction.victimName, "P3");
  assert.equal(host(g).step.victimName, "P3");
  assert.equal(player(g, 1).myAction, null);
  choose(g, 0, { use: false });
  next(g);
  assert.deepEqual(player(g, 2).me.notices, [
    { round: 1, kind: "menino-selvagem", model: "P3" },
    { round: 1, kind: "conversao", noteIndex: 0 },
  ]);
  onlyRecipients(g, 2);
  verdict(g);
  action(g, "nextNight");
  hunt(g);
  assert(!host(g).step.enabled);
  assert.equal(player(g, 0).myAction, null);
  next(g);
  assert.equal(host(g).phase, "day");
});

test("a maldição do Alfa desliga o Menino do Modelo sem expor a mudança a terceiros", () => {
  const g = room(
    ["lobo-alfa", "lobeco", "menino-selvagem"],
    ["menino-selvagem", "alcateia", "alfa"],
  );
  target(g, 2, 3);
  next(g);
  hunt(g, 2);
  choose(g, 0, { use: true });
  assert.equal(player(g, 2).me.model, "P3");
  next(g);
  assert.equal(player(g, 2).me.model, null);
  assert.equal(player(g, 2).me.team, "lobos");
  assert.deepEqual(player(g, 2).me.notices.at(-1), {
    round: 1,
    kind: "alfa",
    noteIndex: 0,
  });
  assert.equal(player(g, 4).players[2].team, undefined);
  onlyRecipients(g, 2);
});

test("a Menina só sabe que foi apanhada no anúncio da morte. O faro do Javali não revela quem é o vizinho", () => {
  const g = room(
    ["lobeco", "lobeco", "menina", "javali", "policia"],
    ["alcateia", "prisao", "imunidade"],
  );
  action(g, "seen");
  hunt(g, 5);
  onlyRecipients(g);
  assert.equal(player(g, 2).morning, undefined);
  target(g, 4, 5);
  next(g);
  assert.equal(player(g, 5).me.jailed, false);
  assert.equal(host(g).players[5].jailed, true);
  target(g, 4, 6);
  next(g);
  assert.deepEqual(player(g, 2).me.notices, [{ round: 1, kind: "menina" }]);
  assert.deepEqual(player(g, 4).morning, {
    round: 1,
    deaths: [{ id: g.players[2].id, name: "P2" }],
    shots: [],
    infections: [],
    boar: true,
    verdict: null,
  });
  assert.equal(player(g, 5).me.jailed, true);
  assert.equal(player(g, 6).me.immune, true);
  onlyRecipients(g, 2);
  verdict(g);
  action(g, "nextNight");
  assert(!player(g, 5).me.jailed);
  assert(!player(g, 6).me.immune);
  assert.equal(player(g, 5).morning, undefined);
});

test("a segunda caçada do Lobo Vermelho nunca pode repetir a vítima da alcateia", () => {
  const g = room(["lobo-vermelho", "lobeco"], ["alcateia", "lobo-vermelho"]);
  hunt(g, 2);
  const victim = g.players[2].id;
  assert(!host(g).step.targets.includes(victim));
  assert(!player(g, 0).myAction.targets.some((p) => p.id === victim));
  assert.throws(() => target(g, 0, 2), /inválida/);
  assert(!host(g).powerTurn.ready);
  target(g, 0, 3);
  next(g);
  assert.deepEqual(
    player(g, 4).morning.deaths.map((p) => p.name),
    ["P2", "P3"],
  );
});

test("se a alcateia se abstém, o Lobo Vermelho ainda pode escolher qualquer não Lobo", () => {
  const g = room(["lobo-vermelho", "lobeco"], ["alcateia", "lobo-vermelho"]);
  hunt(g);
  assert.deepEqual(
    player(g, 0).myAction.targets.map((p) => p.id),
    g.players.slice(2).map((p) => p.id),
  );
});

test("a identidade do Lobo infetado só se torna pública no segundo amanhecer", () => {
  const g = room(["lobeco", "lobeco", "ratazana"]);
  hunt(g, 2);
  assert.deepEqual(player(g, 2).me.notices, [{ round: 1, kind: "ratazana" }]);
  assert.deepEqual(player(g, 4).morning.infections, []);
  onlyRecipients(g, 2);
  verdict(g);
  action(g, "nextNight");
  assert.equal(player(g, 4).morning, undefined);
  assert.equal(player(g, 4).players[0].alive, true);
  assert.equal(player(g, 0).pack, undefined);
  hunt(g);
  assert.deepEqual(player(g, 4).morning.infections, ["P0"]);
  assert.deepEqual(player(g, 4).morning.deaths, [
    { id: g.players[0].id, name: "P0" },
  ]);
});

for (const phase of ["night", "day"]) {
  test(
    "o anúncio do Caçador aguarda a decisão e preserva a sucessão da Insígnia · " +
      phase,
    () => {
      const g = room(["lobeco", "lobeco", "cacador"]);
      g.badge = g.players[2].id;
      hunt(g, phase === "night" ? 2 : undefined);
      if (phase === "day") verdict(g, 2);
      target(g, 2, 0);
      assert.deepEqual(player(g, 5).morning.shots, []);
      next(g);
      assert.deepEqual(player(g, 5).morning.shots, [
        { hunter: "P2", target: "P0", phase },
      ]);
      target(g, 2, 7);
      assert.equal(player(g, 5).badgeTransfer, undefined);
      next(g);
      assert.deepEqual(player(g, 5).badgeTransfer, {
        round: 1,
        from: "P2",
        to: "P7",
      });
      if (phase === "night") verdict(g);
      action(g, "nextNight");
      assert.equal(player(g, 5).badgeTransfer, undefined);
    },
  );
}

test("o Inquisidor só sabe o resultado após a resolução e a mesa conhece a vitória ao amanhecer", () => {
  const g = room(
    ["lobeco", "lobeco", "inquisidor", "careto"],
    ["inquisidor", "careto"],
  );
  target(g, 2, 0, 1);
  onlyRecipients(g);
  next(g);
  assert.deepEqual(player(g, 2).me.notices, [
    { round: 1, kind: "inquisidor", success: true },
  ]);
  assert.equal(player(g, 4).winner, null);
  onlyRecipients(g, 2);
  target(g, 3);
  next(g);
  assert.equal(player(g, 4).winner.team, "aldeia");
});
