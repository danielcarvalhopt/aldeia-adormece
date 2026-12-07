import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createGame,
  addPlayer,
  start,
  action,
  vote,
  closeVote,
  badgeVote,
  view,
  submitPower,
  packAction,
} from "../server/game.js";
import { gameExport } from "../src/history.js";
function fixture() {
  const g = createGame("111222", "Teste");
  for (let i = 0; i < 8; i++) addPlayer(g, `P${i}`);
  start(g);
  g.players.forEach((p, i) => {
    p.role = i < 2 ? "lobeco" : i === 2 ? "bruxa" : "aldeao";
    p.team = i < 2 ? "lobos" : "aldeia";
  });
  g.queue = [];
  g.phase = "day";
  return g;
}
const id = (g, i) => g.players[i].id;
const personal = (g, i) => view(g, g.players[i].token);
function elect(g, target = 2) {
  action(g, "openBadgeElection");
  const key = g.badgeElection.key;
  for (const p of g.players) badgeVote(g, p.id, key, id(g, target));
  action(g, "closeBadgeElection");
}
test("eleição exige todos os votos, impede avanço e regista alterações sem revelar identidades", () => {
  const g = fixture();
  action(g, "openBadgeElection");
  const key = g.badgeElection.key;
  assert.throws(() => action(g, "openVote"), /eleição/);
  assert.throws(() => action(g, "nextNight"), /eleição/);
  assert.throws(() => action(g, "technicalWin"), /eleição/);
  assert.throws(() => action(g, "badge", { id: id(g, 2) }), /eleita/);
  assert.throws(() => badgeVote(g, id(g, 0), "stale", id(g, 2)), /eleição/);
  assert.throws(() => badgeVote(g, id(g, 0), key, "missing"), /candidato/);
  badgeVote(g, id(g, 0), key, id(g, 3));
  badgeVote(g, id(g, 0), key, id(g, 2));
  assert.throws(() => action(g, "closeBadgeElection"), /todos/);
  assert.equal(personal(g, 0).badgeElection.myVote, id(g, 2));
  assert.equal(personal(g, 1).badgeElection.myVote, null);
  assert.equal(personal(g, 1).badgeElection.votes, undefined);
  assert.ok(personal(g, 1).players.every((p) => !p.role));
  for (const p of g.players.slice(1)) badgeVote(g, p.id, key, id(g, 2));
  action(g, "closeBadgeElection");
  assert.equal(g.badge, id(g, 2));
  assert.equal(g.badgeElection, null);
  assert.equal(g.decisions.filter((e) => e.kind === "badgeVote").length, 9);
  assert.equal(
    g.decisions.find((e) => e.kind === "badgeVote" && e.data.previous).data
      .previous,
    id(g, 3),
  );
  assert.throws(() => badgeVote(g, id(g, 0), key, id(g, 2)), /eleição/);
  assert.throws(() => action(g, "openBadgeElection"), /portador/);
});
test("empate eleitoral abre nova votação restrita com chave diferente e um voto por pessoa", () => {
  const g = fixture();
  action(g, "openBadgeElection");
  const key = g.badgeElection.key;
  g.players.forEach((p, i) => badgeVote(g, p.id, key, id(g, i < 4 ? 2 : 3)));
  action(g, "closeBadgeElection");
  assert.equal(g.badgeElection.ballot, 2);
  assert.notEqual(g.badgeElection.key, key);
  assert.deepEqual(
    new Set(g.badgeElection.candidates),
    new Set([id(g, 2), id(g, 3)]),
  );
  assert.throws(() => badgeVote(g, id(g, 1), key, id(g, 2)), /eleição/);
  assert.throws(
    () => badgeVote(g, id(g, 1), g.badgeElection.key, id(g, 4)),
    /candidato/,
  );
  for (const p of g.players) badgeVote(g, p.id, g.badgeElection.key, id(g, 3));
  action(g, "closeBadgeElection");
  assert.equal(g.badge, id(g, 3));
});
test("eleição suporta apenas procuração dos jogadores offline e cancelamento registado", () => {
  const g = fixture();
  g.players[0].offline = true;
  g.players[7].alive = false;
  action(g, "openBadgeElection");
  const key = g.badgeElection.key;
  assert.equal(view(g, g.host).badgeElection.voterCount, 7);
  assert.throws(() => badgeVote(g, id(g, 7), key, id(g, 2)), /vivos/);
  assert.throws(
    () => action(g, "manualBadgeVote", { id: id(g, 1), key, target: id(g, 2) }),
    /dispositivo/,
  );
  action(g, "manualBadgeVote", { id: id(g, 0), key, target: id(g, 2) });
  action(g, "cancelBadgeElection");
  assert.equal(g.badgeElection, null);
  assert.equal(g.decisions.at(-1).kind, "host:cancelBadgeElection");
});
test("desempate é privado ao portador, congela votos e sobrevive à serialização", () => {
  let g = fixture();
  elect(g, 7);
  action(g, "openVote");
  vote(g, id(g, 2), id(g, 0));
  vote(g, id(g, 3), id(g, 1));
  closeVote(g);
  assert.equal(personal(g, 7).myAction.id, "desempate");
  assert.equal(personal(g, 2).myAction, null);
  assert.throws(() => vote(g, id(g, 2), id(g, 1)), /fechados/);
  assert.throws(() => action(g, "closeVote", { target: id(g, 0) }), /Aguarda/);
  assert.throws(() => action(g, "advance"), /Aguarda/);
  let turn = personal(g, 7).myAction;
  assert.throws(
    () => submitPower(g, id(g, 2), { key: turn.key, targets: [id(g, 0)] }),
    /outra personagem/,
  );
  assert.throws(
    () => submitPower(g, id(g, 7), { key: turn.key, targets: [id(g, 4)] }),
    /inválida/,
  );
  assert.throws(
    () =>
      action(g, "manualPower", {
        id: id(g, 7),
        key: turn.key,
        targets: [id(g, 0)],
      }),
    /dispositivo/,
  );
  g = JSON.parse(JSON.stringify(g));
  assert.equal(personal(g, 7).myAction.key, turn.key);
  submitPower(g, id(g, 7), { key: turn.key, targets: [id(g, 0)] });
  assert.equal(g.players[0].alive, true);
  assert.equal(personal(g, 2).myAction, null);
  assert.throws(
    () => submitPower(g, id(g, 7), { key: turn.key, targets: [id(g, 0)] }),
    /confirmada/,
  );
  action(g, "advance");
  assert.equal(g.players[0].alive, false);
  assert.equal(g.tieBreak, null);
  assert.equal(
    g.events.find((e) => e.kind === "desempate").actors[0].id,
    id(g, 7),
  );
});
test("sucessão conserva autor eliminado e novo portador no histórico", () => {
  const g = fixture();
  g.players[2].alive = false;
  g.badge = id(g, 2);
  g.queue = ["sucessor"];
  const turn = personal(g, 2).myAction;
  submitPower(g, id(g, 2), { key: turn.key, targets: [id(g, 3)] });
  action(g, "advance");
  const e = g.events.find((e) => e.kind === "sucessor");
  assert.equal(e.actors[0].id, id(g, 2));
  assert.equal(e.targets[0].id, id(g, 3));
  assert.equal(g.badge, id(g, 3));
});
test("guardar poder, votos alterados e confirmações ficam registados sem gastar poderes", () => {
  const g = fixture();
  g.phase = "night";
  g.queue = ["veneno"];
  const turn = personal(g, 2).myAction;
  submitPower(g, id(g, 2), { key: turn.key, targets: [] });
  action(g, "advance");
  assert.equal(
    g.decisions.find((e) => e.kind === "powerChoice").data.skipped,
    true,
  );
  assert.equal(g.players[2].used.veneno, undefined);
  assert.equal(
    g.events.some((e) => e.kind === "veneno"),
    false,
  );
  g.phase = "night";
  g.queue = ["alcateia"];
  packAction(g, id(g, 0), "vote", { round: 1, target: id(g, 3) });
  packAction(g, id(g, 1), "vote", { round: 1, target: id(g, 3) });
  packAction(g, id(g, 0), "confirm", { round: 1, version: g.pack.version });
  packAction(g, id(g, 1), "vote", { round: 1, target: id(g, 4) });
  assert.equal(g.pack.confirmations.length, 0);
  assert.equal(g.decisions.filter((e) => e.kind === "packConfirm").length, 1);
  g.phase = "vote";
  g.queue = [];
  vote(g, id(g, 3), id(g, 0));
  vote(g, id(g, 3), id(g, 1));
  assert.equal(g.decisions.at(-1).data.previous, id(g, 0));
  assert.equal(personal(g, 3).decisionHistory, undefined);
  assert.equal(personal(g, 3).events, undefined);
  const count = g.decisions.length;
  assert.throws(() => vote(g, id(g, 3), "missing"), /receber votos/);
  assert.equal(g.decisions.length, count);
  g.phase = "ended";
  g.winner = { team: "aldeia", ids: [] };
  const exported = gameExport(view(g, g.host));
  assert.equal(exported.decisions.length, count);
  assert.equal(exported.complete, true);
  assert.ok(!JSON.stringify(exported).includes(g.host));
  assert.ok(
    g.players.every((p) => !JSON.stringify(exported).includes(p.token)),
  );
  assert.throws(() => gameExport(personal(g, 3)), /narrador/);
});
test("partidas antigas têm exportação explicitamente parcial", () => {
  const g = fixture();
  delete g.decisions;
  delete g.historyComplete;
  delete g.historyStartedAt;
  action(g, "note", { text: "SEGREDO_UNICO_NOTA" });
  g.phase = "ended";
  g.winner = { team: "aldeia", ids: [] };
  const exported = gameExport(view(g, g.host));
  assert.equal(exported.complete, false);
  assert.equal(exported.decisions.length, 1);
  assert.ok(!JSON.stringify(exported.decisions).includes("SEGREDO_UNICO_NOTA"));
});

