// Shared by transient announcements and persistent phase labels. No secret data.
export function phasePresentation(state) {
  if (!state || state.phase === "lobby") return null;
  if (state.phase === "ended")
    return {
      key: "ended",
      title: "Os segredos vêm à luz.",
      detail: "A história chegou ao fim.",
      icon: "end",
    };
  if (state.phase === "night")
    return {
      key: "night",
      title: "A aldeia adormece.",
      detail: `Noite ${state.round} · Guardem os vossos segredos.`,
      icon: "night",
    };
  if (state.phase === "vote")
    return {
      key: state.runoff ? "runoff" : "vote",
      title: state.runoff ? "Vamos desempatar." : "A aldeia decide.",
      detail: state.runoff
        ? "Uma nova votação entre os candidatos empatados."
        : "Cada voto pode mudar a história.",
      icon: "vote",
    };
  if (state.phase === "verdict" || state.voted)
    return {
      key: "verdict",
      title: "A aldeia tomou a sua decisão.",
      detail: `Dia ${state.round} · O narrador resolve as ações antes da próxima noite.`,
      icon: "vote",
    };
  return {
    key: "dawn",
    title: "A aldeia acorda.",
    detail: `Dia ${state.round} · Todos têm uma história.`,
    icon: "day",
  };
}
