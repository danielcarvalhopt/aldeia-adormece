import test from "node:test";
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
  vote,
  closeVote,
  stepDetails,
} from "../server/game.js";
import { phasePresentation } from "../src/phase-presentation.js";
test("complete legal game reaches last hunter shot, no winners and same-config replay", () => {
  const g = createGame("scenario", "Final encadeado");
  for (let i = 0; i < 9; i++) addPlayer(g, `Teste ${i}`).offline = true;
  configure(g, "normal", ["cacador", "vidente", "bruxa"]);
  start(g);
  const wolf = g.players.find((p) => p.role === "lobeco"),
    hunter = g.players.find((p) => p.role === "cacador");
  const targets = g.players.filter((p) => p !== wolf && p !== hunter);
  const expectedNames = g.players.map((p) => p.name);
  for (const target of targets) {
    while (g.phase === "night") {
      const step = stepDetails(g);
      if (step.id === "alcateia") {
        const wolves = g.players.filter((p) => p.alive && p.team === "lobos");
        for (const p of wolves)
          packAction(g, p.id, "vote", { round: g.round, target: "none" });
        for (const p of wolves)
          packAction(g, p.id, "confirm", {
            round: g.round,
            version: g.pack.version,
          });
      }
      advance(g, { targets: [] });
    }
    assert.equal(g.phase, "day");
    action(g, "openVote");
    for (const p of g.players.filter((p) => p.alive)) vote(g, p.id, target.id);
    closeVote(g);
    assert.equal(g.phase, "day");
    assert.ok(
      view(g, wolf.token).announcedDeaths.some((p) => p.id === target.id),
    );
    assert.notEqual(
      phasePresentation(view(g, wolf.token)).title,
      "A aldeia acorda.",
    );
    if (target !== targets.at(-1)) action(g, "nextNight");
  }
  assert.equal(g.players.filter((p) => p.alive).length, 2);
  action(g, "nextNight");
  while (g.phase === "night") {
    if (stepDetails(g).id === "alcateia") {
      packAction(g, wolf.id, "vote", { round: g.round, target: "none" });
      packAction(g, wolf.id, "confirm", {
        round: g.round,
        version: g.pack.version,
      });
    }
    advance(g, { targets: [] });
  }
  action(g, "openVote");
  vote(g, wolf.id, hunter.id);
  vote(g, hunter.id, hunter.id);
  closeVote(g);
  assert.notEqual(g.phase, "ended");
  assert.equal(view(g, wolf.token).endingDeaths, undefined);
  advance(g, { targets: [wolf.id] });
  assert.equal(g.phase, "ended");
  assert.equal(g.winner.team, "nenhuma");
  assert.deepEqual(
    view(g, wolf.token).endingDeaths.map((p) => p.name),
    [hunter.name, wolf.name],
  );
  assert.deepEqual(
    view(g, wolf.token).endingDeaths.map((p) => p.causes[0].kind),
    ["aldeia", "cacador"],
  );
  const sessions = g.players.map((p) => p.token);
  action(g, "reset");
  assert.equal(g.phase, "lobby");
  assert.equal(g.mode, "normal");
  assert.deepEqual(g.specials, ["cacador", "vidente", "bruxa"]);
  assert.deepEqual(
    g.players.map((p) => p.name),
    expectedNames,
  );
  assert.deepEqual(
    g.players.map((p) => p.token),
    sessions,
  );
  assert.ok(g.players.every((p) => !p.role));
});
