import { test } from "node:test";
import assert from "node:assert/strict";
import {
  choose,
  readVisions,
  defend,
  evidence,
  potionDecision,
} from "./ui/agents/strategy.mjs";
import profile6 from "./ui/agents/profiles/p6.mjs";
const memory = () => ({
  me: 16,
  kind: "vote",
  options: [3, 7, 10],
  round: 8,
  mate: 0,
  team: [],
  past: [],
  revealed: {},
  history: [],
  debate: [],
  notes: "",
  news: "",
});
test("Visões só aceitam identificadores investigados e distinguem P03 de P13", () => {
  const facts = readVisions(
    "P13 Eva é Lobo.\nP03 Cátia é Aldeão.\nP07 Gabi é Lobo.",
    [3, 7].map((target) => ({ kind: "seer", target })),
  );
  assert.deepEqual(
    [...facts],
    [
      [3, false],
      [7, true],
    ],
  );
});
test("Rita usa a identificação de Gabi na proposta, resposta, voto e desempate mesmo com o perfil 6", () => {
  const m = memory();
  m.history = [{ kind: "seer", target: 7 }];
  m.notes = "P07 Gabi é Lobo.";
  m.debate = [{ by: 3, target: 10, claim: true, reason: "Sou a Vidente." }];
  for (const kind of ["propose", "reconsider", "vote", "runoff"]) {
    const a = choose({ ...m, kind }, profile6);
    assert.equal(a.target, 7);
    if (kind === "propose") assert(a.claim);
  }
  assert.equal(choose({ ...m, kind: "seer" }, profile6).target !== 7, true);
});
test("Um falso testemunho é público, sem acesso ao estatuto privado da fonte", () => {
  const m = {
    ...memory(),
    kind: "propose",
    round: 1,
    debate: [{ by: 11, target: 16, claim: true }],
    team: [16, 3],
  };
  const a = choose(m, () => ({ target: 7, reason: "teste" }));
  assert(a.claim);
  assert(!m.team.includes(a.target));
  assert.deepEqual(Object.keys(a).sort(), ["claim", "reason", "target"]);
  assert.equal(readVisions(a.reason, []).size, 0);
});
test("A carta revelada desmente o acusador e pesa na defesa e na escolha do Caçador", () => {
  const m = memory();
  m.past = [[{ by: 7, target: 3, claim: true }]];
  assert.equal(evidence(m, 7), 0);
  m.revealed[3] = "Aldeão";
  assert(defend(m, [{ by: 7, target: 16 }]).challenge);
  assert.equal(
    choose({ ...m, kind: "hunter" }, () => ({ target: 10 })).target,
    7,
  );
});
test("A Bruxa pondera os indícios sem depender da partida e evita o par e a pessoa curada", () => {
  const m = { ...memory(), profile: 2 };
  assert.deepEqual(potionDecision(m, [16], "heal", []), {
    type: "use",
    target: 16,
  });
  const claims = [{ by: 10, target: 3, claim: true }];
  assert.deepEqual(potionDecision(m, [3, 7], "poison", claims), {
    type: "use",
    target: 3,
  });
  m.mate = 3;
  assert.deepEqual(potionDecision(m, [3, 7], "poison", claims), {
    type: "save",
  });
  m.mate = 0;
  m.history = [{ kind: "heal", target: 3 }];
  assert.deepEqual(potionDecision(m, [3, 7], "poison", claims), {
    type: "save",
  });
});
test("Depois da revelação da Vidente, um Lobo não reclama a carta e perde credibilidade se a reclamou", () => {
  const m = {
    ...memory(),
    kind: "propose",
    round: 1,
    team: [16, 3],
    revealed: { 12: "Vidente" },
  };
  assert(!choose(m, () => ({ target: 7 })).claim);
  m.past = [[{ by: 7, claim: true, target: 3 }]];
  assert(evidence(m, 7) > 0);
});

