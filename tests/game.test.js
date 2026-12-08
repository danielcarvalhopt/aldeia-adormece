import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createGame,
  addPlayer,
  configure,
  start,
  action,
  advance as engineAdvance,
  packAction,
  packState,
  view,
  vote,
  closeVote,
  submitPower,
  stepDetails,
  winner,
  score,
} from "../server/game.js";
import { role, wolfCount } from "../src/game-data.js";
// Existing rule scenarios now resolve the mandatory pack ballot before advancing.
function advance(g, data = {}) {
  if (g.phase === "night" && g.queue[0] === "alcateia") {
    const wolves = g.players.filter((p) => p.alive && p.team === "lobos");
    for (const p of wolves)
      packAction(g, p.id, "vote", {
        round: g.round,
        target: data.targets?.[0] || "none",
      });
    for (const p of wolves)
      packAction(g, p.id, "confirm", {
        round: g.round,
        version: g.pack.version,
      });
    return engineAdvance(g, { ...data, targets: [] });
  }
  return engineAdvance(g, data);
}
function game(
  ids = [
    "lobeco",
    "lobeco",
    "vidente",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
  ],
) {
  const g = createGame("123456", "Teste");
  ids.forEach((r, i) => addPlayer(g, "Jogador " + i));
  start(g);
  g.players.forEach((p, i) => {
    p.role = ids[i];
    p.team = role(ids[i]).team;
    p.used = {};
    p.power = 0;
  });
  g.specials = ids.filter((id) => !["aldeao", "lobeco"].includes(id));
  g.queue = ["alcateia", "vidente"];
  return g;
}
const id = (g, i) => g.players[i].id;
test("distribuição oficial para 8, 12, 17 e 25 jogadores", () => {
  for (const n of [8, 12, 17, 25]) {
    const g = createGame("1", "");
    for (let i = 0; i < n; i++) addPlayer(g, "P" + i);
    start(g);
    assert.equal(
      g.players.filter((p) => p.team === "lobos").length,
      wolfCount(n),
    );
    assert.equal(g.players.filter((p) => p.role === "vidente").length, 1);
  }
});
test("não inicia sem o mínimo de jogadores", () =>
  assert.throws(() => start(createGame("1", "")), /8 a 25/));
test("não aceita Careto e Menino Selvagem na mesma partida", () =>
  assert.throws(
    () =>
      configure(createGame("1", ""), "avancada", ["careto", "menino-selvagem"]),
    /não podem/,
  ));
