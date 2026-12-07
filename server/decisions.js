import { randomUUID } from "node:crypto";

// Only accepted decisions reach the persisted draft. No session tokens or raw
// client payloads belong in this history; private data stays in the host view.
export function recordDecision(
  g,
  kind,
  { actor, targets = [], detail = "", data = {} } = {},
) {
  g.decisions ??= [];
  g.historyStartedAt ??= new Date().toISOString();
  const person = (id) => {
    const p = g.players.find((p) => p.id === id);
    return {
      id,
      name: p?.name || "Desconhecido",
      role: p?.role,
      team: p?.team,
    };
  };
  g.decisions.push({
    id: randomUUID(),
    sequence: g.decisions.length + 1,
    at: new Date().toISOString(),
    round: g.round,
    phase: g.phase,
    kind,
    actor: actor ? person(actor) : { name: "Narrador" },
    targets: targets.map(person),
    detail,
    data,
  });
}
