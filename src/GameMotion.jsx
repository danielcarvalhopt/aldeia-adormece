import React, { useEffect, useRef, useState } from "react";
import { Moon, Sun, Vote, Sparkles } from "lucide-react";

import { phasePresentation } from "./phase-presentation.js";

// Only public phase information belongs in this transient announcement.
export function PhaseMoment({ state }) {
  const previous = useRef(null);
  const [moment, setMoment] = useState(null);
  const presentation = phasePresentation(state);
  const transition = state
    ? `${state.code}:${state.round}:${presentation?.key || "lobby"}`
    : null;
  const latest = useRef(presentation);
  latest.current = presentation;
  useEffect(() => {
    const before = previous.current;
    previous.current = transition;
    setMoment(null);
    if (
      !before ||
      !transition ||
      !latest.current ||
      before.split(":")[0] !== transition.split(":")[0]
    )
      return;
    const info = latest.current;
    setMoment({
      ...info,
      id: transition,
      Icon: { night: Moon, day: Sun, vote: Vote, end: Sparkles }[info.icon],
    });
    const timer = setTimeout(() => setMoment(null), 2400);
    return () => clearTimeout(timer);
  }, [transition]);
  if (!moment) return null;
  const Icon = moment.Icon;
  return (
    <div key={moment.id} className="phase-moment" role="status">
      <Icon size={28} />
      <div>
        <strong>{moment.title}</strong>
        <span>{moment.detail}</span>
      </div>
    </div>
  );
}

export function useRoomMotion(tab, code, phase) {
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
  }, [tab, code, phase]);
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
