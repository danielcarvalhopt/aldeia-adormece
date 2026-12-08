import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createGame,
  addPlayer,
  configure,
  start,
  action,
  advance,
  packAction,
  view,
  winner,
  stepDetails,
  score,
} from "../server/game.js";
import { role, wolfCount } from "../src/game-data.js";

function game(
  roles = [
    "lobeco",
    "lobo-judas",
    "cacador",
    "javali",
    "inquisidor",
    "aldeao",
    "aldeao",
    "aldeao",
  ],
) {
  const g = createGame("123456", "Livro");
  roles.forEach((_, i) => addPlayer(g, `Pessoa ${i}`));
  start(g);
  g.players.forEach((p, i) => {
    p.role = roles[i];
    p.team = role(roles[i]).team;
  });
  g.specials = roles.filter((r) => !["lobeco", "aldeao"].includes(r));
  g.queue = ["alcateia"];
  return g;
}
const id = (g, i) => g.players[i].id;
function attack(g, target) {
  const wolves = g.players.filter((p) => p.alive && p.team === "lobos");
  for (const p of wolves)
    packAction(g, p.id, "vote", { round: g.round, target });
  for (const p of wolves)
    packAction(g, p.id, "confirm", { round: g.round, version: g.pack.version });
  advance(g);
}

test("livro pp. 13/19: baralho N ou N+2 e total inicial de Lobos em todos os limites", () => {
  for (const n of [8, 11, 12, 16, 17, 20, 21, 25])
    for (const thief of [false, true]) {
      const g = createGame("123456", "Sorteio");
      for (let i = 0; i < n; i++) addPlayer(g, `P${i}`);
      configure(g, "normal", thief ? ["vidente", "ladrao"] : ["vidente"]);
      start(g);
      assert.equal(g.reserve.length, thief ? 2 : 0);
      assert.equal(
        Object.values(g.deckCounts).reduce((a, b) => a + b, 0),
        n + (thief ? 2 : 0),
      );
      assert.equal(g.deckCounts.lobeco, wolfCount(n));
      assert.ok(g.players.every((p) => p.role));
      assert.equal("reserve" in view(g, g.players[0].token), false);
    }
});
test("livro pp. 9/29: alcateia vence ao eliminar o último Aldeão, sem incluir Judas", () => {
  const g = game();
  g.players.forEach((p, i) => {
    p.alive = i < 2;
  });
  assert.equal(winner(g)?.team, "lobos");
  assert.ok(!winner(g).ids.includes(id(g, 1)));
  g.players[0].alive = false;
  assert.equal(winner(g).team, "judas");
});
test("livro p. 33: narrador encerra caçada indecisa sem escolher vítima", () => {
  const g = game();
  packAction(g, id(g, 0), "vote", { round: 1, target: id(g, 5) });
  packAction(g, id(g, 1), "vote", { round: 1, target: id(g, 6) });
  action(g, "closeUndecidedPack");
  assert.equal(g.pack.target, "none");
  assert.equal(g.pack.locked, true);
  assert.ok(g.players.every((p) => p.alive));
  advance(g);
  assert.equal(g.phase, "day");
  assert.ok(g.players.every((p) => p.alive));
  assert.ok(g.decisions.some((d) => d.kind === "host:closeUndecidedPack"));
  assert.throws(() => action(g, "closeUndecidedPack"));
});
test("caçada encerrada sem decisão não substitui consenso nem aceita votos atrasados", () => {
  const g = game();
  for (const i of [0, 1])
    packAction(g, id(g, i), "vote", { round: 1, target: id(g, 5) });
  assert.throws(() => action(g, "closeUndecidedPack"));
  const h = game();
  action(h, "closeUndecidedPack");
  assert.throws(() =>
    packAction(h, id(h, 0), "vote", { round: 1, target: id(h, 5) }),
  );
});
test("livro pp. 25–27: Javali fareja após o disparo e as mortes do amanhecer", () => {
  const g = game([
    "lobeco",
    "aldeao",
    "cacador",
    "javali",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
  ]);
  attack(g, id(g, 2));
  assert.equal(g.queue[0], "cacador");
  assert.ok(!g.log.some((l) => l.text.includes("Javali")));
  advance(g, { targets: [id(g, 4)] });
  assert.equal(g.log.filter((l) => l.text.includes("Javali")).length, 1);
  assert.match(g.log.find((l) => l.text.includes("Javali")).text, /não fareja/);
});
test("livro pp. 25–27: morte do vizinho pelo Caçador aproxima o Lobo do Javali", () => {
  const g = game([
    "lobeco",
    "aldeao",
    "javali",
    "aldeao",
    "cacador",
    "aldeao",
    "aldeao",
    "aldeao",
  ]);
  attack(g, id(g, 4));
  advance(g, { targets: [id(g, 1)] });
  assert.equal(g.log.filter((l) => l.text.includes("Javali")).length, 1);
  assert.equal(
    g.log.find((l) => l.text.includes("Javali")).text,
    "O Javali fareja o perigo!",
  );
});
test("livro p. 14: maldição do Menino Selvagem remove o Modelo", () => {
  const g = game([
    "lobo-alfa",
    "lobeco",
    "menino-selvagem",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
  ]);
  g.players[2].model = id(g, 3);
  g.queue = ["alcateia", "alfa"];
  attack(g, id(g, 2));
  advance(g, { use: true });
  assert.equal(g.players[2].team, "lobos");
  assert.equal(view(g, g.players[2].token).me.model, null);
});
test("livro p. 24: Inquisidor recebe o resultado privado da acusação", () => {
  for (const success of [true, false]) {
    const g = game();
    g.queue = ["inquisidor", "careto"];
    advance(g, { targets: [id(g, 0), id(g, success ? 1 : 5)] });
    const own = view(g, g.players[4].token);
    assert.match(own.me.notes.at(-1), success ? /Acertaste/ : /Falhaste/);
    assert.ok(!view(g, g.players[5].token).me.notes.length);
    assert.ok(!("feedback" in view(g, g.players[5].token)));
  }
});
test("livro p. 22: cura restaura o poder noturno; morte pendente bloqueia-o", () => {
  const g = game([
    "lobeco",
    "lobeco",
    "vidente",
    "bruxa",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
  ]);
  g.queue = ["alcateia", "cura", "vidente"];
  attack(g, id(g, 2));
  advance(g, { targets: [id(g, 2)] });
  assert.equal(stepDetails(g).enabled, true);
  advance(g, { targets: [id(g, 0)] });
  assert.match(g.players[2].notes.at(-1), /é Lobo/);
});