test("não aceita Lobo Vermelho com menos de 15 jogadores", () => {
  const g = createGame("1", "");
  for (let i = 0; i < 8; i++) addPlayer(g, "P" + i);
  configure(g, "avancada", ["lobo-vermelho"]);
  assert.throws(() => start(g), /15/);
});
test("cada jogador recebe só a sua identidade, nunca tokens ou informação privada", () => {
  const g = game();
  const v = view(g, g.players[0].token);
  assert.equal(v.me.role, "lobeco");
  assert.ok(v.players.every((p) => !("role" in p) && !("token" in p)));
  assert.ok(!("step" in v) && !("hostNote" in v) && !("votes" in v));
  assert.throws(() => view(g, "errado"), /Sessão/);
});
test("catálogo público mantém as quantidades iniciais sem associar pessoas", () => {
  const g = game();
  const v = view(g, g.players[0].token);
  assert.equal(v.deckCounts.lobeco, 2);
  assert.equal(
    Object.values(v.deckCounts).reduce((a, b) => a + b),
    8,
  );
});
test("os Lobos não podem matar outro Lobo", () => {
  const g = game();
  assert.throws(() => advance(g, { targets: [id(g, 1)] }), /Lobo/);
});
test("uma vítima não é revelada antes do amanhecer", () => {
  const g = game();
  advance(g, { targets: [id(g, 3)] });
  assert.equal(view(g, g.players[4].token).players[3].alive, true);
  advance(g);
  assert.equal(g.phase, "day");
  assert.equal(view(g, g.players[4].token).players[3].role, "aldeao");
});
test("Vidente morta não usa o poder", () => {
  const g = game();
  advance(g, { targets: [id(g, 2)] });
  assert.equal(stepDetails(g).enabled, false);
});
test("a morte do apaixonado bloqueia o poder da Vidente", () => {
  const g = game();
  g.players[2].lover = id(g, 3);
  g.players[3].lover = id(g, 2);
  advance(g, { targets: [id(g, 3)] });
  assert.equal(stepDetails(g).enabled, false);
});
test("Vidente conhece equipa mas nunca o tipo de Lobo", () => {
  const g = game();
  g.queue = ["vidente", "alcateia"];
  advance(g, { targets: [id(g, 0)] });
  assert.match(g.players[2].notes[0], /é Lobo/);
  assert.doesNotMatch(g.players[2].notes[0], /Lobeco/);
});
test("Bruxa cura a própria morte e a poção só pode ser usada uma vez", () => {
  const g = game([
    "lobeco",
    "lobeco",
    "bruxa",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
  ]);
  g.queue = ["alcateia", "cura", "veneno"];
  advance(g, { targets: [id(g, 2)] });
  advance(g, { targets: [id(g, 2)] });
  advance(g);
  assert.equal(g.players[2].alive, true);
  assert.equal(g.players[2].used.cura, true);
  g.phase = "night";
  g.queue = ["cura"];
  assert.equal(stepDetails(g).enabled, true);
  assert.deepEqual(stepDetails(g).targets, []);
  assert.equal(stepDetails(g).count, 0);
});
test("maldição do Alfa converte e conserva o poder", () => {
  const g = game([
    "lobo-alfa",
    "lobeco",
    "vidente",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
  ]);
  g.queue = ["alcateia", "alfa", "vidente"];
  advance(g, { targets: [id(g, 2)] });
  advance(g, { use: true });
  assert.equal(g.players[2].team, "lobos");
  assert.equal(g.players[2].role, "vidente");
  assert.equal(g.pending.length, 0);
  assert.equal(g.players[0].used.alfa, true);
});
test("Ladrão recebe duas cartas adicionais e troca obrigatoriamente com dois Lobos", () => {
  const g = game();
  g.players[2].role = "ladrao";
  g.queue = ["ladrao", "alcateia"];
  g.reserve = ["lobeco", "lobo-alfa"];
  assert.throws(() => advance(g), /tem de escolher/);
  advance(g, { reserve: 0 });
  assert.equal(g.players[2].role, "lobeco");
});
test("Judas só pode eliminar outro Lobo", () => {
  const g = game([
    "lobo-judas",
    "lobeco",
    "vidente",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
  ]);
  g.queue = ["lobo-judas"];
  assert.deepEqual(stepDetails(g).targets, [id(g, 1)]);
});
test("o Vermelho perde o poder depois da morte de um Lobo", () => {
  const g = game([
    "lobo-vermelho",
    "lobeco",
    "vidente",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
  ]);
  g.wolfDied = true;
  g.queue = ["lobo-vermelho"];
  assert.equal(stepDetails(g).enabled, false);
});
test("a Raposa perde o poder quando não encontra nenhum Lobo", () => {
  const g = game([
    "lobeco",
    "lobeco",
    "raposa",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
  ]);
  g.queue = ["raposa", "alcateia"];
  advance(g, { targets: [id(g, 5)] });
  assert.equal(g.players[2].used.raposa, true);
});
test("o Inquisidor salva a aldeia acertando nos dois Lobos", () => {
  const g = game([
    "lobeco",
    "lobeco",
    "inquisidor",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
  ]);
  g.queue = ["inquisidor"];
  advance(g, { targets: [id(g, 0), id(g, 1)] });
  assert.equal(g.phase, "ended");
  assert.equal(g.winner.team, "aldeia");
});
test("Careto troca cartas e não transfere a maldição do Alfa", () => {
  const g = game([
    "lobeco",
    "lobeco",
    "careto",
    "vidente",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
  ]);
  g.players[3].team = "lobos";
  g.players[3].cursed = true;
  g.queue = ["careto", "alcateia"];
  advance(g, { targets: [id(g, 3), id(g, 4)] });
  assert.equal(g.players[3].role, "aldeao");
  assert.equal(g.players[3].team, "lobos");
  assert.equal(g.players[4].role, "vidente");
  assert.equal(g.players[4].team, "aldeia");
});
test("presos não votam e jogadores imunes não recebem votos", () => {
  const g = game();
  g.phase = "vote";
  g.players[2].jailed = true;
  g.players[3].immune = true;
  assert.throws(() => vote(g, id(g, 2), id(g, 4)), /Não podes/);
  assert.throws(() => vote(g, id(g, 4), id(g, 3)), /não pode/);
});
test("Menino Selvagem não pode votar no Modelo", () => {
  const g = game();
  g.players[2].role = "menino-selvagem";
  g.players[2].model = id(g, 3);
  g.phase = "vote";
  assert.throws(() => vote(g, id(g, 2), id(g, 3)), /Modelo/);
});
test("a Insígnia duplica o voto", () => {
  const g = game();
  g.queue = [];
  g.phase = "vote";
  g.badge = id(g, 3);
  vote(g, id(g, 3), id(g, 0));
  vote(g, id(g, 4), id(g, 1));
  closeVote(g);
  assert.equal(g.players[0].alive, false);
  assert.equal(g.players[1].alive, true);
});
test("empate sem Insígnia: segunda votação e depois nenhuma eliminação", () => {
  const g = game();
  g.queue = [];
  g.phase = "vote";
  for (let i = 0; i < 2; i++) vote(g, id(g, i + 2), id(g, i));
  closeVote(g);
  assert.equal(g.runoff, true);
  assert.equal(g.phase, "vote");
  for (let i = 0; i < 2; i++) vote(g, id(g, i + 2), id(g, i));
  closeVote(g);
  assert.equal(g.phase, "day");
  assert.ok(g.players.every((p) => p.alive));
});
test("empate com Insígnia exige decisão entre os empatados", () => {
  const g = game();
  g.queue = [];
  g.phase = "vote";
  g.badge = id(g, 7);
  vote(g, id(g, 3), id(g, 0));
  vote(g, id(g, 4), id(g, 1));
  assert.throws(() => closeVote(g, id(g, 0)), /jogador/);
  closeVote(g);
  assert.equal(g.players[0].alive, true);
  const turn = view(g, g.players[7].token).myAction;
  assert.equal(turn.id, "desempate");
  submitPower(g, id(g, 7), { key: turn.key, targets: [id(g, 0)] });
  action(g, "advance");
  assert.equal(g.players[0].alive, false);
});
test("Bêbado vence sozinho na primeira votação", () => {
  const g = game();
  g.players[3].role = "bebado";
  g.queue = [];
  g.phase = "vote";
  vote(g, id(g, 2), id(g, 3));
  closeVote(g);
  assert.equal(g.phase, "ended");
  assert.equal(g.winner.team, "bebado");
  assert.equal(score(g, g.players[3]).total, 20);
});
test("um apaixonado morre de desgosto e o Caçador leva uma vítima", () => {
  const g = game([
    "lobeco",
    "lobeco",
    "cacador",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
  ]);
  g.players[2].lover = id(g, 3);
  g.players[3].lover = id(g, 2);
  g.queue = ["alcateia"];
  advance(g, { targets: [id(g, 3)] });
  assert.equal(g.players[2].alive, false);
  assert.equal(g.queue[0], "cacador");
  advance(g, { targets: [id(g, 0)] });
  assert.equal(g.players[0].alive, false);
  assert.equal(g.players[2].power, 5);
});
test("Ratazana infeta o primeiro Lobo à esquerda, que não caça na noite seguinte", () => {
  const g = game([
    "lobeco",
    "lobeco",
    "ratazana",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
  ]);
  g.queue = ["alcateia"];
  advance(g, { targets: [id(g, 2)] });
  assert.equal(g.players[0].infected, 2);
  g.voted = true;
  action(g, "nextNight");
  assert.equal(g.players[0].alive, false);
  assert.equal(view(g, g.players[3].token).players[0].alive, true);
  while (g.queue.length) advance(g);
  assert.ok(
    g.log.some(
      (l) => l.text.includes(g.players[0].name) && l.text.includes("morreu"),
    ),
  );
});
test("a Menina descoberta substitui a vítima da alcateia", () => {
  const g = game([
    "lobeco",
    "lobeco",
    "menina",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
  ]);
  g.queue = ["alcateia"];
  action(g, "seen");
  advance(g, { targets: [id(g, 3)] });
  assert.equal(g.players[2].alive, false);
  assert.equal(g.players[3].alive, true);
});
test("os apaixonados só vencem quando ficam sozinhos", () => {
  const g = game();
  g.players[0].lover = id(g, 3);
  g.players[3].lover = id(g, 0);
  g.players.forEach((p, i) => (p.alive = [0, 3].includes(i)));
  assert.equal(winner(g).team, "casal");
});
test("Judas não partilha a vitória da alcateia", () => {
  const g = game([
    "lobo-judas",
    "lobeco",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
  ]);
  g.players.slice(2).forEach((p) => (p.alive = false));
  assert.equal(winner(g).team, "lobos");
  assert.ok(!winner(g).ids.includes(id(g, 0)));
  g.players[1].alive = false;
  assert.equal(winner(g).team, "judas");
});

