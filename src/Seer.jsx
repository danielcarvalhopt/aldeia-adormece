import React, { useId, useLayoutEffect, useRef, useState } from "react";
import { Check, EyeOff, Feather, LockKeyhole } from "lucide-react";
import { useChoiceDraft } from "./useChoiceDraft";

// The upper lid and the edge of the mask follow the same curve. The iris
// stays round even during the first few frames of the reveal.
export function VisionEye({ open = false }) {
  const id = useId();
  const [lift, setLift] = useState(0);
  useLayoutEffect(() => {
    if (!open || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setLift(open ? 1 : 0);
      return;
    }
    const start = performance.now();
    let frame;
    function raise(now) {
      const t = Math.max(0, Math.min(1, (now - start) / 320));
      setLift(t * (2 - t));
      if (t < 1) frame = requestAnimationFrame(raise);
    }
    frame = requestAnimationFrame(raise);
    return () => cancelAnimationFrame(frame);
  }, [open]);
  const lid = `M63 80 Q150 ${145 - lift * 138} 237 80`;
  const outline = lid + " Q150 145 63 80Z";
  return (
    <svg
      className={"seer-eye " + (open ? "open" : "closed")}
      aria-hidden="true"
      viewBox="0 0 300 160"
      fill="none"
    >
      <defs>
        <radialGradient id={id + "sphere"} cx=".43" cy=".35" r=".7">
          <stop stopColor="#284f82" />
          <stop offset=".62" stopColor="#132e59" />
          <stop offset="1" stopColor="#091727" />
        </radialGradient>
        <radialGradient id={id + "iris"}>
          <stop stopColor="#0d2868" />
          <stop offset=".47" stopColor="#74f6e5" />
          <stop offset=".86" stopColor="#2781bc" />
          <stop offset="1" stopColor="#122854" />
        </radialGradient>
        <path
          id={id + "star"}
          d="M0 -9 Q1 -1 7 0 Q1 1 0 9 Q-1 1 -7 0 Q-1 -1 0 -9"
          fill="#ffdb9d"
        />
        <clipPath id={id + "lid"}>
          <path d={outline} />
        </clipPath>
      </defs>
      <g stroke="#c89d6b">
        <circle cx="150" cy="80" r="73" strokeDasharray="1 5" />
        <circle cx="150" cy="80" r="66" fill={`url(#${id}sphere)`} />
        <path
          d="M94 80a56 56 0 0 1 112 0M94 80a56 56 0 0 0 112 0"
          opacity=".42"
        />
        <path
          d="M4 80H36M264 80H296M55 60Q150 -22 245 60M55 100Q150 182 245 100"
          opacity=".65"
        />
        <path d="M143 28a9 9 0 1 0 14 0a7 7 0 1 1 -14 0" fill="#f3cf92" />
      </g>
      {[
        [48, 80, 1],
        [252, 80, 1],
        [70, 55, 0.6],
        [230, 55, 0.6],
        [150, 144, 0.65],
        [120, 44, 0.48],
        [180, 44, 0.48],
        [93, 119, 0.45],
        [207, 119, 0.45],
      ].map(([x, y, s]) => (
        <use
          key={x}
          href={"#" + id + "star"}
          transform={`translate(${x} ${y}) scale(${s})`}
        />
      ))}
      {open && (
        <g clipPath={`url(#${id}lid)`}>
          <rect x="60" y="40" width="180" height="80" fill="#f2deb4" />
          <path d={lid + " q-87 40 -174 0"} fill="#8a94b2" opacity=".4" />
          <circle
            cx="150"
            cy="78"
            r="34"
            fill={`url(#${id}iris)`}
            stroke="#101c39"
            strokeWidth="3"
          />
          {Array.from({ length: 32 }, (_, i) => (
            <path
              key={i}
              d="M149 49L150 62L151 49Z"
              transform={`rotate(${11.25 * i} 150 78)`}
              fill={i % 2 ? "#fcf4bd" : "#c5eafa"}
              opacity=".7"
            />
          ))}
          <circle
            cx="150"
            cy="78"
            r="16"
            stroke="#ffe0a2"
            strokeWidth="1.5"
            fill="#061024"
          />
          <circle cx="141" cy="68" r="5" fill="white" />
          <circle cx="157" cy="85" r="2" fill="#dbefff" />
        </g>
      )}
      <g stroke="#f4cb8a" strokeLinecap="round">
        <path d={outline} strokeWidth="2" />
        <path d={lid} strokeWidth="4" />
        <path
          d="M150 113v12M128 111l-4 10M172 111l4 10M105 104l-6 9M195 104l6 9M84 94l-7 6M216 94l7 6"
          strokeWidth="3"
        />
      </g>
    </svg>
  );
}