test("livro p. 23: Bruxa vê vítimas após gastar cura, sem poder reutilizá-la", () => {
  const g = game([
    "lobeco",
    "lobo-judas",
    "bruxa",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
  ]);
  g.players[2].used.cura = true;
  g.queue = ["alcateia", "cura", "veneno"];
  attack(g, id(g, 5));
  const own = view(g, g.players[2].token).myAction;
  assert.equal(own.kind, "ack");
  assert.match(own.information, /Pessoa 5/);
  assert.deepEqual(own.targets, []);
  assert.equal(view(g, g.players[3].token).myAction, null);
  assert.throws(() => advance(g, { targets: [id(g, 5)] }));
  advance(g);
  advance(g);
  assert.equal(g.players[5].alive, false);
});
test("livro p. 23: Bruxa não recebe vítima do Judas nem convertido pelo Alfa", () => {
  const g = game([
    "lobo-alfa",
    "lobo-judas",
    "bruxa",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
  ]);
  g.queue = ["alcateia", "alfa", "lobo-judas", "cura", "veneno"];
  attack(g, id(g, 5));
  advance(g, { use: true });
  advance(g, { targets: [id(g, 0)] });
  const own = view(g, g.players[2].token).myAction;
  assert.match(own.information, /nenhuma/);
  assert.deepEqual(own.targets, []);
});
test("livro pp. 12/28: Herdeira revela-se quando aceita a carta, não quando recusa", () => {
  for (const use of [true, false]) {
    const g = game([
      "lobeco",
      "lobeco",
      "herdeira",
      "vidente",
      "aldeao",
      "aldeao",
      "aldeao",
      "aldeao",
    ]);
    g.phase = "verdict";
    g.queue = ["herdeira"];
    g.verdict = id(g, 3);
    g.players[3].notes = ["Pessoa 0 é Lobo."];
    advance(g, { use });
    assert.equal(
      g.log.some((l) => l.text.includes("revelou ser a Herdeira")),
      use,
    );
    if (use) {
      assert.deepEqual(g.players[2].notes, ["Pessoa 0 é Lobo."]);
      assert.equal(g.players[2].role, "vidente");
    }
  }
});

