// Inputs are the player's own UI and statements a person at the table could hear.
export function readVisions(text, history) {
  const inspected = new Set(
    history.filter((h) => h.kind === "seer").map((h) => h.target),
  );
  const facts = new Map();
  for (const m of text.matchAll(
    /\bP(\d+)\b[^\n.]*?\s+é\s+(Lobo|Aldeão)\b/giu,
  )) {
    const id = Number(m[1]);
    if (inspected.has(id)) facts.set(id, m[2].toLowerCase() === "lobo");
  }
  return facts;
}
const label = (n) => "P" + String(n).padStart(2, "0");
const count = (rows, id) => rows.filter((d) => d.target === id).length;
const valid = (ids, m) =>
  ids.filter((n) => n !== m.me && n !== m.mate && !m.team.includes(n));
export function evidence(m, id) {
  let score = 0;
  for (const day of m.past) {
    if (
      Object.values(m.revealed).includes("Vidente") &&
      day.some((a) => a.by === id && a.claim)
    )
      score += 4;
    for (const a of day) {
      if (a.by === id && Object.hasOwn(m.revealed, a.target)) {
        const wolf = m.revealed[a.target] === "Lobeco";
        score += a.claim ? (wolf ? -3 : 5) : wolf ? -0.85 : 0.25;
      }
      if (a.target === id && m.revealed[a.by] === "Lobeco") score -= 0.45;
    }
  }
  return Math.max(-4, Math.min(7, score));
}
// The same rotated profile carries these preferences across seats.
export function traits(m) {
  const p = m.profile ?? m.me;
  return {
    autonomy: 0.7 + ((p * 7) % 13) / 5,
    trust: 0.25 + ((p * 11) % 17) / 12,
    skepticism: ((p * 3) % 11) / 10,
    pressure: 0.22 + (p % 4) * 0.08,
    witch: ["prudente", "equilibrada", "ousada"][p % 3],
  };
}
export function credibility(m, speaker) {
  const { skepticism } = traits(m);
  const affinity = (((m.me * 13 + speaker * 7) % 11) - 5) / 25;
  return Math.max(
    0,
    Math.min(
      1.7,
      1 + affinity - evidence(m, speaker) * (0.23 + skepticism * 0.15),
    ),
  );
}
// Public replies. Never transmit private visions, team membership or the partner.
export function rebut(m, proposals, defences) {
  const claims = proposals.filter((a) => a.claim);
  const rival =
    (traits(m).skepticism >= 0.6 ||
      claims.some((a) => a.by === m.me || a.target === m.me)) &&
    claims.find(
      (a) =>
        a.by !== m.me &&
        claims.some((b) => b.by !== a.by && b.target !== a.target),
    );
  const defence = defences.find((d) => d.target === m.me && d.challenge);
  const exposed = claims.find((a) => a.by !== m.me && evidence(m, a.by) > 1);
  const target = exposed?.by ?? rival?.by ?? defence?.by;
  if (!target) return;
  const type = exposed ? "record" : rival ? "conflict" : "reply";
  return {
    by: m.me,
    target,
    type,
    reason: exposed
      ? "A tua denúncia anterior foi contrariada pelas cartas."
      : rival
        ? "Há duas pessoas a reclamar a mesma carta. Que prova tens?"
        : "Uma suspeita errada não prova que sou Lobo. Que outra pista tens?",
  };
}
function sacrifice(m, options, debate) {
  if (!["reconsider", "vote", "runoff"].includes(m.kind)) return;
  const others = debate.filter((a) => !m.team.includes(a.by));
  return options
    .filter((id) => id !== m.me && id !== m.mate && m.team.includes(id))
    .sort((a, b) => count(others, b) - count(others, a))
    .find(
      (id) =>
        count(others, id) >= Math.max(2, others.length * traits(m).pressure) ||
        (m.mate &&
          !m.team.includes(m.mate) &&
          count(others, m.mate) > 0 &&
          count(others, id) > 0),
    );
}

