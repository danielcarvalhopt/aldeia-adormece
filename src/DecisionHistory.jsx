import React from "react";
import { DECISION_LABELS, gameExport } from "./history.js";
import { POWER_LABELS } from "./game-data.js";
export function ExportHistory({ state }) {
  if (!state.isHost || state.phase !== "ended") return null;
  function download() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(gameExport(state), null, 2)], {
        type: "application/json",
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `aldeia-${state.code}-historico.json`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  return (
    <div className="history-export">
      <button className="secondary" onClick={download}>
        Descarregar histórico completo (JSON)
      </button>
      <p className="small muted">
        Inclui as escolhas secretas. Guarda o ficheiro antes de começar outra
        partida.
        {!state.historyComplete && " Esta partida tem um registo parcial."}
      </p>
    </div>
  );
}
export function DecisionHistory({ state }) {
  return (
    <details className="panel decision-history">
      <summary>
        Histórico de decisões · {state.decisionHistory?.length || 0} registos
      </summary>
      <p className="small muted">
        Só o narrador vê este registo durante a partida. Inclui votos,
        alterações e escolhas de guardar poderes.
      </p>
      {!state.historyComplete && (
        <p>
          Registo parcial: as decisões anteriores à atualização não podem ser
          recuperadas.
        </p>
      )}
      {[...(state.decisionHistory || [])].reverse().map((e) => (
        <article key={e.id}>
          <small>
            #{e.sequence} ·{" "}
            {e.phase === "night"
              ? "Noite"
              : e.phase === "lobby"
                ? "Preparação"
                : "Dia"}{" "}
            {e.round || ""} · {DECISION_LABELS[e.kind] || e.kind}
          </small>
          <p>
            {e.actor.name}
            {e.targets.length
              ? ` → ${e.targets.map((p) => p.name).join(", ")}`
              : ""}
          </p>
          {e.detail && <small>{POWER_LABELS[e.detail] || e.detail}</small>}
          {e.data?.skipped && <p>Escolheu guardar / não usar o poder.</p>}
        </article>
      ))}
    </details>
  );
}
