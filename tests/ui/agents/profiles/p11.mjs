export default function decide({
  me,
  round,
  kind,
  options,
  news,
  notes,
  debate = [],
  history = [],
  pack,
  mate,
  team,
}) {
  const others = options.filter((p) => p !== me && p !== mate && p > 0);
  const pool = others.length ? others : options;
  const support = (p) =>
    debate.filter((d) => d.target === p && d.by !== me).length;
  const danger =
    mate &&
    support(mate) > 0 &&
    support(mate) >= Math.max(...pool.map(support));
  const last = history
    .filter((h) => h.kind === "vote" && h.round !== round)
    .at(-1);
  const facts = (news + " " + notes).split(/[.!?\n]/);
  let best = -Infinity,
    target = pool[0],
    reason,
    ties = 0;
  for (const p of pool) {
    const tag = "P" + String(p).padStart(2, "0");
    const claim = debate.find((d) => d.by === p);
    const pressure = support(p);
    const attack = mate && claim?.target === mate;
    const repeats = last?.target === p;
    const named = facts.some(
      (line) => line.includes(tag) && /salv|protegid|atacad/i.test(line),
    );
    const weak =
      claim && /acaso|aleatóri|sem pistas|palpite/i.test(claim.reason);
    const score =
      (danger ? 4 : 1) * Math.sqrt(pressure) +
      (attack ? 2 : 0) +
      (weak ? 1 : 0) +
      (repeats ? 0.6 : 0) -
      (named ? 3 : 0);
    if (score < best) continue;
    if (score > best) ties = 0;
    if (Math.random() >= 1 / ++ties) continue;
    best = score;
    target = p;
    reason = weak
      ? "Uma acusação sem pistas merece uma explicação."
      : attack
        ? "Quero perceber melhor o fundamento desta acusação."
        : pressure
          ? "Há outras suspeitas na mesa sobre esta pessoa. Quero ouvir a defesa."
          : repeats
            ? "Mantenho a dúvida da votação anterior."
            : "Ainda tenho poucas pistas. Gostava de ouvir a leitura desta pessoa.";
  }
  return { target, reason };
}
