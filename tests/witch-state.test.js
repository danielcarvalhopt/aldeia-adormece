import { test } from "node:test";
import assert from "node:assert/strict";
import {
  action,
  addPlayer,
  configure,
  createGame,
  packAction,
  start,
  submitPower,
  view,
  vote,
} from "../server/game.js";

function room(...others) {
  const g = createGame("381219", "As duas poções");
  for (let i = 1; i <= 8; i++) addPlayer(g, "Pessoa " + i);
  configure(g, "avancada", ["bruxa", ...others]);
  start(g);
  const witch = g.players.find((p) => p.role === "bruxa");
  const villager = g.players.find((p) => p.role === "aldeao");
  return { g, witch, villager };
}

function hunt(g, target = "none") {
  const wolves = g.players.filter((p) => p.team === "lobos" && p.alive);
  for (const wolf of wolves)
    packAction(g, wolf.id, "vote", { target, round: g.round });
  for (const wolf of wolves)
    packAction(g, wolf.id, "confirm", {
      version: g.pack.version,
      round: g.round,
    });
  action(g, "advance");
}

function choose(g, p, ...targets) {
  const { key } = view(g, p.token).myAction;
  submitPower(g, p.id, { key, targets });
}

function check(g, witch, cura, veneno) {
  for (const token of [g.host, witch.token])
    assert.deepEqual(view(g, token).potions, { cura, veneno });
  for (const p of g.players) {
    if (p.id === witch.id) continue;
    const state = view(g, p.token);
    assert.ok(!("potions" in state));
    assert.ok(state.players.every((q) => !("used" in q)));
  }
}

test("só a Bruxa e o narrador veem as poções gastas, mesmo sem nova chamada privada", () => {
  const { g, witch, villager } = room();
  check(g, witch, false, false);
  hunt(g, witch.id);
  choose(g, witch, witch.id);
  // The receipt is already private. The effect awaits the narrator.
  check(g, witch, false, false);
  action(g, "advance");
  check(g, witch, true, false);
  const poison = view(g, witch.token).myAction;
  assert.equal(poison.healedName, witch.name);
  assert.equal(poison.cureUsed, true);
  choose(g, witch, villager.id);
  action(g, "advance");
  const restored = JSON.parse(JSON.stringify(g));
  action(restored, "openVote");
  action(restored, "closeVote");
  action(restored, "nextNight");
  hunt(restored);
  for (const id of ["cura", "veneno"]) {
    check(restored, witch, true, true);
    assert.equal(view(restored, g.host).step.id, id);
    assert.equal(view(restored, witch.token).myAction, null);
    action(restored, "advance");
  }
});

test("guardar ambas as poções sem vítimas mantém os frascos cheios até ao reinício", () => {
  const { g, witch } = room();
  hunt(g);
  assert.deepEqual(view(g, witch.token).myAction.targets, []);
  for (const id of ["cura", "veneno"]) {
    assert.equal(view(g, witch.token).myAction.id, id);
    choose(g, witch);
    action(g, "advance");
    check(g, witch, false, false);
  }
  action(g, "reset");
  for (const token of [g.host, witch.token])
    assert.ok(!("potions" in view(g, token)));
});

test("a Bruxa eliminada não descobre se a Herdeira gastou a poção herdada", () => {
  const { g, witch, villager } = room("herdeira");
  const heir = g.players.find((p) => p.role === "herdeira");
  hunt(g);
  choose(g, witch);
  action(g, "advance");
  choose(g, witch, villager.id);
  action(g, "advance");
  check(g, witch, false, true);
  action(g, "openVote");
  vote(g, heir.id, witch.id);
  action(g, "closeVote");
  submitPower(g, heir.id, { key: view(g, heir.token).myAction.key, use: true });
  action(g, "advance");
  action(g, "nextNight");
  hunt(g, heir.id);
  choose(g, heir, heir.id);
  action(g, "advance");
  assert.deepEqual(view(g, witch.token).potions, { cura: false, veneno: true });
  for (const token of [g.host, heir.token])
    assert.deepEqual(view(g, token).potions, { cura: true, veneno: true });
});
