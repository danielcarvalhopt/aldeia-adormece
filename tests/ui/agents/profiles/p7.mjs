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
  const pool = options.filter((n) => n !== me && n !== mate);
  const candidates = pool.length ? pool : options.filter((n) => n !== me);
  const lines = [news, notes].join("\n").split(/[.!?\n]/);
  const alive = new Set([...options, me]);
  const voices = new Map(
    debate.filter((d) => d.by !== me && alive.has(d.by)).map((d) => [d.by, d]),
  );
  let best = -Infinity,
    tied = [];
  for (const n of candidates.length ? candidates : options) {
    const name = "P" + String(n).padStart(2, "0");
    const support = [...voices.values()].filter((d) => d.target === n);
    const concrete = support.some((d) =>
      /investiguei|vi .*lobo|mudou .*voto|defendeu|contradi/i.test(d.reason),
    );
    const named = lines.filter(
      (l) => l.includes(name) && new Set(l.match(/P\d+/g)).size === 1,
    );
    const clue = named.some((l) =>
      /acusad|desempate|suspeit|mais votad/i.test(l),
    );
    const prior = history.some(
      (h) => h.target === n && h.round !== round && h.kind !== "propose",
    );
    const isolated =
      voices.has(n) &&
      [...voices.values()].filter((d) => d.target === voices.get(n).target)
        .length === 1;
    const score =
      support.length +
      1.3 * concrete +
      0.8 * clue +
      0.4 * prior +
      0.2 * isolated;
    const reason = concrete
      ? "Há um relato concreto sobre " + name + ". Quem consegue confirmá-lo?"
      : support.length > 1
        ? "Várias pessoas apontam para " +
          name +
          ". Vamos comparar os motivos antes de fechar o voto."
        : clue
          ? "O nome de " + name + " já surgiu. O que esclarecemos desde então?"
          : support.length
            ? "A suspeita sobre " +
              name +
              " merece discussão. Alguém tem informação que a contrarie?"
            : prior
              ? "Continuo com dúvidas sobre " +
                name +
                ". Gostava de ouvir outra leitura."
              : isolated
                ? "Queria perceber por que razão só " +
                  name +
                  " aponta nessa direção."
                : "Ainda não tenho pistas para distinguir os candidatos. Comecemos por ouvir " +
                  name +
                  ".";
    if (score > best) {
      best = score;
      tied = [];
    }
    if (score === best) tied.push({ target: n, reason });
  }
  return tied[Math.floor(Math.random() * tied.length)];
}