test("os mortos já anunciados não voltam a aparecer vivos na noite seguinte", () => {
  const g = game();
  g.queue = ["alcateia"];
  advance(g, { targets: [id(g, 3)] });
  g.voted = true;
  action(g, "nextNight");
  const v = view(g, g.players[4].token);
  assert.equal(v.players[3].alive, false);
  assert.equal(v.players[3].role, "aldeao");
});
test("a vítima do Caçador é revelada publicamente", () => {
  const g = game([
    "lobeco",
    "lobeco",
    "cacador",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
  ]);
  g.queue = ["alcateia"];
  advance(g, { targets: [id(g, 2)] });
  advance(g, { targets: [id(g, 3)] });
  assert.equal(view(g, g.players[4].token).players[3].alive, false);
  assert.equal(view(g, g.players[4].token).players[3].role, "aldeao");
});

test("alcateia: o narrador não pode escolher nem avançar sem decisão bloqueada", () => {
  const g = game();
  assert.throws(() => engineAdvance(g, { targets: [id(g, 3)] }), /consenso/);
  assert.throws(() => engineAdvance(g), /consenso/);
});
test("alcateia: votos ficam visíveis só para Lobos vivos e narrador", () => {
  const g = game();
  packAction(g, id(g, 0), "vote", { round: 1, target: id(g, 3) });
  assert.equal(view(g, g.players[1].token).pack.votes[id(g, 0)], id(g, 3));
  assert.equal(view(g, g.host).pack.votes[id(g, 0)], id(g, 3));
  assert.ok(!("pack" in view(g, g.players[3].token)));
  g.players[1].alive = false;
  assert.ok(!("pack" in view(g, g.players[1].token)));
});
test("alcateia: falta de unanimidade impede qualquer confirmação", () => {
  const g = game();
  packAction(g, id(g, 0), "vote", { round: 1, target: id(g, 3) });
  packAction(g, id(g, 1), "vote", { round: 1, target: id(g, 4) });
  assert.equal(packState(g).consensus, false);
  assert.throws(
    () =>
      packAction(g, id(g, 0), "confirm", { round: 1, version: g.pack.version }),
    /mesmo alvo/,
  );
});
test("alcateia: mudar o alvo anula confirmações e invalida pedidos antigos", () => {
  const g = game();
  for (let i = 0; i < 2; i++)
    packAction(g, id(g, i), "vote", { round: 1, target: id(g, 3) });
  const version = g.pack.version;
  packAction(g, id(g, 0), "confirm", { round: 1, version });
  packAction(g, id(g, 1), "vote", { round: 1, target: id(g, 4) });
  assert.deepEqual(g.pack.confirmations, []);
  packAction(g, id(g, 1), "vote", { round: 1, target: id(g, 3) });
  assert.throws(
    () => packAction(g, id(g, 0), "confirm", { round: 1, version }),
    /mudou/,
  );
  assert.equal(g.pack.locked, false);
});
test("alcateia: só bloqueia com todas as confirmações e bloqueio é irreversível", () => {
  const g = game();
  for (let i = 0; i < 2; i++)
    packAction(g, id(g, i), "vote", { round: 1, target: id(g, 3) });
  packAction(g, id(g, 0), "confirm", { round: 1, version: g.pack.version });
  assert.equal(g.pack.locked, false);
  assert.throws(() => engineAdvance(g), /confirmação/);
  packAction(g, id(g, 1), "confirm", { round: 1, version: g.pack.version });
  assert.equal(g.pack.locked, true);
  assert.throws(
    () => packAction(g, id(g, 0), "vote", { round: 1, target: id(g, 4) }),
    /bloqueada/,
  );
  engineAdvance(g);
  assert.deepEqual(g.pending, [id(g, 3)]);
});
test("alcateia: Aldeões, eliminados, alvos Lobo e pedidos fora da etapa são recusados", () => {
  const g = game();
  assert.throws(
    () => packAction(g, id(g, 3), "vote", { round: 1, target: id(g, 4) }),
    /Só os Lobos/,
  );
  assert.throws(
    () => packAction(g, id(g, 0), "vote", { round: 1, target: id(g, 1) }),
    /não seja Lobo/,
  );
  g.players[1].alive = false;
  assert.throws(
    () => packAction(g, id(g, 1), "vote", { round: 1, target: id(g, 4) }),
    /Só os Lobos/,
  );
  g.queue = ["vidente"];
  assert.throws(
    () => packAction(g, id(g, 0), "vote", { round: 1, target: id(g, 4) }),
    /não está aberta/,
  );
});
test("alcateia: unanimidade em não atacar também exige todas as confirmações", () => {
  const g = game();
  for (let i = 0; i < 2; i++)
    packAction(g, id(g, i), "vote", { round: 1, target: "none" });
  assert.equal(packState(g).consensusTarget, "none");
  for (let i = 0; i < 2; i++)
    packAction(g, id(g, i), "confirm", { round: 1, version: g.pack.version });
  engineAdvance(g);
  assert.deepEqual(g.pending, []);
});
test("alcateia: a noite seguinte recomeça sem votos nem confirmações", () => {
  const g = game();
  advance(g, { targets: [] });
  advance(g);
  g.voted = true;
  action(g, "nextNight");
  assert.deepEqual(g.pack.votes, {});
  assert.equal(g.pack.locked, false);
  assert.throws(
    () => packAction(g, id(g, 0), "vote", { round: 1, target: id(g, 3) }),
    /outra noite/,
  );
});
test("narrador: guião falado e instruções privadas presentes em todas as etapas", () => {
  const g = game();
  for (const step of [
    "ladrao",
    "menino-selvagem",
    "javali",
    "menina",
    "cupido",
    "apaixonados",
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
    "careto",
    "medium",
    "cacador",
    "sucessor",
    "herdeira",
  ]) {
    g.queue = [step];
    const d = stepDetails(g);
    assert.ok(d.script.say.length);
    assert.ok(d.script.close);
    assert.ok(d.description);
    assert.ok(!("step" in view(g, g.players[3].token)));
  }
});
test("narrador: causas e autores da morte guardados, nunca enviados aos jogadores", () => {
  const g = game();
  advance(g, { targets: [id(g, 3)] });
  advance(g);
  const dead = view(g, g.host).players[3];
  assert.equal(dead.death.round, 1);
  assert.equal(dead.death.phase, "night");
  assert.equal(dead.death.causes[0].kind, "alcateia");
  assert.deepEqual(
    dead.death.causes[0].actors.map((p) => p.id),
    [id(g, 0), id(g, 1)],
  );
  const publicView = view(g, g.players[4].token);
  assert.ok(!("death" in publicView.players[3]));
  assert.ok(!("events" in publicView));
  assert.ok(!("powers" in publicView.players[3]));
});
test("narrador: poção usada identifica autor, alvo e momento no histórico", () => {
  const g = game([
    "lobeco",
    "lobeco",
    "bruxa",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
  ]);
  g.queue = ["veneno"];
  advance(g, { targets: [id(g, 3)] });
  const v = view(g, g.host);
  assert.equal(v.players[3].death.causes[0].kind, "veneno");
  assert.equal(v.players[3].death.causes[0].actors[0].name, g.players[2].name);
  const potion = v.players[2].powers.find((p) => p.id === "veneno");
  assert.equal(potion.status, "Usado");
  assert.equal(potion.lastUse.targets[0].id, id(g, 3));
  assert.equal(v.events.find((e) => e.kind === "veneno").round, 1);
});
test("narrador: Caçador e desgosto mantêm causas próprias nas mortes encadeadas", () => {
  const g = game([
    "lobeco",
    "lobeco",
    "cacador",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
  ]);
  g.players[2].lover = id(g, 3);
  g.players[3].lover = id(g, 2);
  g.queue = ["alcateia"];
  advance(g, { targets: [id(g, 3)] });
  advance(g, { targets: [id(g, 4)] });
  assert.equal(g.players[2].death.causes[0].kind, "desgosto");
  assert.equal(g.players[4].death.causes[0].kind, "cacador");
  assert.equal(g.players[4].death.causes[0].actors[0].id, id(g, 2));
});
test("narrador: poderes continuam registados após a morte do seu portador", () => {
  const g = game([
    "lobeco",
    "lobeco",
    "bruxa",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
  ]);
  g.queue = ["veneno", "alcateia"];
  advance(g, { targets: [id(g, 3)] });
  advance(g, { targets: [id(g, 2)] });
  assert.equal(g.players[2].alive, false);
  assert.equal(
    view(g, g.host).players[2].powers.find((p) => p.id === "veneno").status,
    "Usado",
  );
});

