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
  const name = (n) => "P" + String(n).padStart(2, "0");
  const pool = options.filter((n) => n !== me && n !== mate);
  const prior = history.filter((h) => h.kind === "vote" || h.kind === "runoff");
  const claims = debate.filter((d) => d.by !== me);
  const count = (n) => claims.filter((d) => d.target === n).length;
  const lines = (notes + "\n" + news).split(/\n|[.!?]/);
  const scored = (pool.length ? pool : options).map((n) => {
    const p = name(n);
    const evidence = lines.filter(
      (l) => l.includes(p) && l.match(/P\d+/g)?.length === 1,
    );
    const exposed = evidence.some(
      (l) => /é (um )?lobo\b/i.test(l) && !/não/i.test(l),
    );
    const clear = evidence.some((l) => /não é (um )?lobo|é aldeã[o]?/i.test(l));
    const d = claims.find((c) => c.by === n);
    const crowd = d ? count(d.target) : 0;
    const vague = d && !/P\d+|vot|defend|acus|mudou|contradi/i.test(d.reason);
    const backing = claims.filter(
      (c) => c.target === n && /vi |investig|contradi|mudou/i.test(c.reason),
    ).length;
    const repeated = prior.filter((h) => h.target === n).length;
    const score =
      10 * Number(exposed) -
      10 * Number(clear) +
      3 * backing +
      (crowd >= 3 && vague ? 2 : 0) +
      Math.min(count(n), 2) * 0.4 +
      (d?.target === mate && mate ? 1 : 0) -
      repeated * 0.45;
    const reason = exposed
      ? "A informação disponível aponta para " + p + " como lobo."
      : backing
        ? "Há uma acusação concreta contra " + p + ". Quero ouvir a resposta."
        : crowd >= 3 && vague
          ? p +
            " junta-se a mais " +
            (crowd - 1) +
            " contra " +
            name(d.target) +
            " sem explicar bem porquê."
          : count(n)
            ? "Quero esclarecer as suspeitas sobre " +
              p +
              " antes de seguir a maioria."
            : repeated
              ? "Ainda tenho dúvidas sobre " + p + ", mas faltam provas."
              : prior.length
                ? "Quero ouvir outra pessoa. Que leitura faz " +
                  p +
                  " das eliminações?"
                : "Sem pistas claras, lanço uma pergunta a " +
                  p +
                  ". De quem desconfias e porquê?";
    return { target: n, score, reason };
  });
  const best = scored.filter(
    (c) => c.score === Math.max(...scored.map((x) => x.score)),
  );
  const { target, reason } = best[Math.floor(Math.random() * best.length)];
  return { target, reason };
}
