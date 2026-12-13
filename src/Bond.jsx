import { useChoiceDraft } from "./useChoiceDraft";
import React, { useEffect, useLayoutEffect, useState } from "react";
import {
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  Feather,
  Heart,
  X,
} from "lucide-react";

export const isBond = (id) => id === "cupido" || id === "apaixonados";

// Both sides draw towards the centre. The two halves stay apart until the
// server accepts the pair or a lover explicitly opens their private message.
function Thread({ bound, animate }) {
  return (
    <span
      aria-hidden="true"
      className={
        "cupid-pair" + (bound ? " bound" : "") + (animate ? " tying" : "")
      }
    >
      <span className="cupid-thread">
        <svg viewBox="0 0 124 98" fill="none" stroke="currentColor">
          <circle cx="62" cy="49" r="44" strokeDasharray="1 5" />
          <circle cx="62" cy="49" r="38" opacity=".35" />
          <path
            d="M62 2l2 5 5 1-5 2-2 5-2-5-5-2 5-1zM62 96l-2-5-5-1 5-2 2-5 2 5 5 2-5 1z"
            fill="currentColor"
          />
          <g className="heart-wings" strokeWidth="1.7" strokeLinejoin="round">
            <path d="M62 71C55 64 37 53 37 40C37 27 53 23 62 36" />
            <path d="M62 71C69 64 87 53 87 40C87 27 71 23 62 36" />
          </g>
          <path
            className="heart-sparks"
            d="M14 30l-7-3m9 41-6 4m100-42 7-3m-9 41 6 4"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </span>
    </span>
  );
}

function CupidChoice({ action, submit, busy, draft, autoScroll = true }) {
  const { panel, targets, setTargets, review, setReview } = useChoiceDraft(
    action,
    draft,
    autoScroll,
  );
  const [alreadySent] = useState(action.submitted);
  const sent = action.submitted;
  const ids = sent ? action.choice.targets : targets;
  const names = ids.map((id) => action.targets.find((p) => p.id === id)?.name);
  const pair = names.join(" e ");

  function select(id) {
    setTargets((old) =>
      old.includes(id)
        ? old.filter((item) => item !== id)
        : old.length < 2
          ? [...old, id]
          : old,
    );
  }
  return (
    <section
      ref={panel}
      className="power-action bond-action cupid-action"
      aria-label="A escolha do Cupido"
    >
      {review || sent ? (
        <div
          className={
            sent
              ? "power-receipt bond-result"
              : "power-review bond-result" +
                (review === "new" ? " drawing" : "")
          }
          role="status"
        >
          <span className="bond-label">
            {sent
              ? "Cupido · Escolha confirmada"
              : "Cupido · Revê a tua escolha"}
          </span>
          <Thread bound={sent} animate={sent && !alreadySent} />
          <h2 className={sent ? "confirmed-choice" : ""}>{pair}</h2>
          {sent ? (
            <>
              <p>
                O teu laço está feito. O narrador vai chamar os Apaixonados.
              </p>
              <span className="bond-wait">
                <Check size={17} /> A aguardar o narrador
              </span>
            </>
          ) : (
            <>
              <p>Depois de confirmares, não podes mudar o par.</p>
              <button
                className="primary full"
                disabled={busy}
                onClick={() => submit({ key: action.key, targets })}
              >
                <Heart size={17} aria-hidden="true" />
                <span>
                  Confirmar escolha definitiva
                  <small className="confirm-target">{pair}</small>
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
          <span className="bond-label">
            <Heart size={16} /> É a tua vez
          </span>
          <h2>{action.title}</h2>
          <p>Escolhe duas pessoas para se apaixonarem. Podes ser uma delas.</p>
          <div className="pack-targets" aria-label="Escolher o par">
            {action.targets.map((p) => {
              const picked = targets.indexOf(p.id);
              return (
                <button
                  key={p.id}
                  className={picked >= 0 ? "selected" : ""}
                  aria-pressed={picked >= 0}
                  disabled={busy || (picked < 0 && targets.length === 2)}
                  onClick={() => select(p.id)}
                >
                  <span>{p.name}</span>
                  <i
                    aria-hidden="true"
                    data-order={picked >= 0 ? picked + 1 : ""}
                  />
                </button>
              );
            })}
          </div>
          <div className="cupid-draft">
            <div className="cupid-slots" aria-live="polite">
              {[0, 1].map((i) =>
                ids[i] ? (
                  <button
                    key={i}
                    aria-label={"Retirar " + names[i]}
                    disabled={busy}
                    onClick={() => select(ids[i])}
                  >
                    <span>{names[i]}</span>
                    <X size={15} />
                  </button>
                ) : (
                  <span key={i}>{i + 1}.ª pessoa</span>
                ),
              )}
            </div>
            <button
              className="primary full"
              disabled={busy || ids.length !== 2}
              onClick={() => setReview("new")}
            >
              Rever a minha escolha
            </button>
          </div>
        </>
      )}
    </section>
  );
}

function LoverReveal({ action, submit, busy }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const conceal = () => {
      if (document.hidden) setOpen(false);
    };
    document.addEventListener("visibilitychange", conceal);
    return () => document.removeEventListener("visibilitychange", conceal);
  }, []);
  useLayoutEffect(() => {
    setOpen(false);
  }, [action.submitted]);
  return (
    <section className="power-action bond-action" aria-label="Os Apaixonados">
      <div
        className={"bond-result " + (action.submitted ? "power-receipt" : "")}
      >
        <span className="bond-label">
          <EyeOff size={15} />{" "}
          {action.submitted || open ? "Só para ti" : "É a tua vez · Só para ti"}
        </span>
        <Thread
          bound={open || action.submitted}
          animate={open && !action.submitted}
        />
        {open ? (
          <div className="lover-reveal" role="status">
            <span>O teu par é</span>
            <strong>{action.partner}</strong>
          </div>
        ) : (
          <h2>{action.submitted ? "Par confirmado" : "Os Apaixonados"}</h2>
        )}
        {open ? (
          <>
            <p>
              Reconheçam-se sem mostrar as cartas. Se um morrer, o outro morre
              de desgosto.
            </p>
            {!action.submitted && (
              <button
                className="primary full"
                disabled={busy}
                onClick={() => submit({ key: action.key, targets: [] })}
              >
                <Check size={17} />
                Compreendi
              </button>
            )}
            <button className="text-button" onClick={() => setOpen(false)}>
              <EyeOff size={16} />
              Ocultar o meu par
            </button>
          </>
        ) : action.submitted ? (
          <>
            <div className="bond-wait">
              <Check size={17} />A aguardar o narrador
            </div>
            <button className="text-button" onClick={() => setOpen(true)}>
              <Eye size={16} />
              Rever o meu par
            </button>
          </>
        ) : (
          <>
            <p>Certifica-te de que só tu consegues ver o ecrã.</p>
            <button className="primary full" onClick={() => setOpen(true)}>
              <Eye size={17} />
              Revelar o meu par
            </button>
          </>
        )}
      </div>
    </section>
  );
}

