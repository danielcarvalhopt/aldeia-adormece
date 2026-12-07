import { recordDecision } from "./decisions.js";
const require = (ok, message) => {
  if (!ok) throw new Error(message);
};
export const packVoters = (g) =>
  g.players.filter((p) => p.alive && p.team === "lobos");
const emptyBallot = (g) => ({
  round: g.round,
  version: 0,
  votes: {},
  confirmations: [],
  locked: false,
  target: null,
});
export const resetPack = (g) => {
  g.pack = emptyBallot(g);
};
export function packState(g) {
  const ballot = g.pack?.round === g.round ? g.pack : emptyBallot(g);
  const voters = packVoters(g);
  if (!voters.length)
    return {
      ...ballot,
      locked: true,
      target: "none",
      consensus: false,
      consensusTarget: null,
      voters: [],
      targets: [],
      empty: true,
    };
  const allVoted = voters.length > 0 && voters.every((p) => ballot.votes[p.id]);
  const target =
    allVoted &&
    voters.every((p) => ballot.votes[p.id] === ballot.votes[voters[0].id])
      ? ballot.votes[voters[0].id]
      : null;
  return {
    ...ballot,
    consensus: !!target,
    consensusTarget: target,
    voters: voters.map((p) => ({
      id: p.id,
      name: p.name,
      offline: !!p.offline,
    })),
    targets: g.players
      .filter((p) => p.alive && p.team !== "lobos")
      .map((p) => ({ id: p.id, name: p.name })),
  };
}
export function packAction(g, playerId, kind, data = {}) {
  require(g.phase === "night" &&
    g.queue[0] === "alcateia", "A votação da alcateia não está aberta.");
  require(data.round ===
    g.round, "Este voto pertence a outra noite. Atualiza a partida.");
  require(packVoters(g).some(
    (p) => p.id === playerId,
  ), "Só os Lobos vivos podem participar na votação da alcateia.");
  if (!g.pack || g.pack.round !== g.round) resetPack(g);
  require(!g.pack.locked, "A decisão da alcateia já está bloqueada.");
  const state = packState(g);
  if (kind === "vote") {
    require(data.target === "none" ||
      state.targets.some(
        (p) => p.id === data.target,
      ), "A alcateia só pode escolher um jogador vivo que não seja Lobo.");
    if (g.pack.votes[playerId] !== data.target) {
      g.pack.votes[playerId] = data.target;
      g.pack.confirmations = [];
      g.pack.version++;
    }
  } else if (kind === "confirm") {
    require(state.consensus, "Todos os Lobos têm de escolher o mesmo alvo antes de bloquear o voto.");
    require(data.version ===
      g.pack.version, "A escolha mudou. Confirma novamente o consenso atual.");
    if (!g.pack.confirmations.includes(playerId))
      g.pack.confirmations.push(playerId);
    if (state.voters.every((p) => g.pack.confirmations.includes(p.id))) {
      g.pack.locked = true;
      g.pack.target = state.consensusTarget;
    }
  } else throw new Error("Ação da alcateia desconhecida.");
  recordDecision(g, kind === "vote" ? "packVote" : "packConfirm", {
    actor: playerId,
    targets: g.pack.votes[playerId] === "none" ? [] : [g.pack.votes[playerId]],
    data: {
      target: g.pack.votes[playerId],
      version: g.pack.version,
      locked: g.pack.locked,
      confirmations: [...g.pack.confirmations],
    },
  });
  g.revision++;
}
