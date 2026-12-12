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
  const allowed = options.filter((n) => n !== me && n !== mate);
  const pool = allowed.length ? allowed : options;
  const lines = [news, notes].join("\n").split(/[.!?\n]/);
  const accusations = (n) => debate.filter((d) => d.target === n);
  const evidence = (r) =>
    /investiguei|vi um lobo|descobri|contradi|mudou.*voto|defendeu/i.test(r);
  const assess = (n) => {
    const incoming = accusations(n);
    const claim = debate.find((d) => d.by === n);
    const crowd = claim ? accusations(claim.target) : [];
    const copied =
      claim && crowd.some((d) => d.by !== n && d.reason === claim.reason);
    const weak = claim && !evidence(claim.reason) && crowd.length >= 3;
    const reports = lines.filter(
      (l) => l.includes(name(n)) && l.match(/P\d+/g)?.length === 1,
    );
    const suspicion = reports.some((l) =>
      /acusad|suspeit|votos? contra/i.test(l),
    );
    const confirmed = incoming.some((d) => evidence(d.reason));
    const previous = history.some(
      (h) =>
        h.target === n &&
        h.round !== round &&
        ["vote", "runoff"].includes(h.kind),
    );
    const score =
      4 * Number(confirmed) +
      3 * Number(!!copied) +
      2 * Number(!!weak) +
      Number(suspicion) +
      Math.min(2, incoming.length) * 0.5 +
      (previous ? (incoming.length ? 0.6 : -0.6) : 0);
    const reason = confirmed
      ? "Há uma acusação concreta. Quero que a justifiquem em público."
      : copied
        ? "Repetiu palavra por palavra a acusação de outra pessoa. Cadê o argumento próprio?"
        : weak
          ? "Juntou-se à maioria com pouco fundamento. Quero ouvir uma razão melhor."
          : suspicion
            ? "O nome já surgiu nas suspeitas. Que provas há afinal?"
            : incoming.length
              ? "Há acusações por esclarecer. Não me basta contar votos."
              : "Sem pistas firmes, lanço o nome para ouvir a defesa. Quem discorda e porquê?";
    return { target: n, reason, score };
  };
  const scores = pool.map(assess);
  const tied = scores.filter(
    (s) => s.score === Math.max(...scores.map((t) => t.score)),
  );
  const { target, reason } = tied[Math.floor(Math.random() * tied.length)];
  return { target, reason };
}
