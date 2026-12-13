import React, { useEffect, useId, useState } from "react";

export const isPotion = (id) => id === "cura" || id === "veneno";

const shapes = {
  cura: "M67 30v17c0 12-32 15-32 48a45 45 0 0 0 90 0c0-33-32-36-32-48V30Z",
  veneno: "M67 30v20L36 81l8 40 22 17h28l22-17 8-40-31-31V30Z",
};

// A separate clip for each bottle keeps the surface horizontal while the
// glass turns. Unique ids also let the narrator open a manual choice below.
function Bottle({ kind, active, empty, saved, animate }) {
  const id = useId();
  const paint = (part) => "url(#" + id + part + ")";
  const cure = kind === "cura";
  const cork = saved || (!active && !empty);
  return (
    <svg
      viewBox="0 0 160 160"
      aria-hidden="true"
      className={[
        "elixir",
        kind,
        active && "current",
        empty && "poured",
        saved && "sealed",
        animate && "animating",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <defs>
        <clipPath id={id + "body"}>
          <path d={shapes[kind]} />
        </clipPath>
        <linearGradient id={id + "glass"} x1="0%" x2="95%" y1="0%" y2="30%">
          <stop stopColor="#b0d7e4" stopOpacity=".43" />
          <stop offset=".35" stopColor="#6d9db3" stopOpacity=".16" />
          <stop offset=".74" stopColor="#101829" stopOpacity=".8" />
          <stop offset="1" stopColor="#6e9bb8" stopOpacity=".44" />
        </linearGradient>
        <linearGradient id={id + "brew"} x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="var(--shine)" />
          <stop offset=".19" stopColor="var(--brew)" />
          <stop offset=".78" stopColor="var(--deep)" />
          <stop offset="1" stopColor="var(--brew)" />
        </linearGradient>
        <linearGradient id={id + "gold"}>
          <stop stopColor="#905f3d" />
          <stop offset=".27" stopColor="#ffe7aa" />
          <stop offset=".7" stopColor="#c48b51" />
          <stop offset="1" stopColor="#ffe3a2" />
        </linearGradient>
      </defs>
      <g fill="none" stroke="#d8ae73">
        <circle cx="80" cy="85" r="63" opacity=".33" strokeDasharray="1 5" />
        <path
          opacity=".48"
          d="M37 48A57 57 0 0 1 54 34m52 0a57 57 0 0 1 17 14M35 119a57 57 0 0 0 21 17m48 0a57 57 0 0 0 21-17"
        />
      </g>
      <path
        fill="#f3cf92"
        d="m27 48 2 6 5 2-5 1-2 7-2-7-5-1 5-2zm105 60 1 4 4 1-4 1-1 5-1-5-4-1 4-1zM117 25l1 3 3 1-3 1-1 3-1-3-3-1 3-1z"
      />
      <ellipse cx="80" cy="144" rx="39" ry="3" fill="#060f18" opacity=".7" />
      <g className="vial-turn">
        <path d={shapes[kind]} fill={paint("glass")} />
        <g clipPath={paint("body")}>
          <g className="vial-level">
            <g className="vial-liquid">
              <path
                d="M-15 80Q34 74 75 79T175 78V154H-15Z"
                fill={paint("brew")}
              />
              <path
                className="vial-wave"
                d="M-15 79Q28 85 67 79T175 81"
                fill="none"
                stroke="var(--shine)"
                strokeWidth="3"
                opacity=".73"
              />
              <g fill="var(--shine)">
                <circle className="vial-bubble" cx="54" cy="111" r="2.2" />
                <circle className="vial-bubble" cx="102" cy="104" r="1.8" />
                <circle className="vial-bubble" cx="63" cy="122" r="1.3" />
                <circle cx="110" cy="92" r="1.4" />
                <circle cx="94" cy="119" r="1.4" />
              </g>
            </g>
          </g>
          {!cure && (
            <path
              d="M64 50 54 84l12 54-22-17-8-40Zm32 0 10 34-12 54 22-17 8-40Z"
              fill="#e1cfff"
              opacity=".18"
            />
          )}
        </g>
        <path
          d={shapes[kind]}
          fill="none"
          stroke="#e9e9d8"
          strokeWidth="2"
          opacity=".84"
          strokeLinejoin="round"
        />
        <path
          d={
            cure
              ? "M71 48C71 64 42 65 42 94m3 13q3 10 11 15"
              : "M71 48v5L43 83l3 15m3 12 2 7 11 9"
          }
          stroke="#fff"
          opacity=".64"
          strokeWidth="3.6"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d={cure ? "M115 106q-4 13-16 20" : "M116 88l-6 28-12 9"}
          stroke="#fff"
          opacity=".36"
          strokeWidth="2"
          fill="none"
          strokeLinecap="round"
        />
        <g fill={paint("gold")} stroke="#764524" strokeWidth=".8">
          {cork && (
            <g className="vial-cork">
              <path d="M65 13Q80 8 95 13l-4 18H69Z" fill="#a96c43" />
              <ellipse cx="80" cy="13" rx="15" ry="4" fill="#efb87c" />
              <path d="m69 17 2 10h5l-1-9Z" fill="#d8975a" stroke="none" />
              <path d="M79 21h2m5 3h2m-5-6h1" strokeWidth="2" />
            </g>
          )}
          <rect x="61" y="26" width="38" height="9" rx="4" />
          <rect x="64" y="42" width="32" height="6" rx="2" />
        </g>
        <path
          d="M65 47Q80 65 95 47"
          fill="none"
          stroke={paint("gold")}
          strokeWidth="1.8"
        />
        <path d="m80 52 4 6-4 6-4-6z" fill="#ffe5ae" />
        <circle
          cx="80"
          cy="98"
          r="18"
          fill="#101d2ceb"
          stroke={paint("gold")}
          strokeWidth="2.2"
        />
        {cure ? (
          <path d="M76 87h8v7h7v8h-7v7h-8v-7h-7v-8h7Z" fill="#ffdfa1" />
        ) : (
          <path
            fillRule="evenodd"
            fill="#ffdfa1"
            d="M74 103a10 10 0 1 1 12 0v5h-3v-4h-2v4h-2v-4h-2v4h-3Zm-1-6a2.8 2.8 0 1 0 5.6 0 2.8 2.8 0 1 0-5.6 0Zm8.4 0a2.8 2.8 0 1 0 5.6 0 2.8 2.8 0 1 0-5.6 0Z"
          />
        )}
      </g>
      {active && !empty && !saved && !cure && (
        <g className="vial-mist" fill="none" strokeLinecap="round">
          <path d="M78 20Q69 12 81 9T86 0" stroke="#c49dff" strokeWidth="4" />
          <path d="M85 22Q95 14 84 11" stroke="#ded0fe" strokeWidth="2" />
        </g>
      )}
      {animate && empty && (
        <path
          className="vial-stream"
          d="M125 110Q138 119 136 153"
          pathLength="1"
          fill="none"
          stroke="var(--shine)"
          strokeWidth="5"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

export function Potions({ potions, active, choice }) {
  // A restored receipt is already settled, even on a different device.
  const [settled, setSettled] = useState(!!choice);
  const animate = !!choice && !settled;
  useEffect(() => {
    if (!animate) return;
    if (
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      document.hidden
    ) {
      setSettled(true);
      return;
    }
    const timer = setTimeout(() => setSettled(true), 1250);
    return () => clearTimeout(timer);
  }, [animate]);
  return (
    <div className="potions" aria-label="Poções da Bruxa">
      {["cura", "veneno"].map((kind) => {
        const current = active === kind;
        const decision = current ? choice : null;
        const empty = potions?.[kind] || !!decision?.targets.length;
        const saved = decision && !empty;
        return (
          <div
            key={kind}
            className={"potion " + kind + (current ? " active" : "")}
          >
            <Bottle
              kind={kind}
              active={current}
              empty={empty}
              saved={saved}
              animate={current && animate}
            />
            <span>
              {kind === "cura" ? "Cura" : "Veneno"} ·{" "}
              {empty ? "Usada" : saved ? "Guardada" : "Disponível"}
            </span>
          </div>
        );
      })}
    </div>
  );
}