import { traits, credibility, rebut, rank } from "./ui/agents/strategy.mjs";
test("O mesmo testemunho convence perfis diferentes em graus diferentes", () => {
  const m = memory(),
    claim = [{ by: 10, target: 3, claim: true }];
  const pick = (profile) => rank({ ...m, profile }, [3, 7], claim, [], 7)[0].id;
  assert.equal(
    new Set(Array.from({ length: 25 }, (_, i) => pick(i + 1))).size,
    2,
  );
});
test("A confiança depende de quem ouve e de cartas entretanto reveladas", () => {
  const m = memory();
  const prior = credibility(m, 7);
  assert.notEqual(prior, credibility({ ...m, me: 17 }, 7));
  m.past = [[{ by: 7, target: 3, claim: true }]];
  assert.equal(credibility(m, 7), prior);
  m.revealed[3] = "Aldeão";
  assert(credibility(m, 7) < prior);
});
test("O Lobo só sacrifica o aliado sob pressão e protege sempre o par quando há alternativa", () => {
  const m = { ...memory(), team: [16, 7], debate: [{ by: 1, target: 7 }] };
  const pick = () => choose(m, () => ({ target: 3 })).target;
  assert.notEqual(pick(), 7);
  m.debate.push({ by: 2, target: 7 });
  assert.equal(pick(), 7);
  m.mate = 7;
  assert.notEqual(pick(), 7);
});
test("A Bruxa prudente espera e a ousada age, ambas evitam repetir o ataque conhecido", () => {
  const m = { ...memory(), profile: 6 },
    a = { ...m, profile: 2 };
  const debate = [{ by: 10, target: 3, claim: true }];
  for (const kind of ["heal", "poison"]) {
    assert.equal(potionDecision(m, [3], kind, debate).type, "save");
    assert.equal(potionDecision(a, [3], kind, debate).type, "use");
  }
  assert.equal(
    potionDecision({ ...a, attacked: [3] }, [3], "poison", debate).type,
    "save",
  );
  assert.equal(
    new Set([1, 2, 3].map((profile) => traits({ profile }).witch)).size,
    3,
  );
});
test("Ameaçar o par aumenta a suspeita e justifica desviar votos de um casal misto", () => {
  const m = {
    ...memory(),
    team: [16, 7],
    mate: 10,
    debate: [
      { by: 3, target: 10 },
      { by: 1, target: 7 },
    ],
  };
  assert(rank(m, [3], m.debate)[0].score > rank(m, [3])[0].score);
  assert.equal(choose(m, () => ({ target: 3 })).target, 7);
});
test("A contestação de testemunhos incompatíveis reduz o peso da denúncia sem revelar dados privados", () => {
  const m = memory(),
    claims = [
      { by: 16, target: 7, claim: true },
      { by: 10, target: 3, claim: true },
    ];
  const reply = rebut(m, claims, []);
  assert.equal(reply.type, "conflict");
  assert.equal(reply.target, 10);
  assert.equal(rebut(m, claims.slice(0, 1), []), undefined);
  assert(
    rank({ ...m, replies: [reply] }, [3], claims)[0].score <
      rank(m, [3], claims)[0].score,
  );
});

import { assessBluff } from "./ui/agents/strategy.mjs";
const speaker = (debate = []) => ({
  ...memory(),
  kind: "propose",
  team: [16, 3],
  round: 1,
  debate,
});
const challenge = { by: 12, target: 3, claim: true };
test("Sem pressão, o primeiro Lobo apresenta uma suspeita normal mesmo no primeiro dia", () => {
  const audit = [];
  const a = choose(
    speaker(),
    () => ({ target: 7, reason: "Suspeita" }),
    (x) => audit.push(x),
  );
  assert.equal(a.claim, undefined);
  assert.equal(audit[0].reason, "wait");
  assert(!("pressure" in a));
});
test("A alcateia só apresenta uma falsa visão para responder a uma ameaça concreta", () => {
  const m = speaker([challenge]);
  assert.equal(assessBluff(m, 7).reason, "counter");
  assert(assessBluff(m, 7).claim);
  assert(!assessBluff({ ...m, me: 3 }, 7).claim);
  assert(!assessBluff({ ...m, revealed: { 12: "Vidente" } }, 7).claim);
  assert(!assessBluff({ ...m, mate: 7 }, 7).claim);
  assert(!assessBluff(m, 3).claim);
  assert(
    !assessBluff({ ...m, past: [[{ by: 16, target: 10, claim: true }]] }, 7)
      .claim,
  );
  assert(
    !assessBluff(
      {
        ...m,
        past: Array(5).fill([{ by: 16, target: 10 }]),
        revealed: { 10: "Aldeão" },
      },
      7,
    ).claim,
  );
});
test("Distingue autodefesa, proteção de um aliado e apoio criado pelos próprios Lobos", () => {
  const self = [
    { by: 8, target: 16 },
    { by: 9, target: 16 },
  ];
  const ally = self.map((a) => ({ ...a, target: 3 }));
  assert.equal(assessBluff(speaker(self), 7).reason, "self");
  assert.equal(assessBluff(speaker(ally), 7).reason, "wait");
  assert.equal(
    assessBluff(speaker([...ally, { by: 3, target: 7 }]), 7).reason,
    "wait",
  );
  assert.equal(
    assessBluff(speaker([...ally, { by: 5, target: 7 }]), 7).reason,
    "rescue",
  );
});
test("Uma mesa curta permite o bluff de fim de jogo apenas depois do primeiro dia", () => {
  const m = speaker([
    { by: 8, target: 3 },
    { by: 7, target: 10 },
  ]);
  assert(!assessBluff(m, 10).claim);
  assert.equal(assessBluff({ ...m, round: 4 }, 10).reason, "late");
  assert(!assessBluff({ ...m, round: 4, options: [3, 7, 8, 9, 10] }, 10).claim);
});