test("livro p. 32: nove exemplos oficiais de pontuação", () => {
  const examples = [
    ["lobo-alfa", true, "lobos", 0, false, 12],
    ["lobo-judas", true, "judas", 2, false, 32],
    ["aldeao", true, "aldeia", 0, false, 3],
    ["bebado", false, "bebado", 0, false, 20],
    ["bebado", true, "aldeia", 0, false, 3],
    ["bruxa", false, "aldeia", 8, false, 10],
    ["cacador", false, "lobos", 5, false, 5],
    ["cacador", false, "aldeia", -2, false, 0],
    ["bruxa", true, "casal", -5, true, 5],
    ["lobeco", true, "casal", 0, true, 10],
  ];
  for (const [character, alive, team, power, couple, total] of examples) {
    const p = {
      id: "p",
      role: character,
      team: role(character).team,
      alive,
      power,
      lover: couple ? "q" : null,
    };
    assert.equal(
      score({ winner: { team, ids: ["p"] } }, p).total,
      total,
      character,
    );
  }
});
test("livro pp. 20–25/36: ordem dos chamamentos e Médium apenas a partir de N2", () => {
  const g = createGame("123456", "Ordem");
  for (let i = 0; i < 25; i++) addPlayer(g, `P${i}`);
  configure(g, "avancada", [
    "ladrao",
    "menino-selvagem",
    "javali",
    "menina",
    "cupido",
    "lobo-alfa",
    "lobo-vermelho",
    "lobo-judas",
    "bruxa",
    "vidente",
    "raposa",
    "policia",
    "inquisidor",
    "medium",
  ]);
  start(g);
  const normal = [
    "alcateia",
    "alfa",
    "lobo-vermelho",
    "lobo-judas",
    "cura",
    "veneno",
    "vidente",
    "raposa",
    "prisao",
    "imunidade",
    "inquisidor",
  ];
  assert.deepEqual(g.queue, [
    "ladrao",
    "menino-selvagem",
    "javali",
    "menina",
    "cupido",
    "apaixonados",
    ...normal,
  ]);
  g.phase = "day";
  g.queue = [];
  g.voted = true;
  action(g, "nextNight");
  assert.deepEqual(g.queue, [...normal, "medium"]);
});
test("livro p. 15: Ratazana infeta antes de converter o Menino que a escolheu como Modelo", () => {
  const g = game([
    "ratazana",
    "menino-selvagem",
    "lobeco",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
  ]);
  g.players[1].model = id(g, 0);
  attack(g, id(g, 0));
  assert.equal(g.players[1].team, "lobos");
  assert.equal(g.players[1].infected, undefined);
  assert.equal(g.players[2].infected, 2);
});

