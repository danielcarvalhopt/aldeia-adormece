export default function decide({
  me,
  round,
  kind,
  options,
  news,
  notes,
  debate = [],
  history = [],
  mate,
}) {
  const others = options.filter((p) => p !== me && p !== mate);
  const pool = others.length ? others : options.filter((p) => p !== me);
  const name = (p) => "P" + String(p).padStart(2, "0");
  const count = (p) => debate.filter((d) => d.target === p).length;
  const peak = Math.max(0, ...debate.map((d) => count(d.target)));
  const facts = (news + "\n" + notes).split(/[.!?\n]/);
  const last = history
    .filter((h) => h.kind === "vote" || h.kind === "runoff")
    .at(-1);
  const accused = count(me) > 0;
  let best = -Infinity,
    target = options[0],
    reason = "Que pistas temos para justificar este voto?";
  for (const p of pool) {
    const d = debate.find((x) => x.by === p);
    const evidence = (s) =>
      /investiguei|vi .*lobo|confirmei|vidente|revelei/i.test(s);
    const claims = debate.filter(
      (x) => x.target === p && evidence(x.reason),
    ).length;
    const pile =
      d && count(d.target) === peak && peak > 1 && !evidence(d.reason);
    const attack = d?.target === me;
    const repeats =
      d && /maioria|consenso|acompanho|sigo|mais votado/i.test(d.reason);
    const mentioned = facts.filter(
      (s) => s.includes(name(p)) && /vot|suspeit|acus/i.test(s),
    ).length;
    const score =
      claims * 4 +
      (attack ? 2 : 0) +
      (pile ? 2 : 0) +
      (repeats ? 1 : 0) +
      Math.min(2, mentioned) * 0.5 +
      (last?.target === p && (mentioned || count(p)) ? 0.6 : 0) +
      Math.min(count(p), 2) * 0.2 +
      Math.random() * 0.15;
    if (score <= best) continue;
    best = score;
    target = p;
    reason = attack
      ? "Sou aldeão. " +
        name(p) +
        ", que facto sustenta a tua acusação contra mim?"
      : claims
        ? "Há um testemunho sobre " + name(p) + ". Alguém consegue confirmá-lo?"
        : pile
          ? name(p) +
            ", por que escolheste " +
            name(d.target) +
            "? Quero ouvir algo além da contagem."
          : accused
            ? "Sou aldeão. Contar acusações não prova nada. " +
              name(p) +
              ", que viste tu?"
            : repeats
              ? "Seguir a maioria é fácil. " +
                name(p) +
                ", qual é a tua própria pista?"
              : mentioned
                ? "Voltemos a " +
                  name(p) +
                  ". O que explica os votos anteriores?"
                : name(p) +
                  ", se a maioria estiver enganada, de quem desconfias e porquê?";
  }
  return { target, reason };
}