test("alcateia: sem Lobos vivos não fica bloqueada à espera de votos impossíveis", () => {
  const g = game();
  g.players[0].alive = false;
  g.players[1].alive = false;
  assert.equal(packState(g).locked, true);
  engineAdvance(g);
  assert.equal(g.queue[0], "vidente");
});

test("a Menina apanhada mantém a origem do ataque e pode ser curada da alcateia", () => {
  const g = game([
    "lobeco",
    "lobeco",
    "menina",
    "bruxa",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
  ]);
  g.queue = ["alcateia", "cura", "veneno"];
  action(g, "seen");
  advance(g, { targets: [id(g, 4)] });
  assert.equal(g.pendingCauses[id(g, 2)][0].kind, "alcateia");
  assert.equal(g.pendingCauses[id(g, 2)][0].caught, true);
  advance(g, { targets: [id(g, 2)] });
  advance(g);
  assert.equal(g.players[2].alive, true);
});

test("repetir preserva configuração e participantes, limpando os dados da partida", () => {
  const g = game();
  g.mode = "normal";
  g.specials = ["vidente", "bruxa", "cacador"];
  advance(g, { targets: [id(g, 3)] });
  advance(g);
  const participants = g.players.map(({ id, name, token, offline }) => ({
    id,
    name,
    token,
    offline,
  }));
  const host = g.host;
  action(g, "reset");
  assert.equal(g.phase, "lobby");
  assert.equal(g.host, host);
  assert.equal(g.mode, "normal");
  assert.deepEqual(g.specials, ["vidente", "bruxa", "cacador"]);
  assert.deepEqual(
    g.players.map(({ id, name, token, offline }) => ({
      id,
      name,
      token,
      offline,
    })),
    participants,
  );
  assert.ok(g.players.every((p) => p.alive && !p.role && !p.death && !p.used));
  assert.deepEqual(g.votes, {});
  assert.deepEqual(view(g, host).announcedDeaths, []);
  start(g);
  assert.equal(g.players.find((p) => p.role === "cacador")?.alive, true);
});