test("interpretação aprovada: Inquisidor conta Lobos vivos, conversões e exclui reserva", () => {
  for (const n of [1, 2, 3, 4, 5, 6]) {
    const g = game([
      "lobeco",
      "aldeao",
      "aldeao",
      "aldeao",
      "aldeao",
      "aldeao",
      "inquisidor",
      "aldeao",
    ]);
    g.players.slice(0, n).forEach((p) => {
      p.team = "lobos";
    });
    g.reserve = ["lobeco", "lobo-alfa"];
    g.initialWolves = 5;
    g.queue = ["inquisidor"];
    const count = n === 1 ? 1 : n <= 3 ? 2 : 3;
    assert.equal(stepDetails(g).count, count);
    const targets = g.players.slice(0, count).map((p) => p.id);
    advance(g, { targets });
    assert.equal(g.winner.team, "aldeia");
    assert.equal(g.players[6].power, 30);
  }
});
test("Inquisidor exclui mortos e mortes pendentes; sem Lobos não pode acusar", () => {
  const g = game();
  g.queue = ["inquisidor"];
  g.players[0].alive = false;
  assert.equal(stepDetails(g).count, 1);
  g.pending = [id(g, 1)];
  assert.equal(stepDetails(g).enabled, false);
  assert.equal(view(g, g.players[4].token).myAction, null);
  advance(g);
  assert.equal(g.winner.team, "aldeia");
  assert.equal(g.players[4].used.inquisidor, undefined);
});
test("Inquisidor com quatro Lobos exige três alvos e dois acertos", () => {
  for (const success of [true, false]) {
    const g = game([
      "lobeco",
      "lobeco",
      "lobeco",
      "lobeco",
      "inquisidor",
      "aldeao",
      "aldeao",
      "aldeao",
    ]);
    g.queue = ["inquisidor"];
    assert.throws(
      () => advance(g, { targets: [id(g, 0), id(g, 1)] }),
      /número/,
    );
    advance(g, { targets: [id(g, 0), id(g, success ? 1 : 6), id(g, 5)] });
    assert.equal(g.players[4].power, success ? 30 : -3);
    assert.equal(g.players[4].alive, success);
    assert.equal(g.winner?.team, success ? "aldeia" : undefined);
  }
});
test("Bêbado vence sozinho, sem acrescentar Menino Selvagem sobrevivente", () => {
  const g = game([
    "lobeco",
    "lobeco",
    "bebado",
    "menino-selvagem",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
  ]);
  g.queue = [];
  g.phase = "day";
  action(g, "openVote");
  g.votes = { [id(g, 0)]: id(g, 2) };
  action(g, "closeVote");
  assert.equal(g.phase, "ended");
  assert.deepEqual(g.winner.ids, [id(g, 2)]);
  assert.equal(score(g, g.players[2]).total, 20);
});
test("Herdeira do Caçador: disparo do executado pode provocar segundo disparo", () => {
  const g = game([
    "lobeco",
    "aldeao",
    "cacador",
    "herdeira",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
  ]);
  g.phase = "verdict";
  g.queue = ["herdeira"];
  g.verdict = id(g, 2);
  advance(g, { use: true });
  assert.equal(g.players[3].role, "cacador");
  assert.equal(view(g, g.players[2].token).myAction.id, "cacador");
  advance(g, { targets: [id(g, 3)] });
  assert.equal(g.players[2].shot, true);
  assert.equal(view(g, g.players[3].token).myAction.id, "cacador");
  assert.notEqual(g.phase, "ended");
  advance(g, { targets: [id(g, 0)] });
  assert.equal(g.players[3].shot, true);
  assert.equal(g.winner.team, "aldeia");
  assert.equal(
    g.events.filter((e) => e.kind === "cacador" && e.type === "power").length,
    2,
  );
});
test("Menina vista: Alfa converte a substituta; a vítima original sobrevive", () => {
  const g = game([
    "lobo-alfa",
    "lobeco",
    "menina",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
  ]);
  g.queue = ["alcateia", "alfa"];
  action(g, "seen");
  attack(g, id(g, 3));
  advance(g, { use: true });
  assert.equal(g.players[2].team, "lobos");
  assert.equal(g.players[2].alive, true);
  assert.equal(g.players[3].alive, true);
});
test("Menina vista pelo Vermelho pode ser curada; vista pelo Judas não pode", () => {
  for (const attacker of ["lobo-vermelho", "lobo-judas"]) {
    const g = game([
      attacker,
      "lobeco",
      "menina",
      "bruxa",
      "aldeao",
      "aldeao",
      "aldeao",
      "aldeao",
    ]);
    g.bites = [];
    g.queue = [attacker, "cura", "veneno"];
    action(g, "seen");
    advance(g, { targets: [id(g, attacker === "lobo-judas" ? 1 : 4)] });
    assert.equal(
      stepDetails(g).targets.includes(id(g, 2)),
      attacker === "lobo-vermelho",
    );
    if (attacker === "lobo-vermelho") advance(g, { targets: [id(g, 2)] });
    else {
      assert.throws(() => advance(g, { targets: [id(g, 2)] }));
      advance(g);
    }
    advance(g);
    assert.equal(g.players[2].alive, attacker === "lobo-vermelho");
  }
});

test("vitória especial do Inquisidor mantém-se mesmo com zero sobreviventes após disparo", () => {
  const g = game([
    "lobeco",
    "lobeco",
    "cacador",
    "inquisidor",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
  ]);
  g.players.slice(4).forEach((p) => {
    p.alive = false;
  });
  g.players[0].lover = id(g, 3);
  g.players[3].lover = id(g, 0);
  g.players[1].lover = id(g, 2);
  g.players[2].lover = id(g, 1);
  g.pending = [id(g, 2)];
  g.queue = ["inquisidor"];
  advance(g, { targets: [id(g, 0)] });
  assert.notEqual(g.phase, "ended");
  advance(g, { targets: [id(g, 3)] });
  assert.ok(g.players.every((p) => !p.alive));
  assert.equal(g.winner.team, "aldeia");
  assert.equal(g.phase, "ended");
});
test("Bêbado apaixonado não recebe vitória exclusiva", () => {
  const g = game([
    "lobeco",
    "lobeco",
    "bebado",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
  ]);
  g.players[2].lover = id(g, 3);
  g.players[3].lover = id(g, 2);
  g.phase = "day";
  g.queue = [];
  action(g, "openVote");
  g.votes = { [id(g, 0)]: id(g, 2) };
  action(g, "closeVote");
  assert.notEqual(g.phase, "ended");
  assert.equal(g.players[3].alive, false);
});
