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
  const others = options.filter((n) => n !== me && n !== mate && n !== 0);
  const pool = others.length ? others : options;
  const lines = (news + "\n" + notes).split(/[\n.!?]/);
  const last = history
    .filter((h) => h.kind === "propose" && h.round === round)
    .at(-1);
  const named = (n) => "P" + String(n).padStart(2, "0");
  const voices = debate.filter((d) => d.by !== me);
  const candidates = pool.map((n) => {
    const claims = voices.filter((d) => d.target === n);
    const evidence = claims.filter((d) =>
      /investiguei|vi .*lobo|confirmei|revelou|contradi/i.test(d.reason),
    );
    const reported = lines.some(
      (s) => s.includes(named(n)) && /é (um )?lobo|revelou-se lobo/i.test(s),
    );
    const trusted = lines.some(
      (s) => s.includes(named(n)) && /é aldeã|é aldeão|é inocente/i.test(s),
    );
    const unique = new Set(
      claims.map((d) => d.reason.toLowerCase().replace(/p\d+/g, "").trim()),
    ).size;
    const repeat = history.some(
      (h) => h.kind === "vote" && h.target === n && h.round !== round,
    );
    const score =
      5 * reported -
      6 * trusted +
      Math.sqrt(unique) +
      1.7 * evidence.length +
      (last?.target === n ? 0.35 : 0) -
      (repeat && !claims.length ? 0.4 : 0);
    return { n, score, reported, evidence, unique };
  });
  const best = Math.max(...candidates.map((c) => c.score));
  const tied = candidates.filter((c) => c.score === best);
  const c = tied[Math.floor(Math.random() * tied.length)];
  const reason = c.reported
    ? "A informação da aldeia aponta para esta pessoa. Vamos confirmar juntos."
    : c.evidence.length
      ? "Há uma acusação concreta. Peço que a confrontemos com os restantes relatos."
      : c.unique > 1
        ? "Várias pessoas levantaram a mesma suspeita por motivos diferentes. Quero ouvir a defesa."
        : c.unique
          ? "Partilho esta dúvida, mas ainda aceito outras explicações."
          : last?.target === c.n
            ? "Mantenho a proposta provisória. Ainda não ouvi motivos para mudar."
            : "Sem pistas claras, proponho ouvir " +
              named(c.n) +
              ". Quem consegue ajudar a esclarecer?";
  return { target: c.n, reason };
}