test("anúncio só inclui mortes públicas da ronda e nunca revela causas", () => {
  const g = game();
  advance(g, { targets: [id(g, 3)] });
  assert.deepEqual(view(g, g.players[4].token).announcedDeaths, []);
  advance(g);
  assert.deepEqual(view(g, g.players[4].token).announcedDeaths, [
    { id: id(g, 3), name: g.players[3].name },
  ]);
  assert.equal(view(g, g.players[4].token).endingDeaths, undefined);
  g.voted = true;
  action(g, "nextNight");
  assert.deepEqual(view(g, g.players[4].token).announcedDeaths, []);
});

test("final sem vencedores mantém a sequência votação e último disparo do Caçador", () => {
  const g = game([
    "lobeco",
    "lobeco",
    "cacador",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
    "aldeao",
  ]);
  g.players.forEach((p, i) => {
    p.alive = i === 0 || i === 2;
  });
  g.queue = [];
  g.phase = "vote";
  vote(g, id(g, 0), id(g, 2));
  closeVote(g);
  assert.notEqual(g.phase, "ended");
  assert.equal(view(g, g.players[0].token).endingDeaths, undefined);
  advance(g, { targets: [id(g, 0)] });
  assert.equal(g.phase, "ended");
  assert.equal(g.winner.team, "nenhuma");
  const ending = view(g, g.players[0].token).endingDeaths;
  assert.deepEqual(
    ending.map((p) => p.name),
    [g.players[2].name, g.players[0].name],
  );
  assert.deepEqual(
    ending.map((p) => p.causes[0].kind),
    ["aldeia", "cacador"],
  );
});
