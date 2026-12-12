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
  const night = kind === "wolf" || kind === "agree";
  const safe = new Set([me, mate, ...team]);
  const rivals = options.filter((n) => !safe.has(n));
  const pool = rivals.length
    ? rivals
    : options.filter((n) => n !== mate && n !== me);
  let target = options[0] ?? 0,
    best = -Infinity,
    reason = "Quem se atreve a defender esta escolha?";
  for (const n of pool.length ? pool : options) {
    const name = "P" + String(n).padStart(2, "0");
    const mentioned = (news + " " + notes).includes(name);
    const pressure = debate.filter((d) => d.target === n && d.by !== me).length;
    const attacks = debate.some((d) => d.by === n && safe.has(d.target));
    const backed = pack.filter((d) => d.by !== me && d.target === n).length;
    const tried = history.some(
      (h) => h.kind === "wolf" && h.round !== round && h.target === n,
    );
    const accused = history.some((h) => h.kind === "propose" && h.target === n);
    const own = history.some(
      (h) => h.kind === "propose" && h.round === round && h.target === n,
    );
    const score =
      Math.random() +
      (night
        ? 5 * backed +
          2 * attacks -
          2 * tried -
          Number(accused) +
          0.4 * mentioned
        : 1.4 * pressure +
          1.8 * attacks +
          Number(own) +
          0.5 * accused +
          0.3 * mentioned);
    if (score > best) {
      best = score;
      target = n;
      reason = night
        ? backed
          ? "Vamos fechar o consenso."
          : "Prefiro não deixar pistas nos meus votos."
        : attacks
          ? "Essa acusação tem provas ou é só teatro?"
          : pressure
            ? "Já há dedos apontados. Quero ouvir a defesa."
            : accused
              ? "Ainda não tirei o olho de ti. Convence-me."
              : name +
                ", se tivesses de acusar alguém agora, quem era e porquê?";
    }
  }
  return { target, reason };
}
