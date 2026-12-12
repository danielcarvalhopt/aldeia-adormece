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
  const night = kind === "wolf" || kind === "agree";
  const safe = options.filter(
    (n) => n !== me && n !== mate && (!night || !team.includes(n)),
  );
  const others = options.filter((n) => n !== mate);
  const pool = safe.length ? safe : others.length ? others : options;
  const label = (n) => "P" + String(n).padStart(2, "0");
  const mixed = mate && !team.includes(mate);
  const visible = news + "\n" + notes;
  const previous = history
    .filter((h) => h.round !== round && ["vote", "runoff"].includes(h.kind))
    .at(-1);
  const pressure = (n) => debate.filter((d) => d.target === n).length;
  const danger = mate && pressure(mate) > 0;
  let best = -Infinity,
    target = pool[0],
    reason =
      "Sem pistas claras, quero ouvir a defesa de alguém próximo na roda.";
  for (const n of pool) {
    const claims = debate.filter((d) => d.by === n);
    const threatens = claims.some((d) => d.target === mate && mate);
    const accuses = claims.some((d) => d.target === me);
    const supported = debate.some((d) => d.by === mate && d.target === n);
    const votes = pressure(n);
    const mentions = visible.split(label(n)).length - 1;
    const allies = pack.filter((p) => p.by !== me && p.target === n).length;
    const distance = Math.abs(n - me);
    let score = 1 / (distance + 1),
      why =
        "Sem pistas claras, quero ouvir a defesa de alguém próximo na roda.";
    if (night) {
      score +=
        allies * 8 +
        mentions +
        (previous?.target === n ? 2 : 0) +
        (threatens ? 6 : 0);
      why = allies
        ? "Acompanho o ataque da alcateia."
        : threatens
          ? "Quero afastar uma ameaça ao meu par."
          : previous?.target === n
            ? "Retomo a suspeita da votação anterior."
            : mentions
              ? "Escolho alguém em destaque nos relatos."
              : "Sem outras pistas, escolho por proximidade na roda.";
    } else {
      score +=
        votes * (danger ? 5 : 1.5) +
        supported * 4 +
        threatens * 5 +
        accuses * 2 +
        mentions * 0.3;
      if (team.includes(n)) score += mixed ? 1 : -8;
      if (previous?.target === n) score += 1;
      if (votes)
        why =
          "As suspeitas no debate justificam ouvir a defesa de " +
          label(n) +
          ".";
      else if (accuses || threatens)
        why = "Quero perceber melhor a acusação de " + label(n) + ".";
      else if (previous?.target === n)
        why = "Mantenho a suspeita da última votação.";
      else if (mentions)
        why = "Quero esclarecer o que aconteceu com " + label(n) + ".";
      else if (distance > 1)
        why = "Ainda há pouca informação. Quero ouvir " + label(n) + ".";
    }
    if (score > best) {
      best = score;
      target = n;
      reason = why;
    }
  }
  return { target, reason };
}
