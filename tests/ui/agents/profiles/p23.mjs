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
  const seen = new Map(),
    investigated = new Set(
      history.filter((h) => h.kind === "seer").map((h) => h.target),
    );
  for (const m of notes.matchAll(
    /\bP0*(\d+)\b((?:(?!\bP\d)[\s\S]){0,65}?)(lob[oa]|alde[ãa]o|aldeã)\b/gi,
  )) {
    const n = +m[1];
    if (investigated.has(n))
      seen.set(
        n,
        /lob/i.test(m[3]) !== /não (?:é |era )?$/i.test(m[2]) ? 1 : -1,
      );
  }
  const night = kind === "seer",
    eligible = options.filter((n) => n !== me && n !== mate);
  let target = options[0],
    best = -Infinity,
    ties = 0,
    reason = "";
  for (const n of eligible.length ? eligible : options) {
    const evidence = seen.get(n) || 0,
      votes = debate.filter((d) => d.target === n && d.by !== me);
    const source = debate.find((d) => d.by === n),
      accusesFriend =
        source && (source.target === me || seen.get(source.target) === -1);
    const focus = history.filter(
      (h) => h.target === n && h.kind !== "seer",
    ).length;
    const mentions = (news.match(new RegExp("P0*" + n + "\\b", "gi")) || [])
      .length;
    const support = votes.reduce(
      (a, d) => a + (seen.get(d.by) === 1 ? -2 : seen.get(d.by) === -1 ? 2 : 1),
      0,
    );
    const score = night
      ? (investigated.has(n) ? -1000 : 0) + focus + mentions + votes.length
      : evidence * 1000 +
        support +
        (accusesFriend ? 1.5 : 0) +
        (source && seen.get(source.target) === 1 ? -3 : 0) +
        focus * 0.2;
    if (score < best || (score === best && Math.random() >= 1 / ++ties))
      continue;
    if (score > best) ties = 1;
    best = score;
    target = n;
    reason = night
      ? focus || mentions || votes.length
        ? "Quero esclarecer suspeitas antes do próximo voto."
        : "Vou investigar alguém sobre quem ainda não tenho pistas."
      : evidence === 1
        ? "Tenho uma pista forte de que é Lobo. Proponho a eliminação."
        : accusesFriend
          ? "A acusação parece-me mal fundamentada. Quero ouvir a justificação."
          : support > 0
            ? "As suspeitas no debate merecem atenção. Quero confirmar os motivos."
            : focus
              ? "A dúvida do voto anterior continua por esclarecer."
              : "Sem provas, peço que explique em quem votaria e porquê.";
  }
  return { target, reason };
}
