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
  const others = options.filter((n) => n !== me && n !== mate);
  const pool = others.length ? others : options;
  const lines = (news + "\n" + notes).split(/[\n.!?]/);
  const votes = (n) => debate.filter((d) => d.target === n);
  const evidence = /vi |investig|confirm|revel|contradi|mentiu/i;
  const weak =
    /sem (provas|pistas|dados)|palpite|acaso|aleatóri|sorte|silêncio/i;
  let best = -Infinity,
    tied = [];
  for (const n of pool) {
    const tag = "P" + String(n).padStart(2, "0");
    const facts = lines.filter(
      (l) => l.includes(tag) && l.match(/P\d+/g)?.length === 1,
    );
    const safe = facts.some((l) =>
      /é (?:um |uma )?(?:alde[ãa]|vidente|bruxa|cupido)|não é lobo/i.test(l),
    );
    const wolf = facts.some(
      (l) => /\bé (um )?lobo/i.test(l) && !/não é/i.test(l),
    );
    const accusations = votes(n);
    const solid = accusations.filter(
      (d) => evidence.test(d.reason) && !weak.test(d.reason),
    ).length;
    const action = debate.find((d) => d.by === n);
    const piles =
      action && votes(action.target).length >= 3 && weak.test(action.reason);
    const repeats = history.some((h) => h.round !== round && h.target === n);
    const score =
      (wolf ? 20 : 0) -
      (safe ? 30 : 0) +
      solid * 3 +
      (piles ? 2 : 0) +
      Math.min(2, accusations.length) * 0.3 +
      (solid && repeats ? 1 : 0);
    const reason = wolf
      ? "A informação disponível aponta para um lobo."
      : piles
        ? "Juntou-se a uma acusação coletiva com pouco fundamento."
        : solid
          ? "Há uma acusação concreta que merece atenção."
          : accusations.length
            ? "A suspeita ainda é fraca. Quero ouvir a defesa."
            : "Ainda não tenho provas. Quero ouvir a sua versão antes de decidir.";
    if (score > best) {
      best = score;
      tied = [];
    }
    if (score === best) tied.push({ target: n, reason });
  }
  return tied[Math.floor(Math.random() * tied.length)];
}
