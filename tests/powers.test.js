import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createGame,
  addPlayer,
  start,
  action,
  advance,
  view,
  submitPower,
} from "../server/game.js";
import { role } from "../src/game-data.js";
function game(character, step = character) {
  const g = createGame("654321", "Poderes");
  for (let i = 0; i < 8; i++) addPlayer(g, `Pessoa ${i}`);
  start(g);
  const roles = [
    "lobeco",
    "lobeco",
    character,
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
  ];
  g.players.forEach((p, i) => {
    p.role = roles[i];
    p.team = role(roles[i]).team;
    p.used = {};
  });
  g.bites = [];
  g.queue = [step];
  g.specials = [character];
  return g;
}
const my = (g, i = 2) => view(g, g.players[i].token).myAction;
for (const [character, step, targets] of [
  ["cupido", "cupido", [2, 3]],
  ["menino-selvagem", "menino-selvagem", [3]],
  ["vidente", "vidente", [0]],
  ["raposa", "raposa", [3]],
  ["bruxa", "veneno", [4]],
  ["policia", "prisao", [3]],
  ["policia", "imunidade", [3]],
  ["careto", "careto", [3, 4]],
  ["inquisidor", "inquisidor", [0, 1]],
  ["lobo-vermelho", "lobo-vermelho", [3]],
  ["lobo-judas", "lobo-judas", [0]],
]) {
  test(`${step}: só o dono escolhe, narrador aguarda e aplica a confirmação`, () => {
    const g = game(character, step),
      a = my(g);
    assert.ok(a);
    assert.equal(view(g, g.players[3].token).myAction, null);
    assert.throws(() => action(g, "advance", {}), /Aguarda/);
    assert.throws(
      () => submitPower(g, g.players[3].id, { key: a.key, targets: [] }),
      /outra personagem/,
    );
    submitPower(g, g.players[2].id, {
      key: a.key,
      targets: targets.map((i) => g.players[i].id),
    });
    assert.equal(my(g).submitted, true);
    assert.throws(
      () => submitPower(g, g.players[2].id, { key: a.key, targets: [] }),
      /confirmada/,
    );
    assert.throws(
      () => action(g, "advance", { targets: [g.players[5].id] }),
      /pertence ao jogador/,
    );
    action(g, "advance", {});
    assert.throws(
      () => submitPower(g, g.players[2].id, { key: a.key, targets: [] }),
      /etapa atual/,
    );
  });
}
test("Cupido exige duas pessoas distintas e os dois apaixonados confirmam em privado", () => {
  const g = game("cupido");
  g.queue = ["cupido", "apaixonados", "alcateia"];
  const key = my(g).key;
  assert.throws(() =>
    submitPower(g, g.players[2].id, { key, targets: [g.players[3].id] }),
  );
  assert.throws(() =>
    submitPower(g, g.players[2].id, {
      key,
      targets: [g.players[3].id, g.players[3].id],
    }),
  );
  submitPower(g, g.players[2].id, {
    key,
    targets: [g.players[3].id, g.players[4].id],
  });
  action(g, "advance");
  assert.equal(my(g, 3).partner, g.players[4].name);
  assert.equal(my(g, 5), null);
  submitPower(g, g.players[3].id, { key: my(g, 3).key });
  assert.throws(() => action(g, "advance"), /Aguarda/);
  submitPower(g, g.players[4].id, { key: my(g, 4).key });
  action(g, "advance");
  assert.equal(g.queue[0], "alcateia");
});
test("Caçador morto recebe disparo obrigatório; outro eliminado não pode disparar", () => {
  const g = game("cacador");
  g.players[2].alive = false;
  g.players[3].alive = false;
  g.phase = "day";
  g.voted = true;
  assert.equal(view(g, g.host).step.nextTitle, "A aldeia volta a adormecer.");
  const a = my(g);
  const status = () =>
    view(g, g.host).players[2].powers.find((p) => p.id === "cacador").status;
  assert.equal(status(), "Disparo pendente");
  assert.ok(a);
  assert.ok(!a.targets.some((p) => p.id === g.players[2].id));
  assert.throws(() =>
    submitPower(g, g.players[2].id, { key: a.key, targets: [] }),
  );
  assert.throws(() =>
    submitPower(g, g.players[3].id, { key: a.key, targets: [g.players[4].id] }),
  );
  submitPower(g, g.players[2].id, { key: a.key, targets: [g.players[4].id] });
  assert.equal(g.players[4].alive, true);
  assert.equal(status(), "Disparo confirmado");
  assert.deepEqual(my(g).choice.targets, [g.players[4].id]);
  action(g, "advance");
  assert.equal(status(), "Usado");
  assert.equal(g.players[4].alive, false);
  assert.equal(g.players[4].death.causes[0].kind, "cacador");
  assert.equal(g.players[2].shot, true);
});
test("sucessão é escolhida pelo portador morto da Insígnia", () => {
  const g = game("aldeao", "sucessor");
  g.badge = g.players[2].id;
  g.players[2].alive = false;
  g.phase = "day";
  submitPower(g, g.players[2].id, {
    key: my(g).key,
    targets: [g.players[3].id],
  });
  action(g, "advance");
  assert.equal(g.badge, g.players[3].id);
});
test("Médium recebe apenas a letra do eliminado pela aldeia no dia anterior", () => {
  const g = game("medium");
  g.round = 2;
  const sender = g.players[3];
  sender.alive = false;
  sender.death = {
    phase: "day",
    round: 1,
    causes: [{ kind: "aldeia", actors: [] }],
  };
  assert.equal(my(g), null);
  const a = my(g, 3);
  assert.equal(a.kind, "letter");
  assert.throws(
    () => submitPower(g, sender.id, { key: a.key, letter: "LOBO" }),
    /uma letra/,
  );
  submitPower(g, sender.id, { key: a.key, letter: "á" });
  assert.equal(
    JSON.stringify(view(g, g.players[4].token)).includes("Á"),
    false,
  );
  action(g, "advance");
  assert.match(g.players[2].notes.at(-1), /Á/);
});
test("Ladrão recebe reservas privadas e deve trocar quando ambas são Lobos", () => {
  const g = game("ladrao");
  g.reserve = ["lobeco", "lobo-alfa"];
  const a = my(g);
  assert.equal(a.forceReserve, true);
  assert.equal(
    JSON.stringify(view(g, g.players[3].token)).includes("reserve"),
    false,
  );
  assert.throws(() => submitPower(g, g.players[2].id, { key: a.key }));
  submitPower(g, g.players[2].id, { key: a.key, reserve: 1 });
  action(g, "advance");
  assert.equal(g.players[2].role, "lobo-alfa");
});
test("poder consumido não exige resposta impossível e não é oferecido ao jogador", () => {
  const g = game("bruxa", "veneno");
  g.players[2].used.veneno = true;
  assert.equal(my(g), null);
  action(g, "advance");
});
test("Vidente recebe resultado privado após o narrador concluir", () => {
  const g = game("vidente");
  submitPower(g, g.players[2].id, {
    key: my(g).key,
    targets: [g.players[0].id],
  });
  action(g, "advance");
  assert.match(view(g, g.players[2].token).me.notes.at(-1), /Lobo/);
  assert.equal(
    JSON.stringify(view(g, g.players[3].token)).includes("é Lobo"),
    false,
  );
});
test("Bruxa cura a vítima pelo próprio dispositivo", () => {
  const g = game("bruxa", "cura");
  g.bites = [g.players[3].id];
  g.pending = [g.players[3].id];
  g.pendingCauses = { [g.players[3].id]: [{ kind: "alcateia", actors: [] }] };
  submitPower(g, g.players[2].id, {
    key: my(g).key,
    targets: [g.players[3].id],
  });
  action(g, "advance");
  assert.equal(g.players[3].alive, true);
  assert.equal(g.players[2].used.cura, true);
});
test("Alfa confirma a conversão sem expor o alvo aos restantes jogadores", () => {
  const g = game("lobo-alfa", "alfa");
  g.bites = [g.players[3].id];
  g.pending = [g.players[3].id];
  g.pendingCauses = { [g.players[3].id]: [{ kind: "alcateia", actors: [] }] };
  submitPower(g, g.players[2].id, { key: my(g).key, use: true });
  action(g, "advance");
  assert.equal(g.players[3].team, "lobos");
  assert.equal(g.players[3].alive, true);
});
test("Herdeira decide antes da revelação da vítima", () => {
  const g = game("herdeira");
  g.phase = "verdict";
  g.verdict = g.players[3].id;
  submitPower(g, g.players[2].id, { key: my(g).key, use: true });
  action(g, "advance");
  assert.equal(g.players[2].role, "aldeao");
  assert.equal(g.players[3].alive, false);
});
test("reconexão conserva resposta e passagem de noite invalida ações antigas", () => {
  const g = game("vidente");
  const a = my(g);
  submitPower(g, g.players[2].id, { key: a.key, targets: [] });
  const loaded = JSON.parse(JSON.stringify(g));
  assert.equal(my(loaded).submitted, true);
  action(loaded, "advance");
  loaded.round++;
  loaded.phase = "night";
  loaded.queue = ["vidente"];
  assert.throws(() =>
    submitPower(loaded, loaded.players[2].id, { key: a.key, targets: [] }),
  );
});
test("narrador só pode preencher escolhas de participantes sem telemóvel", () => {
  const g = game("cupido"),
    data = {
      id: g.players[2].id,
      key: my(g).key,
      targets: [g.players[3].id, g.players[4].id],
    };
  assert.throws(() => action(g, "manualPower", data), /próprio dispositivo/);
  g.players[2].offline = true;
  action(g, "manualPower", data);
  action(g, "advance");
  assert.equal(g.players[3].lover, g.players[4].id);
});