export function BondAction(props) {
  return props.action.id === "cupido" ? (
    <CupidChoice {...props} />
  ) : (
    <LoverReveal {...props} />
  );
}

export function BondProgress({ state }) {
  const turn = state.powerTurn;
  const cupid = state.step.id === "cupido";
  const count = turn.actors.filter((p) => p.submitted).length;
  const total = turn.actors.length;
  const ready = turn.ready;
  const to = ready ? "bond-close" : "bond-monitor";
  function jump() {
    const node = document.getElementById(to);
    node.focus({ preventScroll: true });
    node.scrollIntoView({
      block: "start",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  return (
    <div className={"bond-progress" + (ready ? " ready" : "")}>
      <div role="status" aria-atomic="true">
        <span className="bond-counter">
          {count}/{total}
        </span>
        <div>
          <strong>{cupid ? "Cupido" : "Apaixonados"}</strong>
          <span>
            {ready
              ? cupid
                ? "Escolha confirmada"
                : "Ambos confirmaram"
              : count === 1
                ? "Falta uma confirmação"
                : "A aguardar"}
          </span>
        </div>
      </div>
      <button onClick={jump} aria-controls={to}>
        {ready ? (
          <>
            <Feather size={15} />
            Lê agora
          </>
        ) : (
          <>
            Ver
            <ChevronDown size={16} />
          </>
        )}
      </button>
      <i
        aria-hidden="true"
        style={{ transform: "scaleX(" + count / total + ")" }}
      />
    </div>
  );
}

export function BondRecord({ state }) {
  const turn = state.powerTurn;
  const cupid = state.step.id === "cupido";
  const [alreadySent] = useState(turn.ready);
  const choice = turn.actors[0].choice;
  return (
    <div className="bond-record" id="bond-monitor" tabIndex={-1}>
      <span className="bond-label">
        <EyeOff size={14} /> Só para ti
      </span>
      {cupid ? (
        <>
          <div className="bond-person">
            <span>{turn.actors[0].name} · Cupido</span>
            <small>{turn.ready ? "Confirmou" : "A escolher"}</small>
          </div>
          {choice ? (
            <div className="host-pair">
              <Thread bound animate={!alreadySent} />
              <strong>
                {choice.targets
                  .map((id) => state.players.find((p) => p.id === id)?.name)
                  .join(" e ")}
              </strong>
            </div>
          ) : (
            <p>O par só aparece aqui depois da confirmação.</p>
          )}
        </>
      ) : (
        turn.actors.map((p) => (
          <div
            className={"bond-person" + (p.submitted ? " acknowledged" : "")}
            key={p.id}
          >
            <span>{p.name}</span>
            <small>
              {p.submitted ? (
                <>
                  <Check size={14} />
                  Confirmou
                </>
              ) : (
                "A aguardar"
              )}
            </small>
          </div>
        ))
      )}
    </div>
  );
}
