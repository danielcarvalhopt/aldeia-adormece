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
  const candidates = options.filter((n) => n !== me && n !== mate && n);
  const lines = (news + "\n" + notes).split(/[\n.!?]/);
  const label = (n) => "P" + String(n).padStart(2, "0");
  const last = history
    .filter((h) => h.kind === "vote" || h.kind === "runoff")
    .at(-1);
  let best = -Infinity,
    ties = [];
  for (const n of candidates.length ? candidates : options) {
    const name = label(n);
    const evidence = lines.filter(
      (s) => s.includes(name) && (s.match(/P\d+/g) || []).length === 1,
    );
    const known = evidence.some((s) =>
      /era (?:um )?lobo|é (?:um )?lobo/i.test(s),
    );
    const safe = evidence.some((s) =>
      /é aldeão|não é lobo|joga pela aldeia/i.test(s),
    );
    const claim = debate.find((d) => d.by === n);
    const weak =
      claim &&
      /acaso|aleat|sorte|sem pistas|palpite|maioria|sem provas/i.test(
        claim.reason,
      );
    const group =
      claim && debate.filter((d) => d.target === claim.target && d.by !== n);
    const copy = group?.some((d) => d.reason === claim.reason);
    const accusations = debate.filter((d) => d.target === n && d.by !== me);
    const concrete = accusations.filter((d) =>
      /contradi|mudou|votou|investiguei|vi que|defendeu/i.test(d.reason),
    );
    const score =
      20 * known -
      20 * safe +
      3 * Number(!!copy) +
      Number(!!weak) +
      (weak && group.length > 1 ? 2 : 0) +
      Math.min(3, concrete.length * 1.5) +
      (last?.target === n && concrete.length ? 0.5 : 0);
    const reason = known
      ? "A informação que tenho aponta para " + name + "."
      : copy
        ? name + " repete a mesma justificação de outro jogador. Porquê?"
        : concrete.length
          ? "Há acusações concretas contra " +
            name +
            ". Quero ouvir a resposta."
          : weak
            ? "A justificação de " + name + " é fraca. Que indícios tem?"
            : "Faltam provas. Peço a " +
              name +
              " que explique em quem desconfia e porquê.";
    if (score > best) {
      ties = [];
      best = score;
    }
    if (score === best) ties.push({ target: n, reason });
  }
  return ties[Math.floor(Math.random() * ties.length)];
}
