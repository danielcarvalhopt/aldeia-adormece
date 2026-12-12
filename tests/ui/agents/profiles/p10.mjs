export default function decide({
  me,
  round,
  kind,
  options,
  news,
  notes,
  debate,
  history,
  mate,
}) {
  const name = (n) => "P" + String(n).padStart(2, "0");
  const result = (target, reason) => ({ target, reason });
  const save = 0;
  if (kind === "heal") {
    const victim = options.find((n) => n === me || (n === mate && mate));
    if (victim)
      return result(victim, "A perda seria demasiado arriscada. Uso a cura.");
    const attacked = options.filter(Boolean);
    if (
      attacked.length === 1 &&
      (round > 1 || history.some((h) => h.kind === "heal"))
    )
      return result(
        attacked[0],
        "Já guardei a cura. Agora posso evitar uma morte.",
      );
    return result(save, "Guardo a cura para uma noite mais crítica.");
  }
  const eligible = options.filter((n) => n && n !== mate && n !== me);
  if (!eligible.length) return result(save, "Não tenho outra escolha segura.");
  const healed = history
    .filter((h) => h.kind === "heal" && h.target)
    .map((h) => h.target);
  const prior = history
    .filter((h) => h.kind === "vote" || h.kind === "runoff")
    .at(-1);
  const facts = (news + "\n" + notes).split(/[.!?\n]/);
  const scores = eligible.map((n) => {
    const wolf = facts.some((s) =>
      new RegExp(name(n) + " (?:é|revelou-se) (?:um )?lobo\\b", "i").test(s),
    );
    const claims = debate.filter((d) => d.target === n && d.by !== me);
    const evidence = new Set(
      claims
        .filter((d) =>
          /contradi|mentiu|mudou|vi |investiguei|confirm/i.test(d.reason),
        )
        .map((d) => d.by),
    ).size;
    const accuses = debate.find((d) => d.by === n);
    const dubious =
      accuses && (healed.includes(accuses.target) || accuses.target === me);
    const score =
      (wolf ? 20 : 0) +
      (dubious ? 3 : 0) +
      2 * evidence +
      Math.min(2, claims.length) * 0.45 -
      (healed.includes(n) ? 8 : 0) -
      (prior?.target === n && !claims.length ? 1 : 0);
    return { n, score, wolf, evidence, dubious };
  });
  const best = scores.filter(
    (a) => a.score === Math.max(...scores.map((b) => b.score)),
  );
  const pick = best[Math.floor(Math.random() * best.length)];
  if (kind === "poison") {
    if (pick.wolf || (pick.evidence >= 3 && pick.dubious && pick.score > 8))
      return result(pick.n, "Os indícios convergem e justificam o veneno.");
    return result(save, "Sem confirmação suficiente, guardo o veneno.");
  }
  return result(
    pick.n,
    pick.wolf
      ? "Há uma indicação explícita contra este jogador."
      : pick.dubious
        ? "Queria perceber melhor o fundamento desta acusação."
        : pick.evidence
          ? "O debate levantou uma suspeita concreta. Quero ouvir a defesa."
          : pick.score > 0
            ? "Há várias suspeitas, mas o consenso por si só não prova culpa."
            : "Sem pistas claras, escolho por sorteio e aceito rever o voto.",
  );
}
