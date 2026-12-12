import test from "node:test";
import assert from "node:assert/strict";
import { voteSummary } from "../src/vote-summary.js";
import { witchAction, checkPotion } from "./ui/witch.mjs";

test("Bruxa guarda sem um alvo fictício na lista e recusa envenenar o primeiro jogador", () => {
  const options = [2, 4, 7],
    names = { 2: "Bento", 4: "Diogo", 7: "Gabi" };
  for (const kind of ["heal", "poison"]) {
    const action = witchAction({ kind, me: 6, round: 1, options });
    assert.deepEqual(action, { type: "save" });
    checkPotion(action, names, options, "Guardar a poção");
    assert.throws(() => checkPotion(action, names, options, "Bento"));
    assert.throws(() =>
      checkPotion({ ...action, target: 2 }, names, options, "Guardar a poção"),
    );
    assert.throws(() =>
      witchAction({ kind, me: 6, round: 1, options, canSave: false }),
    );
  }
});
test("Bruxa confirma apenas o alvo escolhido e protege o par", () => {
  const options = [2, 4],
    names = { 2: "Bento", 4: "Diogo" };
  const use = witchAction({ kind: "poison", me: 6, options, suspect: 4 });
  checkPotion(use, names, options, "Diogo");
  assert.throws(() => checkPotion(use, names, options, "Bento"));
  assert.throws(() => checkPotion(use, names, [2], "Diogo"));
  assert.equal(
    witchAction({ kind: "poison", me: 6, mate: 4, options, suspect: 4 }).type,
    "save",
  );
  assert.equal(
    witchAction({ kind: "heal", me: 6, mate: 4, options }).target,
    4,
  );
  assert.equal(
    witchAction({ kind: "heal", me: 6, round: 2, options: [2] }).target,
    2,
  );
});
test("Narrador ordena pelo peso, indica empates e mantém lugares e elegibilidade", () => {
  const players = [1, 2, 3, 4, 5].map((id) => ({
    id,
    alive: id !== 4,
    immune: id === 5,
  }));
  assert.deepEqual(voteSummary(players, {}).top, []);
  const tally = { 1: 1, 2: 2, 3: 2, 4: 7, 5: 4 };
  const r = voteSummary(players, tally);
  assert.deepEqual(
    r.top.map((p) => p.id),
    [2, 3],
  );
  assert.equal(r.tied, 2);
  assert.equal(voteSummary(players, { ...tally, 1: 2 }).tied, 3);
  assert.deepEqual(
    r.candidates.map((p) => p.id),
    [1, 2, 3],
  );
  assert.equal(voteSummary(players, tally, [1, 3]).tied, 0);
  assert.deepEqual(
    voteSummary(players, tally, [1, 3]).top.map((p) => p.id),
    [3, 1],
  );
});
