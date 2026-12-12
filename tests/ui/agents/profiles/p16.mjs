export default function decide({
  me,
  round,
  kind,
  options,
  news = "",
  notes = "",
  debate = [],
  history = [],
  pack = [],
  mate,
  team = [],
}) {
  const night = kind === "wolf" || kind === "agree";
  const safe = options.filter(
    (n) => n && n !== me && n !== mate && !team.includes(n),
  );
  const pool = safe.length ? safe : options;
  const label = (n) => "P" + String(n).padStart(2, "0");
  const last = history
    .filter((h) => h.kind === "propose" && h.round === round)
    .at(-1);
  const lines = (news + "\n" + notes).split("\n");
  const scores = pool.map((n) => {
    const incoming = debate.filter((d) => d.target === n && d.by !== me);
    const claims = debate.filter((d) => d.by === n);
    const threat = claims.some(
      (d) => team.includes(d.target) || d.target === me,
    );
    const spotted = lines.some(
      (l) => l.includes(label(n)) && /vidente|investigou|revelou/i.test(l),
    );
    const count = pack.filter((d) => d.target === n && d.by !== me).length;
    const saved = history.some((h) => h.kind === "agree" && h.target === n);
    const focus = lines.filter((l) => l.includes(label(n))).length;
    const reciprocal = claims.some((d) =>
      incoming.some((i) => i.by === d.target),
    );
    const score = night
      ? count * 12 +
        4 * threat +
        3 * spotted +
        focus * 0.2 -
        incoming.length -
        2 * saved
      : incoming.length * 2 +
        1.5 * reciprocal +
        Number(last?.target === n) +
        focus * 0.25 -
        2 * spotted;
    return { n, score, incoming, reciprocal, count, threat, spotted };
  });
  const best = scores.filter(
    (s) => s.score === Math.max(...scores.map((t) => t.score)),
  );
  const pick = best[Math.floor(Math.random() * best.length)];
  const reason = night
    ? pick.count
      ? "Apoio a escolha comum para fechar a noite."
      : pick.threat
        ? "Está a identificar o nosso grupo."
        : pick.spotted
          ? "Pode ter informação decisiva."
          : "Sem pistas fortes, proponho um alvo elegível para discussão."
    : pick.reciprocal
      ? "Quero perceber quem iniciou esta troca de acusações."
      : pick.incoming.length > 1
        ? "Há várias suspeitas sobre a mesma pessoa. Quero ouvir a defesa."
        : pick.incoming.length
          ? "Quero ouvir a resposta à acusação antes de tirar conclusões."
          : last?.target === pick.n
            ? "Mantenho a proposta por falta de novos indícios."
            : "É uma hipótese provisória. Quem investigarias e porquê?";
  return { target: pick.n, reason };
}
