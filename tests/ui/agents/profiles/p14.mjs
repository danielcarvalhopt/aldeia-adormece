export default function decide({
  me,
  round,
  kind,
  options,
  news,
  notes,
  debate,
  history,
  pack,
  mate,
  team,
}) {
  const others = options.filter((n) => n !== me);
  const safe = others.filter((n) => n !== mate);
  const choices = safe.length ? safe : others.length ? others : options;
  const lines = (news + "\n" + notes).split(/[\n.!?]/);
  const tag = (n) => "P" + String(n).padStart(2, "0");
  const candidates = choices.map((target) => {
    const claims = debate.filter((d) => d.by === target);
    const incoming = debate.filter((d) => d.target === target && d.by !== me);
    const counters = claims.filter((d) =>
      incoming.some((a) => a.by === d.target),
    );
    const weak = claims.find((d) =>
      /sem pistas|ao acaso|aleatóri|palpite|intuiç|sem provas/i.test(d.reason),
    );
    const joined = claims.find(
      (d) => debate.filter((a) => a.target === d.target).length >= 3,
    );
    const record = lines.filter(
      (l) => l.includes(tag(target)) && (l.match(/P\d+/g) || []).length === 1,
    );
    const votes = record.filter((l) =>
      /recebeu \d+ votos|em risco|empatad/i.test(l),
    ).length;
    const prior = history.some(
      (h) =>
        h.round !== round && h.target === target && /vote|runoff/.test(h.kind),
    );
    const score =
      2 * counters.length +
      (weak ? 1 : 0) +
      (weak && joined ? 2 : 0) +
      Math.min(3, new Set(incoming.map((d) => d.by)).size) * 0.65 +
      votes +
      (prior && incoming.length ? 0.4 : 0);
    const reason = counters.length
      ? "Acusa " +
        tag(counters[0].target) +
        " e a acusação é recíproca. Quero perceber a origem do conflito."
      : weak && joined
        ? "Juntou-se a vários contra " +
          tag(joined.target) +
          " com pouca justificação."
        : weak
          ? "Acusou " + tag(weak.target) + " sem apresentar uma pista concreta."
          : votes
            ? "Já esteve sob pressão na votação. Quero ouvir a defesa."
            : incoming.length
              ? "Há " +
                incoming.length +
                " acusações de outros jogadores. Quero confrontar os argumentos."
              : kind === "propose"
                ? "Ainda sem indícios. Quem acusas e em que factos te baseias?"
                : "Não vejo indícios que distingam os candidatos. Voto com pouca confiança.";
    return { target, reason, score };
  });
  const best = candidates.filter(
    (c) => c.score === Math.max(...candidates.map((x) => x.score)),
  );
  const { target, reason } =
    best.find((c) =>
      history.some((h) => h.round === round && h.target === c.target),
    ) ?? best[Math.floor(Math.random() * best.length)];
  return { target, reason };
}
