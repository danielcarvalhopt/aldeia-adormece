export function dayAnnouncement({ round, voted }) {
  return voted
    ? {
        title: "A votação terminou.",
        detail: `Dia ${round} · Escutem o resultado do narrador.`,
      }
    : {
        title: "A aldeia acorda.",
        detail: `Dia ${round} · Todos têm uma história.`,
      };
}
