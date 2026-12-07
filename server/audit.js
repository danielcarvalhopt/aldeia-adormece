import { randomUUID } from "node:crypto";
import { POWER_LABELS, role } from "../src/game-data.js";
export function cause(g, kind, actors = []) {
  return {
    kind,
    actors: actors.map((id) => {
      const p = g.players.find((p) => p.id === id);
      return { id, name: p?.name || "Desconhecido", role: p?.role };
    }),
  };
}
export function record(
  g,
  kind,
  { actors = [], targets = [], detail = "", type = "power" } = {},
) {
  g.events ??= [];
  const snapshot = (ids) =>
    ids.map((id) => {
      const p = g.players.find((p) => p.id === id);
      return {
        id,
        name: p?.name || "Desconhecido",
        role: p?.role,
        team: p?.team,
      };
    });
  g.events.unshift({
    id: randomUUID(),
    at: new Date().toISOString(),
    round: g.round,
    phase: g.phase,
    kind,
    type,
    actors: snapshot(actors),
    targets: snapshot(targets),
    detail,
  });
}
export function scheduleDeath(g, id, source) {
  if (!g.pending.includes(id)) g.pending.push(id);
  g.pendingCauses ??= {};
  (g.pendingCauses[id] ??= []).push(source);
}
export function cancelDeath(g, id, kinds) {
  // A cura não apaga uma causa independente, como o veneno ou o Judas.
  g.pendingCauses ??= {};
  const existing = g.pendingCauses[id];
  if (existing) {
    g.pendingCauses[id] = existing.filter((c) => !kinds.includes(c.kind));
    if (g.pendingCauses[id].length) return;
  }
  g.pending = g.pending.filter((p) => p !== id);
  delete g.pendingCauses[id];
}
const powers = {
  lobeco: ["alcateia"],
  "lobo-alfa": ["alcateia", "alfa"],
  "lobo-vermelho": ["alcateia", "lobo-vermelho"],
  "lobo-judas": ["alcateia", "lobo-judas"],
  vidente: ["vidente"],
  bruxa: ["cura", "veneno"],
  policia: ["prisao", "imunidade"],
  cupido: ["cupido"],
  careto: ["careto"],
  inquisidor: ["inquisidor"],
  raposa: ["raposa"],
  cacador: ["cacador"],
  ladrao: ["ladrao"],
  "menino-selvagem": ["menino-selvagem"],
  javali: ["javali"],
  menina: ["menina"],
  medium: ["medium"],
  ratazana: ["ratazana"],
  herdeira: ["herdeira"],
  bebado: ["bebado"],
};
const once = new Set([
  "alfa",
  "cura",
  "veneno",
  "prisao",
  "imunidade",
  "cupido",
  "careto",
  "inquisidor",
  "cacador",
  "ladrao",
  "menino-selvagem",
  "herdeira",
]);
export function powerStatus(g, p) {
  const ids = [...(powers[p.role] || [])];
  if (p.team === "lobos" && !ids.includes("alcateia")) ids.unshift("alcateia");
  return ids.map((id) => {
    const uses = (g.events || []).filter(
      (e) =>
        e.type === "power" &&
        e.kind === id &&
        e.actors.some((a) => a.id === p.id),
    );
    let status = "Disponível";
    if (id === "raposa" && p.used?.raposa) status = "Perdido";
    else if ((once.has(id) && p.used?.[id]) || (id === "cacador" && p.shot))
      status = "Usado";
    else if (id === "lobo-vermelho" && g.wolfDied) status = "Perdido";
    else if (id === "bebado" && g.round > 1)
      status = "Primeira votação terminada";
    else if (id === "cacador" && !p.alive) {
      status = g.queue?.includes("cacador")
        ? g.choices?.submissions?.[p.id] && g.choices.key?.endsWith(":cacador")
          ? "Disparo confirmado"
          : "Disparo pendente"
        : "Eliminado";
    } else if (!p.alive) status = "Eliminado";
    else if (id === "inquisidor" && p.team === "lobos")
      status = "Bloqueado: é Lobo";
    else if (
      g.pending.includes(p.id) &&
      [
        "vidente",
        "raposa",
        "prisao",
        "imunidade",
        "careto",
        "inquisidor",
        "medium",
      ].includes(id)
    )
      status = "Bloqueado esta noite";
    else if (id === "medium" && g.round === 1)
      status = "A partir da segunda noite";
    else if (["javali", "menina", "ratazana", "bebado"].includes(id))
      status = "Passivo";
    else if (id === "menino-selvagem" && p.model) status = "Modelo escolhido";
    return {
      id,
      label: POWER_LABELS[id] || role(id)?.name || id,
      status,
      uses: uses.length,
      lastUse: uses[0] || null,
    };
  });
}
