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
  const available = options.filter((n) => n && n !== mate && n !== me);
  const pool = available.length ? available : options;
  const lines = (news + "\n" + notes).split(/[\n.!?]/);
  const previous = history
    .filter((h) => h.kind === "vote" || h.kind === "runoff")
    .at(-1);
  let best = -Infinity,
    ties = [];
  for (const n of pool) {
    const id = "P" + String(n).padStart(2, "0");
    const reports = lines.filter(
      (s) => s.includes(id) && s.match(/P\d+/g)?.length === 1,
    );
    const claims = debate.filter((d) => d.by === n);
    const accusers = debate.filter((d) => d.target === n && d.by !== me);
    let score = 0,
      reason =
        "Ainda não tenho indícios. É uma proposta provisória para abrir a discussão.";
    if (previous?.target === n) {
      score = -0.2;
      reason =
        "Já votei aqui, mas ainda preciso de novos argumentos para manter a suspeita.";
    }
    const supported = accusers.filter(
      (d) =>
        /vot|contradi|incoer|mudou|acusou|defendeu/i.test(d.reason) &&
        !/sem indício|ao acaso/i.test(d.reason),
    );
    if (supported.length) {
      score += Math.min(3, new Set(supported.map((d) => d.by)).size);
      reason =
        "Quero esclarecer as dúvidas levantadas sobre a atuação de " + id + ".";
    }
    if (new Set(claims.map((c) => c.target)).size > 1) {
      score += 4;
      reason = id + " mudou de alvo nesta discussão. Que informação mudou?";
    }
    for (const c of claims) {
      const others = debate.filter((d) => d.by !== n && d.target === c.target);
      if (
        /maioria|consenso|todos vot/i.test(c.reason) &&
        others.length < debate.length / 3
      ) {
        score += 3;
        reason = id + " invoca apoio que não vejo nas propostas atuais.";
      }
      if (
        others.length >= 2 &&
        /sozinho|único a|ninguém mais/i.test(c.reason)
      ) {
        score += 2;
        reason = id + " parece ignorar outras propostas contra o mesmo alvo.";
      }
      if (
        others.length >= 2 &&
        /aleatór|ao acaso|sem pistas|sem indícios/i.test(c.reason)
      ) {
        score += 1;
        reason =
          id +
          " junta-se a várias acusações sem apresentar indícios. Gostava de perceber porquê.";
      }
    }
    if (reports.some((s) => /é (um )?lobo\b/i.test(s) && !/não/i.test(s))) {
      score += 10;
      reason =
        "Há uma indicação direta sobre " +
        id +
        ". Vou dar-lhe mais peso que às suspeitas.";
    }
    if (reports.some((s) => /é (um |uma )?aldeão|não é (um )?lobo/i.test(s)))
      score -= 10;
    if (score > best) {
      best = score;
      ties = [];
    }
    if (score === best) ties.push({ target: n, reason });
  }
  const choice = ties[Math.floor(Math.random() * ties.length)];
  if (kind !== "propose" && best === 0)
    choice.reason =
      "O debate não distinguiu os suspeitos. Voto com pouca confiança.";
  return choice;
}