export function rank(m, options, debate = [], defences = [], base) {
  const facts = readVisions(m.notes, m.history);
  let pool = valid(options, m);
  if (!pool.length) pool = options.filter((n) => n !== m.me);
  if (!pool.length) pool = options;
  return pool
    .map((id) => {
      const t = traits(m);
      const independent = ((m.me * 31 + id * 17 + m.me * id * 7) % 29) / 29;
      let score =
        evidence(m, id) * (0.55 + t.skepticism) +
        t.autonomy * ((base === id ? 1 : 0) + independent * 0.7);
      let support = 0;
      for (const a of debate.filter((a) => a.target === id && a.by !== m.me)) {
        const trust =
          facts.get(a.by) === true
            ? 0
            : facts.get(a.by) === false
              ? 1.6
              : credibility(m, a.by);
        if (a.claim && !Object.values(m.revealed).includes("Vidente")) {
          const disputed = m.replies?.some(
            (r) => r.target === a.by && r.type === "conflict",
          );
          score += trust * t.trust * (disputed ? 1.25 : 2.8);
        } else support += trust;
      }
      score += Math.min(1.6, Math.sqrt(support) * 0.46) * t.trust;
      const objections = (m.replies || []).filter(
        (r) => r.target === id && r.by !== m.me,
      );
      if (objections.length)
        score +=
          t.skepticism *
          Math.max(
            ...objections.map(
              (r) => credibility(m, r.by) * (r.type === "record" ? 1.5 : 0.45),
            ),
          );
      if (
        m.mate &&
        debate.some(
          (a) => a.by === id && (a.target === m.mate || a.target === m.me),
        )
      )
        score += 3.8;
      const own = debate.find((d) => d.by === id);
      if (own && facts.get(own.target) === false) score += 1.8;
      if (own && own.claim && own.target === m.me && !m.team.length) score += 4;
      if (defences.some((d) => d.by === id && d.alibi)) score -= 0.8;
      if (defences.some((d) => d.target === id && d.challenge)) score += 0.9;
      if (facts.has(id)) score += facts.get(id) ? 1000 : -1000;
      return { id, score };
    })
    .sort((a, b) => b.score - a.score);
}
// This local assessment stays in the test log. Only the spoken claim enters debate.
export function assessBluff(m, target) {
  const { team, me, mate, debate, round } = m;
  const external = debate.filter((a) => !team.includes(a.by));
  const self = count(external, me);
  const pressure = Math.max(0, ...team.map((n) => count(external, n)));
  const support = count(external, target);
  const counter = external.some((a) => a.claim && team.includes(a.target));
  const decide = (reason, claim = false) => ({
    reason,
    claim,
    self,
    pressure,
    support,
    counter,
  });
  if (!team.includes(me) || team[0] !== me) return decide("notSpeaker");
  if (Object.values(m.revealed).includes("Vidente")) return decide("revealed");
  if (team.includes(target) || target === mate) return decide("protected");
  if (m.past.some((day) => day.some((a) => a.by === me && a.claim)))
    return decide("alreadyClaimed");
  if (evidence(m, me) > 1) return decide("lowTrust");
  if (counter) return decide("counter", true);
  if (self >= 2 || (self && support && traits(m).skepticism < 0.6))
    return decide("self", true);
  if (pressure >= 2 && support >= 1 && pressure > support)
    return decide("rescue", true);
  if (
    round > 1 &&
    team.length >= m.options.length / 2 &&
    support === 1 &&
    pressure > 0
  )
    return decide("late", true);
  return decide("wait");
}
export function choose(input, profile, audit) {
  const { me, options, kind, debate, defences = [], history, team } = input;
  const facts = readVisions(input.notes, history);
  const pool = valid(options, input);
  const eligible = pool.length ? pool : options;
  if (kind === "seer") {
    const unseen = eligible.filter(
      (n) =>
        !facts.has(n) &&
        !history.some((h) => h.kind === "seer" && h.target === n),
    );
    const candidates = unseen.length ? unseen : eligible;
    const best = rank(
      input,
      candidates,
      debate,
      [],
      profile({ ...input, options: candidates }).target,
    )[0];
    return {
      target: best.id,
      reason: "Investigar uma suspeita sem confirmação.",
    };
  }
  const sacrificeId = sacrifice(input, options, debate);
  if (sacrificeId)
    return { target: sacrificeId, reason: "Sacrifico um aliado sob pressão." };
  const day = ["propose", "reconsider", "vote", "runoff"].includes(kind);
  const base = profile({
    ...input,
    options: eligible,
    debate: day && traits(input).autonomy > 1.5 ? [] : debate,
  });
  if (kind === "wolf" || kind === "agree") return base;
  const best = rank(input, options, debate, defences, base.target)[0];
  const target = best.id;
  const hit = facts.get(target) === true;
  if (kind === "propose") {
    // A wolf can claim a vision. Neither the role nor a truth flag travels with the claim.
    const assessment = team.length ? assessBluff(input, target) : null;
    if (assessment) audit?.(assessment, target);
    const bluff = assessment?.claim;
    if (hit || bluff)
      return {
        target,
        claim: true,
        reason: "Sou a Vidente. Investiguei " + label(target) + " e é Lobo.",
      };
  }
  let reason = hit
    ? "Resultado da minha investigação."
    : target === base.target
      ? base.reason
      : evidence(input, target) > 1
        ? "Acusações anteriores contrariadas pelas cartas reveladas."
        : debate.some((a) => a.target === target && a.claim)
          ? "Testemunho sobre uma investigação."
          : "Reavaliei as suspeitas e as defesas.";
  return { target, reason };
}
export function defend(m, proposals) {
  const against = proposals.filter((a) => a.target === m.me);
  const accuser = against.sort(
    (a, b) => evidence(m, b.by) - evidence(m, a.by),
  )[0];
  const alibi = m.past.some((day) =>
    day.some((a) => a.by === m.me && m.revealed[a.target] === "Lobeco"),
  );
  const challenge = !!accuser && evidence(m, accuser.by) > 1;
  return {
    by: m.me,
    target: accuser?.by,
    challenge,
    alibi,
    reason: alibi
      ? "Já acusei alguém que se revelou Lobo."
      : challenge
        ? "Quem me acusa já apontou inocentes."
        : "Que pista independente sustenta essa acusação?",
  };
}
export function potionDecision(m, options, kind, debate) {
  const style = traits(m).witch;
  if (kind === "heal") {
    if (
      style === "prudente" &&
      !m.past.length &&
      !options.some((n) => n === m.me || n === m.mate)
    )
      return { type: "save" };
    const target =
      options.find((n) => n === m.me || n === m.mate) ??
      options.find((n) => debate.some((d) => d.by === n && d.claim)) ??
      options[0];
    return target ? { type: "use", target } : { type: "save" };
  }
  const pool = valid(options, m)
    .filter((n) => !m.attacked?.includes(n))
    .filter((n) => !m.history.some((h) => h.kind === "heal" && h.target === n));
  if (!pool.length) return { type: "save" };
  const best = rank(m, pool, debate)[0];
  const threshold = { prudente: 4.5, equilibrada: 2.9, ousada: 1.75 }[style];
  return best.score >= threshold
    ? { type: "use", target: best.id }
    : { type: "save" };
}