export function SeerAction({ action, submit, busy, draft, autoScroll = true }) {
  const { panel, targets, setTargets, review, setReview } = useChoiceDraft(
    action,
    draft,
    autoScroll,
  );
  const sent = action.submitted;
  const chosen = sent
    ? action.choice.targets
    : review === "skip"
      ? []
      : targets;
  const name = action.targets.find((p) => p.id === chosen[0])?.name;
  const summary = name || "Não usar o poder";
  return (
    <section
      ref={panel}
      className="power-action seer-action"
      aria-label="A tua ação"
    >
      <div className="seer-heading">
        <span>
          {sent
            ? "A aguardar o narrador"
            : review
              ? "Revê a tua escolha"
              : "É a tua vez"}
        </span>
        <h2>
          {sent
            ? "Escolha confirmada"
            : review
              ? name
                ? "Vais investigar"
                : "Passar esta noite"
              : "A Vidente acorda."}
        </h2>
      </div>
      <VisionEye />
      {sent || review ? (
        <div className={sent ? "power-receipt" : "power-review"} role="status">
          <strong className={sent ? "confirmed-choice" : undefined}>
            {summary}
          </strong>
          {sent ? (
            <p>
              {name
                ? "Quando o narrador avançar, podes abrir a visão em privado."
                : "Não vais receber uma visão esta noite."}
            </p>
          ) : (
            <>
              <p>Depois de confirmares, não podes mudar a escolha.</p>
              <button
                className="primary full"
                disabled={busy}
                onClick={() => submit({ key: action.key, targets: chosen })}
              >
                <Check size={18} />
                <span>
                  Confirmar escolha definitiva
                  <small className="confirm-target">{summary}</small>
                </span>
              </button>
              <button
                className="text-button"
                disabled={busy}
                onClick={() => setReview(null)}
              >
                Voltar à escolha
              </button>
            </>
          )}
        </div>
      ) : (
        <>
          <p>Escolhe uma pessoa para descobrir se é Lobo ou Aldeão.</p>
          <div className="pack-targets">
            {action.targets.map((p) => {
              const selected = targets[0] === p.id;
              return (
                <button
                  key={p.id}
                  disabled={busy}
                  aria-pressed={selected}
                  className={selected ? "selected" : ""}
                  onClick={() => setTargets(selected ? [] : [p.id])}
                >
                  <span>{p.name}</span>
                  {selected && <Check size={17} />}
                </button>
              );
            })}
          </div>
          <div className="seer-options">
            {!action.mandatory && (
              <button
                className="secondary"
                disabled={busy}
                onClick={() => setReview("skip")}
              >
                Não usar o poder
              </button>
            )}
            <button
              className="primary"
              disabled={busy || !targets.length}
              onClick={() => setReview("use")}
            >
              Rever a minha escolha
            </button>
          </div>
        </>
      )}
    </section>
  );
}

