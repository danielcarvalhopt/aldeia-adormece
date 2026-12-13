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
  const g = createGame("381217", "O segredo da Vidente");
  for (let i = 1; i <= 8; i++) addPlayer(g, "Pessoa " + i);
  configure(g, "avancada", ["vidente", ...others]);
  start(g);
  const player = (role) => g.players.find((p) => p.role === role);
  return {
    g,
    seer: player("vidente"),
    wolf: player("lobeco"),
    villager: player("aldeao"),
    player,
  };
}

function skipHunt(g) {
  const wolves = g.players.filter((p) => p.team === "lobos" && p.alive);
  for (const wolf of wolves)
    packAction(g, wolf.id, "vote", { target: "none", round: g.round });
  for (const wolf of wolves)
    packAction(g, wolf.id, "confirm", {
      version: g.pack.version,
      round: g.round,
    });
  action(g, "advance");
}

function choose(g, actor, target) {
  const { key } = view(g, actor.token).myAction;
  submitPower(g, actor.id, { key, targets: target ? [target.id] : [] });
}

test("a visão só chega ao concluir a chamada e só revela a equipa", () => {
  const { g, seer, wolf } = room();
  skipHunt(g);
  choose(g, seer, wolf);
  assert.ok(!("seerFeedback" in view(g, g.host)));
  assert.ok(!("visions" in view(g, seer.token).me));
  assert.deepEqual(seer.notes, []);
  const resumed = JSON.parse(JSON.stringify(g));
  action(resumed, "advance");
  const restored = JSON.parse(JSON.stringify(resumed));
  const vision = { round: 1, name: wolf.name, team: "lobos", noteIndex: 0 };
  const host = view(restored, restored.host);
  assert.deepEqual(host.seerFeedback, { ...vision, offline: false });
  assert.equal(host.feedbackFor, seer.name);
  assert.equal(host.feedback, wolf.name + " é Lobo.");
  for (const p of restored.players) {
    const state = view(restored, p.token);
    assert.ok(!("feedback" in state));
    assert.ok(!("seerFeedback" in state));
    assert.ok(state.players.every((q) => !("visions" in q) && !("notes" in q)));
    if (p.id === seer.id) {
      assert.deepEqual(state.me.visions, [vision]);
      assert.equal(state.me.notes[vision.noteIndex], host.feedback);
    } else {
      assert.ok(!("visions" in state.me));
      assert.ok(!state.me.notes.includes(host.feedback));
    }
  }
});

test("passar não cria visão, a noite seguinte preserva o histórico e reiniciar apaga-o", () => {
  const { g, seer, villager } = room();
  skipHunt(g);
  seer.notes.push("Nota anterior.");
  choose(g, seer, villager);
  action(g, "advance");
  assert.equal(view(g, g.host).feedback, villager.name + " é Aldeão.");
  action(g, "openVote");
  action(g, "closeVote");
  action(g, "nextNight");
  assert.ok(!("seerFeedback" in view(g, g.host)));
  skipHunt(g);
  choose(g, seer);
  action(g, "advance");
  assert.ok(!("seerFeedback" in view(g, g.host)));
  assert.deepEqual(view(g, seer.token).me.visions, [
    { round: 1, name: villager.name, team: "aldeia", noteIndex: 1 },
  ]);
  action(g, "reset");
  assert.ok(!("visions" in view(g, seer.token).me));
  assert.ok(!("seerFeedback" in view(g, g.host)));
});

test("a resposta da Vidente sem telemóvel não se confunde com a da Raposa", () => {
  const { g, player, seer, wolf } = room("raposa");
  seer.offline = true;
  skipHunt(g);
  action(g, "manualPower", {
    id: seer.id,
    key: view(g, g.host).powerTurn.key,
    targets: [wolf.id],
  });
  action(g, "advance");
  assert.equal(view(g, g.host).seerFeedback.offline, true);
  const fox = player("raposa");
  choose(g, fox, wolf);
  action(g, "advance");
  assert.ok(!("seerFeedback" in view(g, g.host)));
  assert.equal(view(g, g.host).feedback, "Há pelo menos um Lobo nesse trio.");
  assert.ok(!("visions" in view(g, fox.token).me));
  assert.equal(view(g, seer.token).me.visions.length, 1);
});

test("a Herdeira recebe as visões anteriores sem partilhar as novas com a Vidente eliminada", () => {
  const { g, player, seer, wolf, villager } = room("herdeira");
  const heir = player("herdeira");
  skipHunt(g);
  choose(g, seer, wolf);
  action(g, "advance");
  action(g, "openVote");
  vote(g, heir.id, seer.id);
  action(g, "closeVote");
  submitPower(g, heir.id, { key: view(g, heir.token).myAction.key, use: true });
  action(g, "advance");
  assert.equal(heir.role, "vidente");
  assert.deepEqual(heir.visions, seer.visions);
  action(g, "nextNight");
  skipHunt(g);
  choose(g, heir, villager);
  action(g, "advance");
  assert.equal(view(g, seer.token).me.visions.length, 1);
  assert.equal(view(g, seer.token).me.notes.length, 1);
  assert.deepEqual(view(g, heir.token).me.visions, [
    { round: 1, name: wolf.name, team: "lobos", noteIndex: 0 },
    { round: 2, name: villager.name, team: "aldeia", noteIndex: 1 },
  ]);
});
