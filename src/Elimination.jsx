import React, { useEffect, useRef, useState } from "react";
import { EFFECT_DURATION, createClawRenderer } from "./claw-renderer.js";
import { Skull, RotateCcw } from "lucide-react";

// A theatrical motif for every elimination, never an indication of its cause.
export function ClawEffect({ speed = 1 }) {
  const canvas = useRef(null);
  useEffect(() => {
    let cancelled = false,
      frame = 0,
      draw;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const stop = () => {
      cancelAnimationFrame(frame);
      draw?.(EFFECT_DURATION);
    };
    const onMotion = () => {
      if (motion.matches) stop();
    };
    const onVisibility = () => {
      if (document.hidden) stop();
    };
    motion.addEventListener("change", onMotion);
    document.addEventListener("visibilitychange", onVisibility);
    draw = createClawRenderer(canvas.current);
    if (motion.matches || document.hidden) {
      stop();
    } else {
      const start = performance.now();
      const tick = (now) => {
        if (cancelled) return;
        const t = Math.min(EFFECT_DURATION, ((now - start) / 1000) * speed);
        draw(t);
        if (t < EFFECT_DURATION) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      motion.removeEventListener("change", onMotion);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [speed]);
  return (
    <span className="claw-effect" aria-hidden="true">
      <canvas className="claw-canvas" ref={canvas} width="780" height="850" />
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
