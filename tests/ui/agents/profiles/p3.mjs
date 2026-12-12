export default function decide({
  me,
  round,
  kind,
  options,
  news = "",
  notes = "",
  debate = [],
  history = [],
  pack,
  mate,
  team,
}) {
  const name = (n) => "P" + String(n).padStart(2, "0");
  const rows = (news + "\n" + notes).split(/[\n.!?]+/).map((line) => ({
    line,
    ids: Array.from(line.matchAll(/\bP(\d+)\b/gi), (m) => Number(m[1])),
  }));
  const known = new Map();
  for (const { line, ids } of rows) {
    if (
      ids.length !== 1 ||
      !/era |revelou|carta de|confirmad|investiga/i.test(line)
    )
      continue;
    if (/\blobo\b/i.test(line) && !/não/i.test(line)) known.set(ids[0], 1);
    else if (/aldeão|aldeã|vidente|bruxa|caçador|cupido|não é lobo/i.test(line))
      known.set(ids[0], -1);
  }
  const eligible = options.filter((n) => n && n !== me && n !== mate);
  let best = -Infinity,
    picks = [];
  for (const target of eligible.length ? eligible : options) {
    let score = 100 * (known.get(target) || 0);
    let reason =
      score > 0
        ? "Há uma revelação contra esta pessoa."
        : score < 0
          ? "A informação disponível favorece este alvo."
          : "Sem dados conclusivos. Peço a " +
            name(target) +
            " que justifique o seu voto.";
    const votes = rows.filter(
      (r) =>
        r.ids[0] === target &&
        r.ids.length === 2 &&
        /votou|acusou|propôs/i.test(r.line),
    );
    for (const {
      ids: [, other],
    } of votes) {
      if (!known.has(other)) continue;
      score -= known.get(other) * 4;
      if (!known.has(target))
        reason =
          "O voto em " +
          name(other) +
          " merece revisão à luz da carta revelada.";
    }
    const accusations = debate.filter(
      (d) => d.target === target && d.by !== me,
    );
    const evidence = accusations.filter((d) =>
      /investiguei|vi a carta|confirmei|vidente/i.test(d.reason),
    );
    const own = debate.find((d) => d.by === target);
    score += evidence.length * 5 + Math.sqrt(accusations.length);
    if (own && known.get(own.target) === -1) score += 4;
    if (own && accusations.some((a) => a.by === own.target)) score += 0.5;
    if (history.some((h) => h.round === round && h.target === target))
      score += 0.25;
    if (!known.has(target)) {
      if (evidence.length)
        reason =
          "Há um testemunho direto de " +
          name(evidence[0].by) +
          ". Quero contrastá-lo com a revelação.";
      else if (own && known.get(own.target) === -1)
        reason =
          "A acusação contra " +
          name(own.target) +
          " contradiz os dados disponíveis.";
      else if (accusations.length)
        reason =
          "Registo " +
          accusations.length +
          " suspeita(s) no debate. A convergência ainda não prova culpa.";
      else if (kind !== "propose" && !votes.length)
        reason =
          "Não há indícios que distingam os alvos. Voto com baixa confiança.";
    }
    if (score > best) {
      best = score;
      picks = [];
    }
    if (score === best) picks.push({ target, reason });
  }
  return picks[Math.floor(Math.random() * picks.length)];
}
