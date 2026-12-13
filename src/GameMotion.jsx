import React, { useEffect } from "react";
import { Moon, Sun, Vote, Sparkles } from "lucide-react";
import { dayAnnouncement } from "./phase-announcement.js";

// Keep phase announcements in the same header slot as the lobby caption.
export function PhaseMoment({ state }) {
  const { phase, round } = state;
  const day = dayAnnouncement(state);
  const phaseInfo = {
    night: [Moon, "Noite", "A aldeia adormece."],
    day: [Sun, state.voted ? "Resultado" : "Dia", day.title],
    vote: [Vote, state.runoff ? "Desempate" : "Votação", "A aldeia decide."],
    verdict: [Vote, "Veredicto", "Aguarda o anúncio do narrador."],
    ended: [Sparkles, "Fim da partida", "Os segredos vêm à luz."],
  }[phase];
  const [Icon, label, title] = phaseInfo || [];
  return (
    <div className="eyebrow phase-moment" role="status" aria-atomic="true">
      {phaseInfo ? (
        <span key={label + round}>
          <Icon size={14} aria-hidden="true" />
          {label}
          {phase !== "ended" && " " + round}
          <span className="phase-caption"> · {title}</span>
        </span>
      ) : state.isHost ? (
        "O teu lugar é contar a história"
      ) : (
        "Há um segredo entre nós"
      )}
    </div>
  );
}

export function useRoomMotion(tab, code) {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = document.querySelector(".room-content");
    const motion = el?.animate(
      [
        { opacity: 0.35, transform: "translateY(7px)" },
        { opacity: 1, transform: "translateY(0)" },
      ],
      { duration: 260, easing: "cubic-bezier(.2,.7,.2,1)" },
    );
    return () => motion?.cancel();
  }, [tab, code]);
}

export function cardTilt(event) {
  if (
    event.pointerType !== "mouse" ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return;
  const el = event.currentTarget,
    box = el.getBoundingClientRect();
  el.style.setProperty(
    "--tilt-x",
    `${(-(event.clientY - box.top - box.height / 2) / box.height) * 10}deg`,
  );
  el.style.setProperty(
    "--tilt-y",
    `${((event.clientX - box.left - box.width / 2) / box.width) * 12}deg`,
  );
  el.style.setProperty(
    "--shine-x",
    `${((event.clientX - box.left) / box.width) * 100}%`,
  );
}
export function clearCardTilt(event) {
  event.currentTarget.style.setProperty("--tilt-x", "0deg");
  event.currentTarget.style.setProperty("--tilt-y", "0deg");
}
