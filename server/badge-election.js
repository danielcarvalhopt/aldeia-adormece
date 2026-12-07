import { randomUUID } from "node:crypto";
import { record } from "./audit.js";
import { recordDecision } from "./decisions.js";
const check = (ok, message) => {
  if (!ok) throw Error(message);
};
export const electionOpen = (g) => !!g.badgeElection;
export function openBadgeElection(g) {
  check(
    g.phase === "day" && !g.queue.length && !g.badgeElection,
    "A eleição não está disponível nesta etapa.",
  );
  check(
    !g.players.some((p) => p.id === g.badge && p.alive),
    "Já existe um portador da Insígnia.",
  );
  g.badgeElection = {
    key: randomUUID(),
    ballot: 1,
    candidates: g.players.filter((p) => p.alive).map((p) => p.id),
    votes: {},
  };
}
export function badgeVote(g, id, key, target) {
  const e = g.badgeElection;
  check(
    g.phase === "day" && e && key === e.key,
    "Esta eleição já não está aberta. Atualiza a partida.",
  );
  check(
    g.players.some((p) => p.id === id && p.alive && !p.jailed),
    "Só os jogadores vivos e não presos podem eleger a Insígnia.",
  );
  check(
    e.candidates.includes(target) &&
      g.players.some((p) => p.id === target && p.alive),
    "Escolhe um candidato elegível.",
  );
  const previous = e.votes[id];
  e.votes[id] = target;
  recordDecision(g, "badgeVote", {
    actor: id,
    targets: [target],
    data: { key, ballot: e.ballot, previous: previous || null },
  });
  g.revision++;
}
export function electionView(g, playerId, host = false) {
  const e = g.badgeElection;
  if (!e) return null;
  const voters = g.players.filter((p) => p.alive && !p.jailed);
  const tally = {};
  for (const p of voters)
    if (e.votes[p.id]) tally[e.votes[p.id]] = (tally[e.votes[p.id]] || 0) + 1;
  return {
    key: e.key,
    ballot: e.ballot,
    candidates: e.candidates,
    tally,
    voterCount: voters.length,
    voteCount: voters.filter((p) => e.votes[p.id]).length,
    ready: voters.every((p) => e.votes[p.id]),
    myVote: e.votes[playerId] || null,
    canVote: voters.some((p) => p.id === playerId),
    ...(host ? { votes: e.votes } : {}),
  };
}
export function closeBadgeElection(g) {
  const e = g.badgeElection;
  const v = electionView(g);
  check(
    g.phase === "day" && e && v.ready,
    "Aguarda o voto de todos os jogadores que podem votar.",
  );
  const max = Math.max(...Object.values(v.tally));
  const tied = e.candidates.filter((id) => v.tally[id] === max);
  recordDecision(g, "badgeElectionResult", {
    targets: tied,
    data: { ballot: e.ballot, tally: v.tally },
  });
  if (tied.length > 1) {
    g.badgeElection = {
      key: randomUUID(),
      ballot: e.ballot + 1,
      candidates: tied,
      votes: {},
    };
    return;
  }
  g.badge = tied[0];
  g.badgeElection = null;
  record(g, "badge", {
    targets: [g.badge],
    type: "state",
    detail: "Eleição nos dispositivos dos jogadores.",
  });
  g.log.unshift({
    text: `${g.players.find((p) => p.id === g.badge).name} recebeu a Insígnia por eleição da aldeia.`,
    round: g.round,
    phase: g.phase,
  });
}
