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
  const available = options.filter((n) => n && n !== me && n !== mate);
  const pool = available.length ? available : options;
  const lines = [news, notes].join("\n").split(/[\n.!?]/);
  const previous = history.filter((h) => h.round !== round).at(-1)?.target;
  let best = -Infinity,
    ties = [];
  for (const n of pool) {
    const id = "P" + String(n).padStart(2, "0");
    const comments = lines.filter(
      (s) => s.includes(id) && s.match(/P\d+/g)?.length === 1,
    );
    const accused = debate.filter(
      (d) => d.target === n && d.by !== me && d.by !== mate,
    );
    const own = debate.find((d) => d.by === n);
    const echo =
      own &&
      debate.some(
        (d) => d.by !== n && d.target === own.target && d.reason === own.reason,
      );
    const clues = accused.filter((d) =>
      /vidente|investiguei|contradi|mentiu|mudou/i.test(d.reason),
    );
    const wolf = comments.some(
      (s) => /é (um )?lobo/i.test(s) && !/não/i.test(s),
    );
    const clear = comments.some((s) => /não é (um )?lobo|é aldeão/i.test(s));
    const score =
      (wolf ? 20 : 0) -
      (clear ? 20 : 0) +
      Math.min(accused.length, 5) +
      clues.length * 2 +
      (echo ? 2 : 0) +
      (previous === n && !accused.length ? -1 : 0);
    const reason = wolf
      ? "Há uma indicação direta contra " + id + "."
      : clues.length
        ? "As acusações contra " +
          id +
          " trazem pistas que vale a pena confrontar."
        : echo
          ? id + " repetiu uma acusação palavra por palavra. Porquê?"
          : accused.length
            ? "Quero ouvir a defesa de " +
              id +
              " perante " +
              accused.length +
              " acusações."
            : "Sem pistas firmes, peço a " +
              id +
              " que explique em quem desconfia.";
    if (score > best) {
      best = score;
      ties = [];
    }
    if (score === best) ties.push({ target: n, reason });
  }
  return ties[Math.floor(Math.random() * ties.length)];
}
