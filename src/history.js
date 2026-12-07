export function gameExport(state) {
  if (!state.isHost || state.phase !== "ended")
    throw Error(
      "A exportação completa pertence ao narrador no fim da partida.",
    );
  return {
    format: "aldeia-adormece-history",
    version: 1,
    exportedAt: new Date().toISOString(),
    code: state.code,
    name: state.name,
    complete: state.historyComplete === true,
    historyStartedAt: state.historyStartedAt,
    notice: state.historyComplete
      ? "Decisões aceites pela app; não inclui a conversa presencial."
      : "Registo parcial: esta partida começou antes de existir o histórico de decisões.",
    players: state.players,
    winner: state.winner,
    scores: state.scores,
    decisions: state.decisionHistory || [],
    events: state.events || [],
    log: state.log,
  };
}
export const DECISION_LABELS = {
  create: "Criação da sala",
  join: "Entrada na sala",
  vote: "Voto da aldeia",
  voteResult: "Resultado da votação",
  packVote: "Voto da alcateia",
  packConfirm: "Confirmação da alcateia",
  powerChoice: "Escolha de poder",
  badgeVote: "Voto para a Insígnia",
  badgeElectionResult: "Resultado da eleição",
  "host:configure": "Configuração",
  "host:start": "Início da partida",
  "host:advance": "Conclusão de etapa",
  "host:openVote": "Abertura da votação",
  "host:closeVote": "Fecho da votação",
  "host:nextNight": "Nova noite",
  "host:openBadgeElection": "Abertura da eleição",
  "host:closeBadgeElection": "Conclusão da eleição",
  "host:cancelBadgeElection": "Eleição cancelada",
  "host:note": "Notas atualizadas",
  "host:reset": "Nova partida",
};
