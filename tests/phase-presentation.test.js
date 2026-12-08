import { test } from "node:test";
import assert from "node:assert/strict";
import { phasePresentation } from "../src/phase-presentation.js";

test("o aviso de amanhecer não se repete quando termina a votação", () => {
  assert.equal(
    phasePresentation({ phase: "day", round: 2 }).title,
    "A aldeia acorda.",
  );
  for (const state of [{ phase: "day", voted: true }, { phase: "verdict" }]) {
    const info = phasePresentation({ round: 2, ...state });
    assert.equal(info.key, "verdict");
    assert.equal(info.title, "A aldeia tomou a sua decisão.");
  }
  assert.equal(
    phasePresentation({ phase: "night", round: 3, voted: true }).key,
    "night",
  );
});

test("desempate tem anúncio próprio; sala de espera não anuncia fases", () => {
  assert.equal(
    phasePresentation({ phase: "vote", runoff: true }).key,
    "runoff",
  );
  assert.equal(phasePresentation({ phase: "vote", runoff: false }).key, "vote");
  assert.equal(phasePresentation({ phase: "ended" }).key, "ended");
  assert.equal(phasePresentation({ phase: "lobby" }), null);
  assert.equal(phasePresentation(null), null);
});