export function SeerMonitor({ state }) {
  const actor = state.powerTurn?.actors[0];
  const target = actor?.choice?.targets[0];
  const name = state.players.find((p) => p.id === target)?.name;
  const ready = state.powerTurn?.ready;
  function jump() {
    const node = document.getElementById("seer-close");
    node.focus({ preventScroll: true });
    node.scrollIntoView({
      block: "start",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  return (
    <div className={"seer-monitor" + (ready ? " ready" : "")}>
      <VisionEye />
      <div role="status" aria-atomic="true">
        <span>
          <EyeOff size={13} /> Só para ti{actor && " · " + actor.name}
        </span>
        <strong>
          {!actor
            ? "Sem ação"
            : !ready
              ? "A escolher"
              : name
                ? "Escolheu " + name
                : "Passou esta noite"}
        </strong>
      </div>
      {ready && (
        <button aria-controls="seer-close" onClick={jump}>
          <Feather size={15} /> Lê agora
        </button>
      )}
    </div>
  );
}

// Never mount a result until the person asks to see it. A backgrounded tab
// must return with the answer closed, including native modal dialogs.
function usePrivateReveal() {
  const [open, setOpen] = useState(false);
  useLayoutEffect(() => {
    if (!open) return;
    const hide = () => {
      if (document.hidden) setOpen(false);
    };
    document.addEventListener("visibilitychange", hide);
    hide();
    return () => document.removeEventListener("visibilitychange", hide);
  }, [open]);
  return [open, setOpen];
}

function Result({ vision }) {
  const wolf = vision.team === "lobos";
  return (
    <p className="vision-result" role="status">
      {vision.name} é{" "}
      <strong className={wolf ? "wolf" : "villager"}>
        {wolf ? "Lobo" : "Aldeão"}.
      </strong>
    </p>
  );
}

export function SeerAnswer({ vision, seen, markSeen, compact }) {
  const [open, setOpen] = usePrivateReveal();
  const panel = useRef(null);
  useLayoutEffect(() => {
    if (open)
      panel.current.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [open]);
  return (
    <section
      ref={panel}
      className={"seer-answer" + (compact && !open ? " compact" : "")}
      aria-label="Visão privada"
    >
      <span>
        <LockKeyhole size={13} /> Noite {vision.round} · Só para ti
      </span>
      <VisionEye open={open} />
      {open ? (
        <Result vision={vision} />
      ) : (
        <h2>{seen ? "Visão oculta" : "Tens uma resposta"}</h2>
      )}
      <button
        className={open || seen ? "secondary" : "primary"}
        onClick={() => {
          if (!open) markSeen();
          setOpen(!open);
        }}
      >
        {open ? "Ocultar a visão" : seen ? "Rever a visão" : "Revelar a visão"}
      </button>
    </section>
  );
}

export function PrivateReply({ label, title, children, onRead }) {
  const [open, setOpen] = usePrivateReveal();
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (!open) return;
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, [open]);
  return (
    <>
      <button
        aria-haspopup="dialog"
        onClick={() => {
          onRead?.();
          setOpen(true);
        }}
      >
        {label}
      </button>
      {open && (
        <dialog
          className="private-reply"
          aria-label="Resposta privada"
          ref={ref}
          onCancel={() => setOpen(false)}
        >
          <span>
            <LockKeyhole size={14} /> {title}
          </span>
          {children}
          <button className="secondary full" onClick={() => setOpen(false)}>
            Ocultar a resposta
          </button>
        </dialog>
      )}
    </>
  );
}

export function SeerDelivery({ state }) {
  const vision = state.seerFeedback;
  return (
    <div className="seer-delivery">
      <span role="status">
        <EyeOff size={16} />{" "}
        {state.feedbackOffline || vision?.offline
          ? "Resposta para transmitir"
          : "Resposta entregue"}
      </span>
      <PrivateReply
        label="Consultar em privado"
        title={"Resposta para " + state.feedbackFor}
      >
        {vision ? (
          <>
            <VisionEye open />
            <Result vision={vision} />
          </>
        ) : (
          <p>{state.feedback}</p>
        )}
      </PrivateReply>
    </div>
  );
}

export function VisionHistory({ visions }) {
  return (
    <details className="seer-history">
      <summary>Visões anteriores · {visions.length}</summary>
      {visions.map((v) => (
        <PrivateReply
          key={v.noteIndex}
          label={"Noite " + v.round}
          title={"Visão da noite " + v.round}
        >
          <VisionEye open />
          <Result vision={v} />
        </PrivateReply>
      ))}
    </details>
  );
}

export function PrivateNotes({ player, state }) {
  const notes = state.privatePlayers?.find((p) => p.id === player.id)?.notes;
  return notes?.length ? (
    <div className="private-log">
      <PrivateReply
        label={"Informações secretas · " + notes.length}
        title={"Registo privado · " + player.name}
      >
        {notes.map((note, i) => (
          <p key={i}>{note}</p>
        ))}
      </PrivateReply>
    </div>
  ) : null;
}
