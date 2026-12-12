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
  const available = options.filter((n) => n !== me && n !== mate && n);
  const pool = available.length ? available : options;
  const lines = (news + "\n" + notes).split(/[\n.!?]/);
  const evidence = /vi[du]|investig|confirmei|revel|contradi|mudou.*voto/i;
  let best = -Infinity,
    target,
    reason,
    ties = 0;
  for (const n of pool) {
    const name = "P" + String(n).padStart(2, "0");
    const facts = lines.filter(
      (l) => l.includes(name) && l.match(/P\d+/g)?.length === 1,
    );
    const claims = debate.filter((d) => d.target === n && d.by !== me);
    const specific = claims.filter((d) => evidence.test(d.reason)).length;
    const action = debate.find((d) => d.by === n);
    const followers = action
      ? debate.filter((d) => d.target === action.target && d.by !== n)
      : [];
    const pressure =
      followers.length &&
      !evidence.test(action.reason) &&
      !followers.some((d) => evidence.test(d.reason));
    const wolf = facts.some(
      (l) => /é (um )?lobo\b/i.test(l) && !/não/i.test(l),
    );
    const clear = facts.some((l) => /não é (um )?lobo|é (um )?aldeão/i.test(l));
    const repeated = history.some((h) => h.target === n && h.round !== round);
    const score =
      20 * (Number(wolf) - Number(clear)) +
      specific * 4 +
      (pressure ? Math.log2(followers.length + 1) : 0) -
      (specific ? 0 : claims.length * 0.35) -
      (repeated ? 0.4 : 0);
    if (score < best || (score === best && Math.random() > 1 / ++ties))
      continue;
    if (score > best) ties = 1;
    best = score;
    target = n;
    reason = wolf
      ? "Há informação direta sobre " +
        name +
        ". Vale mais do que contar votos."
      : specific
        ? "Há uma pista concreta sobre " + name + ". Quero ouvir a resposta."
        : pressure
          ? name + " acusa o mesmo alvo que outros. Que prova independente tem?"
          : kind === "propose"
            ? "Quero ouvir " +
              name +
              " antes de se formar uma maioria. Quem defenderia e porquê?"
            : "Faltam provas. O número de acusações por si só não me convence.";
  }
  return { target, reason };
}
