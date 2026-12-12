export default function decide({
  me,
  round,
  kind,
  options,
  news = "",
  notes = "",
  debate = [],
  history = [],
  mate,
}) {
  const others = options.filter((n) => n !== me && n !== mate && n > 0);
  const pool = others.length ? others : options;
  const lines = (news + "\n" + notes).split(/[\n.!?]/);
  const claims = debate.filter((d) => d.by !== me && d.by !== d.target);
  const scores = pool.map((n) => {
    const name = "P" + String(n).padStart(2, "0");
    const reports = lines.filter(
      (l) => l.includes(name) && l.match(/P\d+/g)?.length === 1,
    );
    const wolf = reports.some(
      (l) => /é (?:um )?lobo\b/i.test(l) && !/não|se |acho/i.test(l),
    );
    const clear = reports.some((l) => /não é (?:um )?lobo|é aldeão/i.test(l));
    const accusations = claims.filter((d) => d.target === n);
    const evidence = accusations.filter((d) =>
      /investiguei|vi que|confirmei|contradi|mudou.*voto/i.test(d.reason),
    );
    const own = claims.find((d) => d.by === n);
    const pressure =
      own &&
      claims.filter((d) => d.target === own.target).length >= 3 &&
      /maioria|consenso|acompanho/i.test(own.reason);
    const repeated = history.some(
      (h) => h.kind === "vote" && h.round !== round && h.target === n,
    );
    return {
      n,
      wolf,
      evidence,
      pressure,
      count: accusations.length,
      score:
        10 * wolf -
        10 * clear +
        2 * evidence.length +
        Math.min(3, accusations.length) * 0.55 +
        Number(!!pressure) -
        0.25 * repeated,
    };
  });
  const best = scores.filter(
    (s) => s.score === Math.max(...scores.map((t) => t.score)),
  );
  const pick = best[Math.floor(Math.random() * best.length)];
  const reason = pick.wolf
    ? "Há uma indicação de que é lobo. Peço que a confirmem."
    : pick.evidence.length
      ? "A acusação é concreta. Gostava de ouvir a resposta."
      : pick.pressure
        ? "Seguiu a maioria sem explicar a suspeita. Porquê?"
        : pick.count > 1
          ? "Há várias suspeitas coincidentes, embora isso por si só não prove nada."
          : pick.count
            ? "A suspeita merece ser discutida, mas ainda tenho dúvidas."
            : "Sem indícios que distingam os candidatos, a minha escolha é provisória.";
  return { target: pick.n, reason };
}