test("nova partida limpa Insígnia, vencedor e decisões sem perder sessões dos jogadores", () => {
  const g = fixture();
  elect(g, 3);
  g.phase = "ended";
  g.winner = { team: "aldeia", ids: [id(g, 3)] };
  const token = g.players[3].token;
  const previousIds = g.decisions.map((e) => e.id);
  action(g, "reset");
  assert.equal(g.phase, "lobby");
  assert.equal(g.badge, undefined);
  assert.equal(g.winner, undefined);
  assert.equal(g.players[3].token, token);
  assert.equal(g.historyComplete, true);
  assert.ok(g.decisions.every((e) => !previousIds.includes(e.id)));
  action(g, "start");
  g.phase = "day";
  g.queue = [];
  action(g, "openBadgeElection");
  assert.ok(g.badgeElection);
});

test("presos não votam na eleição e não impedem o seu fecho", () => {
  const g = fixture();
  g.players[3].jailed = true;
  action(g, "openBadgeElection");
  const key = g.badgeElection.key;
  assert.equal(personal(g, 3).badgeElection.canVote, false);
  assert.equal(personal(g, 0).badgeElection.canVote, true);
  assert.equal(view(g, g.host).badgeElection.voterCount, 7);
  assert.throws(() => badgeVote(g, id(g, 3), key, id(g, 2)), /presos/);
  for (const p of g.players.filter((p) => !p.jailed))
    badgeVote(g, p.id, key, id(g, 2));
  assert.equal(view(g, g.host).badgeElection.ready, true);
  action(g, "closeBadgeElection");
  assert.equal(g.badge, id(g, 2));
  assert.equal(g.decisions.filter((e) => e.kind === "badgeVote").length, 7);
});
