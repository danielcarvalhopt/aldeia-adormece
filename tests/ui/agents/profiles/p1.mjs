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
  const ally = (n) => n === me || n === mate || team.includes(n);
  const mentions = (n) =>
    (news + " " + notes).split("P" + String(n).padStart(2, "0")).length - 1;
  const support = (n) =>
    debate.filter((d) => d.by !== me && d.target === n).length;
  const threat = (n) => debate.some((d) => d.by === n && ally(d.target));
  const last = history.filter((h) => h.kind === "vote").at(-1)?.target;
  let target = options[0],
    best = -Infinity,
    ties = 0;
  for (const n of options) {
    const score =
      (n === me ? -500 : n === mate ? -400 : ally(n) ? -100 : 0) +
      (night
        ? 7 * pack.filter((p) => p.by !== me && p.target === n).length +
          4 * threat(n) +
          Math.min(3, mentions(n)) -
          support(n) -
          2 * (n === last)
        : 4 * support(n) + 2 * threat(n) + (n === last) + (mentions(n) === 0));
    if (score > best) {
      best = score;
      target = n;
      ties = 1;
    } else if (score === best && Math.random() < 1 / ++ties) target = n;
  }
  const reason = night
    ? pack.some((p) => p.by !== me && p.target === target)
      ? "Acompanho a proposta da alcateia."
      : "Prefiro tirar alguém que possa escapar à votação."
    : support(target)
      ? "Já há suspeitas sobre esta pessoa. Vou concentrar o voto."
      : target === last
        ? "Ainda tenho dúvidas sobre o meu último voto. Mantenho a suspeita."
        : "Quero ouvir a sua defesa antes de fechar o voto.";
  return { target, reason };
}