for (const victim of [2, 3]) {
  test(`Bruxa não pode envenenar quem curou esta noite (alvo ${victim})`, () => {
    let g = game("bruxa", "cura");
    const witch = g.players[2].id,
      id = g.players[victim].id;
    g.queue = ["cura", "veneno"];
    g.pending = g.bites = [id];
    g.pendingCauses = { [id]: [{ kind: "alcateia", actors: [] }] };
    submitPower(g, witch, { key: my(g).key, targets: [id] });
    action(g, "advance");
    g = JSON.parse(JSON.stringify(g));
    const turn = my(g);
    assert.equal(turn.healedName, g.players[victim].name);
    assert(!turn.targets.some((t) => t.id === id));
    assert.equal(my(g, 4), null);
    assert.throws(
      () => submitPower(g, witch, { key: turn.key, targets: [id] }),
      /inválida/,
    );
    assert.throws(() => advance(g, { targets: [id] }), /inválida/);
    const later = structuredClone(g);
    later.round++;
    assert(my(later).targets.some((t) => t.id === id));
    assert.equal(my(later).healedName, undefined);
    submitPower(g, witch, { key: turn.key, targets: [g.players[4].id] });
    action(g, "advance");
    assert(g.players[victim].alive);
    assert(!g.players[4].alive);
  });
}
