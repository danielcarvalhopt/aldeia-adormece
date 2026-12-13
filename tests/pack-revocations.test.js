import { test } from "node:test";
import assert from "node:assert/strict";
import {
  action,
  addPlayer,
  configure,
  createGame,
  packAction,
  start,
  view,
} from "../server/game.js";

function room() {
  const g = createGame("123456", "Alcateia");
  for (let i = 1; i <= 12; i++) addPlayer(g, "Pessoa " + i);
  configure(g, "normal", []);
  start(g);
  const wolves = g.players.filter((p) => p.team === "lobos");
  const villagers = g.players.filter((p) => p.team === "aldeia");
  return { g, wolves, villagers };
}
const vote = (g, wolf, target) =>
  packAction(g, wolf.id, "vote", { round: g.round, target });
const confirm = (g, wolf, version = g.pack.version) =>
  packAction(g, wolf.id, "confirm", { round: g.round, version });

test("só a alcateia viva e o narrador veem quantas confirmações foram anuladas", () => {
  const { g, wolves, villagers } = room();
  const [a, b, c] = wolves;
  for (const wolf of wolves) vote(g, wolf, villagers[0].id);
  confirm(g, a);
  confirm(g, b);
  vote(g, a, villagers[0].id);
  assert.equal(g.pack.confirmations.length, 2);
  assert.equal(g.pack.revokedCount, 0);

  vote(g, c, villagers[1].id);
  for (const token of [g.host, a.token, b.token, c.token]) {
    const { pack } = view(g, token);
    assert.equal(pack.revokedCount, 2);
    assert.equal(pack.consensus, false);
    assert.deepEqual(pack.confirmations, []);
  }
  b.alive = false;
  for (const p of [b, ...villagers]) {
    const state = view(g, p.token);
    assert.ok(!("pack" in state));
    assert.ok(!JSON.stringify(state).includes("revokedCount"));
  }
});

test("o aviso sobrevive à reconexão e a novos votos divididos até haver outro consenso", () => {
  const { g, wolves, villagers } = room();
  const [a, b, c] = wolves;
  for (const wolf of wolves) vote(g, wolf, "none");
  const oldVersion = g.pack.version;
  confirm(g, a);
  vote(g, b, villagers[0].id);
  const restored = JSON.parse(JSON.stringify(g));
  assert.equal(view(restored, a.token).pack.revokedCount, 1);
  vote(restored, c, villagers[1].id);
  vote(restored, b, "none");
  assert.equal(view(restored, g.host).pack.revokedCount, 1);
  assert.throws(() => confirm(restored, a), /mesmo alvo/);

  vote(restored, c, "none");
  assert.equal(view(restored, a.token).pack.revokedCount, 0);
  assert.throws(() => confirm(restored, a, oldVersion), /mudou/);
  assert.deepEqual(restored.pack.confirmations, []);
  for (const wolf of wolves) confirm(restored, wolf);
  assert.equal(restored.pack.locked, true);
  assert.equal(restored.pack.target, "none");
  action(restored, "advance");
  assert.ok(restored.players.every((p) => p.alive));
  assert.ok(!("pack" in view(restored, a.token)));
  action(restored, "openVote");
  action(restored, "closeVote");
  action(restored, "nextNight");
  assert.equal(view(restored, a.token).pack.revokedCount, 0);
  assert.deepEqual(restored.pack.votes, {});
});

test("salas anteriores e votos manuais mantêm o aviso consistente", () => {
  const { g, wolves, villagers } = room();
  delete g.pack.revokedCount;
  assert.equal(view(g, g.host).pack.revokedCount, 0);
  const [a, b, c] = wolves;
  vote(g, a, villagers[0].id);
  vote(g, b, villagers[1].id);
  vote(g, c, villagers[0].id);
  assert.equal(view(g, a.token).pack.revokedCount, 0);
  vote(g, b, villagers[0].id);
  confirm(g, a);
  c.offline = true;
  action(g, "manualPackVote", { id: c.id, round: g.round, target: "none" });
  assert.equal(view(g, b.token).pack.revokedCount, 1);
  vote(g, a, "none");
  vote(g, b, "none");
  assert.equal(view(g, g.host).pack.revokedCount, 0);
});
