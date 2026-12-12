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
  const valid = options.filter((n) => n !== me && n !== mate && n);
  const pool = valid.length ? valid : options;
  const label = (n) => "P" + String(n).padStart(2, "0");
  const rows = (news + "\n" + notes).split(/\n|[.!?]/);
  const prior = history.filter((h) => h.kind === "vote" || h.kind === "runoff");
  const motions = debate.filter((d) => d.by !== me);
  let score = -Infinity,
    count = 0,
    target = pool[0],
    reason;
  for (const n of pool) {
    const own = motions.find((d) => d.by === n);
    const group = own ? motions.filter((d) => d.target === own.target) : [];
    const incoming = motions.filter((d) => d.target === n);
    const claims = incoming.filter((d) =>
      /investiguei|vi .*lobo|confirmei/i.test(d.reason),
    );
    const links = rows.filter(
      (r) => r.includes(label(n)) && /vot|escolh/i.test(r),
    );
    const repeated = links.some((r) =>
      prior.some((h) => r.includes(label(h.target)) && r.includes(label(me))),
    );
    const echo =
      own && group.some((d) => d.by !== n && d.reason === own.reason);
    let s = claims.length * 4 + Math.min(incoming.length, 2) * 0.45;
    let why = incoming.length
      ? "Há suspeitas sobre " +
        label(n) +
        ", mas quero ouvir a defesa antes de fechar o voto."
      : "Ainda sem pistas fortes. Pergunto a " +
        label(n) +
        " quem defenderia e porquê.";
    if (repeated) {
      s += 1;
      why = "Quero perceber se " + label(n) + " votou comigo por coincidência.";
    }
    if (group.length >= 2) {
      s += Math.log2(group.length) + (echo ? 2 : 0);
      why = echo
        ? label(n) + " repetiu uma justificação à letra. Parece combinado."
        : label(n) +
          " integra o grupo contra " +
          label(own.target) +
          ". Quero perceber o que os une.";
    }
    if (claims.length)
      why =
        "Há uma acusação direta contra " +
        label(n) +
        ". Pesa mais do que a dimensão do grupo.";
    if (s > score) count = 0;
    if (s >= score && Math.random() < 1 / ++count) {
      score = s;
      target = n;
      reason = why;
    }
  }
  return { target, reason };
}
