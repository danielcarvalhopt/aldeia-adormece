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
  const ally = (n) => n === me || n === mate || team.includes(n);
  const eligible = options.filter((n) => !ally(n));
  const pool = eligible.length
    ? eligible
    : options.filter((n) => n !== me && n !== mate);
  const night = kind === "wolf" || kind === "agree";
  const count = (arr, n) =>
    arr.filter((v) => v.target === n && v.by !== me).length;
  const label = (n) => "P" + String(n).padStart(2, "0");
  const last = history.filter((h) => h.kind === "vote").at(-1);
  const score = (n) => {
    const speech = debate.find((v) => v.by === n);
    const threat = speech && ally(speech.target);
    const mentions =
      (String(news) + " " + String(notes)).split(label(n)).length - 1;
    if (night)
      return (
        20 * count(pack, n) +
        (threat ? 4 : 0) +
        Math.min(mentions, 3) -
        count(debate, n) -
        3 *
          Number(
            history.some(
              (h) => h.round !== round && h.kind === "agree" && h.target === n,
            ),
          )
      );
    return (
      count(debate, n) * 3 +
      (threat ? 2 : 0) +
      Number(last?.target === n) +
      Math.min(mentions, 2) * 0.3
    );
  };
  const candidates = pool.length ? pool : options;
  const high = Math.max(...candidates.map(score));
  const tie = candidates.filter((n) => score(n) === high);
  const target = tie[Math.floor(Math.random() * tie.length)];
  const reason = night
    ? count(pack, target)
      ? "Aceito a proposta para fecharmos o acordo."
      : "Proponho este alvo e aceito alternativas."
    : count(debate, target)
      ? "Há apoio para esta hipótese. Aceito convergir se ouvirmos também a defesa."
      : last?.target === target
        ? "Retomo a dúvida da última votação. Quem tem uma leitura diferente?"
        : "Começo por ouvir " +
          label(target) +
          ". Que suspeita defenderias e porquê?";
  return { target, reason };
}
