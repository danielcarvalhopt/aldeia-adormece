import test from "node:test";
import assert from "node:assert/strict";
import {
  publicMemory,
  decisionSeed,
  seededDecision,
} from "./ui/agents/memory.mjs";
import { evidence, defend, assessBluff } from "./ui/agents/strategy.mjs";
const claim = { by: 1, target: 3, reason: "Visão", claim: true };
const position = { by: 1, target: 2, reason: "Revisão" };
test("A memória usa a última posição de cada pessoa, sem votos privados ou equipa", () => {
  const before = [
    { by: 2, target: 3 },
    { by: 1, target: 4 },
  ];
  const after = [
    { ...position, vote: 3, team: [2] },
    { by: 2, target: 4, reason: "Teste" },
  ];
  assert.deepEqual(publicMemory(before, after), [after[1], position]);
  assert.equal(before[1].target, 4);
  assert.throws(() => publicMemory(before, [position, position]));
  assert.throws(() => publicMemory(before, [position, { by: 4 }]));
});
test("A visão mantém o alvo original e não é duplicada se a posição não mudar", () => {
  assert.deepEqual(publicMemory([claim], [position]), [position, claim]);
  assert.deepEqual(publicMemory([claim], [{ ...position, target: 3 }]), [
    claim,
  ]);
  const m = {
    me: 1,
    team: [1, 2],
    past: [publicMemory([claim], [position])],
    revealed: { 2: "Lobeco", 3: "Aldeão" },
    debate: [],
    round: 3,
  };
  assert.equal(evidence(m, 1), 5 - 0.85);
  assert.equal(assessBluff(m, 4).reason, "alreadyClaimed");
});
test("A revisão pública dá o mesmo álibi a qualquer jogador depois da revelação", () => {
  const m = {
    me: 1,
    past: [publicMemory([{ by: 1, target: 5 }], [position])],
    revealed: {},
  };
  assert(!defend(m, []).alibi);
  m.revealed[2] = "Lobeco";
  for (const team of [[], [1, 2]]) assert(defend({ ...m, team }, []).alibi);
});
test("A aleatoriedade por decisão é repetível, independente da ordem e restaurada em caso de erro", () => {
  const seed = decisionSeed(2, 1, "vote1", 7, "propose"),
    next = decisionSeed(2, 1, "runoff1", 7, "propose");
  const draw = (s) =>
    seededDecision(s, () => Array.from({ length: 5 }, () => Math.random()));
  const original = Math.random,
    a = draw(seed);
  assert.notDeepEqual(draw(next), a);
  assert.deepEqual(draw(seed), a);
  assert.throws(() =>
    seededDecision(seed, () => {
      throw Error("teste");
    }),
  );
  assert.equal(Math.random, original);
});
