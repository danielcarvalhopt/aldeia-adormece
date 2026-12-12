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
  const clean = (s) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  const known = clean(news + " " + notes).split(/[.\n!]/);
  const claims = debate.filter(
    (d) =>
      /sou (?:a )?vidente|investiguei|vi que|verifiquei|como vidente|espreitei/.test(
        clean(d.reason),
      ) &&
      /lob[oa]/.test(clean(d.reason)) &&
      !/nao (?:e |vi )?lob/.test(clean(d.reason)),
  );
  const credible = claims.filter(
    (d) =>
      d.target !== me &&
      d.target !== mate &&
      !known.some(
        (line) =>
          new RegExp("p0?" + d.by + "\\b").test(line) && /era lob/.test(line),
      ),
  );
  const agreement = new Set(credible.map((d) => d.target)).size === 1;
  let best = -Infinity,
    ties = 0,
    target = options[0],
    reason;
  for (const n of options) {
    const support = debate.filter((d) => d.target === n && d.by !== me);
    const evidence = credible.some((d) => d.target === n);
    const prior = history.some(
      (h) => h.target === n && h.kind === "vote" && h.round !== round,
    );
    const attacks = debate.some(
      (d) =>
        d.by === n && credible.some((c) => c.by === d.target && c.target === n),
    );
    const falseClaim = claims.some((d) => d.by === n && d.target === me);
    const score =
      (n === me || n === mate ? -100 : 0) +
      (falseClaim ? 15 : 0) +
      (evidence ? (agreement ? 10 : 2) : 0) +
      (attacks ? 1 : 0) +
      Math.min(3, support.length) * 0.7 +
      (prior ? 0.25 : 0) -
      (credible.some((d) => d.by === n) ? 3 : 0);
    if (score > best || (score === best && Math.random() < 1 / ++ties)) {
      if (score > best) ties = 1;
      best = score;
      target = n;
      reason = falseClaim
        ? "Diz que me investigou e viu um Lobo. Sei que essa leitura é falsa."
        : evidence && agreement
          ? "A investigação aponta para este alvo e não ouvi outra leitura incompatível."
          : evidence
            ? "As leituras divergem. Quero testar esta acusação."
            : attacks
              ? "Respondeu à acusação da possível Vidente apontando para ela."
              : support.length
                ? "Quero ouvir a defesa perante a suspeita levantada na aldeia."
                : prior
                  ? "Já suspeitava desta pessoa. Alguém tem uma leitura que a ilibe?"
                  : "Sem pistas para distinguir os suspeitos, é um palpite. Quem tem informação?";
    }
  }
  return { target, reason };
}
