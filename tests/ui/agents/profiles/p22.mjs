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
  const name = (n) => "P" + String(n).padStart(2, "0");
  const candidates = options.filter((n) => n !== me && n !== mate);
  const lines = (news + "\n" + notes)
    .split(/[.!?\n]/)
    .filter((s) => s.match(/P\d+/g)?.length === 1);
  const last = history
    .filter((h) => ["vote", "runoff"].includes(h.kind))
    .at(-1);
  const ranked = (candidates.length ? candidates : options).map((target) => {
    const incoming = debate.filter((d) => d.target === target);
    const claim = debate.find((d) => d.by === target);
    const peers = claim
      ? debate.filter((d) => d.target === claim.target && d.by !== target)
      : [];
    const echo = peers.some((d) => d.reason && d.reason === claim.reason);
    const mutual = incoming.some((d) => claim?.target === d.by);
    const known = lines.filter((s) => s.includes(name(target))).join(" ");
    const wolf = /\b(?:era|é|revelou-se) (?:um )?lobo\b/i.test(known);
    const clear = /\b(?:era|é) (?:um )?aldeão\b/i.test(known);
    const evidence = incoming.filter((d) =>
      /investiguei|vi .*lobo|vidente.*confirm/i.test(d.reason),
    ).length;
    const score =
      10 * (wolf - clear) +
      3 * evidence +
      2 * echo +
      Math.min(peers.length, 4) * 0.48 +
      Math.min(incoming.length, 4) * 0.42 +
      Number(mutual) * 0.35 +
      Number(last?.target === target) * 0.25;
    const reason = wolf
      ? "A informação sobre " + name(target) + " aponta para Lobo."
      : evidence
        ? "A acusação contra " +
          name(target) +
          " refere uma investigação. Quero verificar essa pista."
        : echo
          ? "Repete a justificação de outro jogador contra " +
            name(claim.target) +
            ". Suspeito de coordenação."
          : peers.length > 1
            ? "Vários acusam " +
              name(claim.target) +
              ". Quero saber por que razão " +
              name(target) +
              " se junta a eles."
            : mutual
              ? "As acusações são mútuas. Quero perceber quem beneficia desta disputa."
              : incoming.length
                ? "Quero ouvir a resposta de " +
                  name(target) +
                  " às suspeitas levantadas."
                : last?.target === target
                  ? "Mantenho a suspeita anterior, ainda sem provas."
                  : "Sem pistas claras, pergunto a " +
                    name(target) +
                    " em quem confia e porquê.";
    return { target, score, reason };
  });
  const best = Math.max(...ranked.map((x) => x.score));
  const tied = ranked.filter((x) => x.score === best);
  const { target, reason } = tied[Math.floor(Math.random() * tied.length)];
  return { target, reason };
}
