import React, { useState } from "react";
import { Skull, RotateCcw } from "lucide-react";

// A theatrical motif for every elimination, never an indication of its cause.
export function ClawEffect() {
  return (
    <span className="claw-effect" aria-hidden="true">
      <svg className="wolf-claw" viewBox="0 0 240 300">
        <path
          className="claw-paw"
          d="M36 48 Q75 12 119 42 Q154 9 184 51 L206 97 158 142 63 117Z"
        />
        {[0, 1, 2].map((i) => (
          <path
            key={i}
            className="claw-nail"
            transform={`translate(${i * 43} ${i * 9})`}
            d="M52 83 Q89 105 82 147 L56 205 Q64 144 38 119Z"
          />
        ))}
      </svg>
      <svg className="claw-wounds" viewBox="0 0 240 300">
        {[0, 1, 2].map((i) => (
          <path
            key={i}
            transform={`translate(${i * 43} ${i * 9})`}
            d="M64 72 Q91 133 56 221 L65 150Z"
          />
        ))}
      </svg>
      <span className="blood-drips">
        {[0, 1, 2, 3].map((i) => (
          <i key={i} style={{ "--drop": i }} />
        ))}
      </span>
    </span>
  );
}

export function EliminationNotice({ state }) {
  const [replay, setReplay] = useState(0);
  const deaths = state.announcedDeaths || [];
  if (!deaths.length || !["day", "ended"].includes(state.phase)) return null;
  return (
    <section className="elimination-notice" aria-label="Eliminações anunciadas">
      <div className="elimination-heading">
        <Skull size={22} />
        <div>
          <span className="eyebrow">Dia {state.round} · A aldeia perdeu</span>
          <h2>{deaths.map((p) => p.name).join(" · ")}</h2>
        </div>
      </div>
      <div
        className="fallen-cards"
        key={`${state.round}:${deaths.map((p) => p.id).join()}:${replay}`}
      >
        {deaths.map((p) => (
          <div className="fallen-card" key={p.id}>
            <span className="fallen-emblem" aria-hidden="true">
              ☾
            </span>
            <ClawEffect />
            <strong>{p.name}</strong>
            <span>Eliminado</span>
          </div>
        ))}
      </div>
      <p>
        {state.phase === "ended"
          ? "A história terminou. Os segredos podem agora ser revelados."
          : "As suas histórias ficam na aldeia. Os sobreviventes continuam a jogar."}
      </p>
      <button className="text-button" onClick={() => setReplay((n) => n + 1)}>
        <RotateCcw size={15} /> Repetir anúncio
      </button>
    </section>
  );
}
