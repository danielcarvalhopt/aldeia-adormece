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
  const name = (n) => "P" + String(n).padStart(2, "0");
  const count = (n) =>
    debate.filter((d) => d.target === n && d.by !== me).length;
  const lines = (news + "\n" + notes).split(/[.\n]/);
  const pool = options.filter((n) => n !== me && n !== mate && n);
  let best = -Infinity,
    target,
    reason,
    ties = 0;
  for (const n of pool.length ? pool : options) {
    const proposal = debate.find((d) => d.by === n);
    const isolated = proposal && count(proposal.target) === 1;
    const vague =
      proposal &&
      !/vi |investig|confirm|contradi|mudou|acusou|mentiu/i.test(
        proposal.reason,
      );
    const evidence = lines
      .filter((l) => l.includes(name(n)) && !/P\d+.*P\d+/.test(l))
      .join(" ");
    const cleared = /inocente|aldeão|não é lobo/i.test(evidence);
    const known = !cleared && /é (um )?lobo\b/i.test(evidence);
    const votes = count(n);
    const repeated = history.some((h) => h.target === n && h.round !== round);
    const score =
      (known ? 20 : cleared ? -20 : 0) +
      (isolated && vague ? 4 : 0) +
      Math.min(votes, 3) -
      (votes === 1 ? 1.5 : 0) +
      (repeated && votes > 1 ? 0.5 : 0);
    if (score > best || (score === best && Math.random() < 1 / ++ties)) {
      if (score > best) ties = 1;
      best = score;
      target = n;
      reason =
        isolated && vague
          ? "Só " +
            name(n) +
            " acusa " +
            name(proposal.target) +
            ". Quero perceber que provas tem."
          : votes > 1
            ? "Há várias acusações contra " +
              name(n) +
              ". Prefiro ouvir a sua defesa antes de apontar a um alvo isolado."
            : "Ainda faltam pistas. Que leitura faz " +
              name(n) +
              " do que aconteceu esta noite?";
    }
  }
  return { target, reason };
}
