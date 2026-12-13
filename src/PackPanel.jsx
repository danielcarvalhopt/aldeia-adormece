import React, { useLayoutEffect, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  EyeOff,
  Feather,
  LockKeyhole,
  Moon,
  Shield,
  Undo2,
} from "lucide-react";
import NarratorScript from "./NarratorScript";
import "./pack.css";

function targetName(pack, id) {
  return id === "none"
    ? "Não atacar"
    : pack.targets.find((p) => p.id === id)?.name || "A decidir";
}

export function packReminder({ pack, isHost, me }) {
  if (isHost)
    return pack.locked
      ? "Etapa pronta · voltar ao guião"
      : "Votação em curso · voltar ao guião";
  if (pack.locked) return "Decisão fechada · voltar à partida";
  if (pack.revokedCount) return "O alvo mudou · voltar à votação";
  if (pack.confirmations.includes(me.id))
    return "Voto confirmado · voltar à votação";
  return "É a tua vez · voltar à votação";
}

function summary({ pack, isHost, seen, players }) {
  const count = pack.voters.length;
  const votes = Object.values(pack.votes);
  const choices = new Set(votes).size;
  const confirmed = pack.confirmations.length;
  const missing = count - confirmed;
  const target = targetName(pack, pack.consensusTarget);
  if (pack.empty)
    return ["locked empty", "Não há Lobos vivos", "Faz a pausa habitual."];
  // Only the narrator can see a substitution. Keep the actual ballots
  // unchanged below, including in the case of a no-attack consensus.
  if (isHost && seen && pack.locked) {
    const girl = players.find((p) => p.alive && p.role === "menina");
    if (girl) return ["locked", "A Menina foi vista", "Vítima · " + girl.name];
  }
  if (pack.locked)
    return [
      "locked",
      "Decisão bloqueada",
      target + " · " + confirmed + "/" + count,
    ];
  if (pack.consensus)
    return [
      "unanimous",
      "Consenso · " + target,
      missing === 1
        ? "Falta 1 confirmação"
        : "Faltam " + missing + " confirmações",
    ];
  if (pack.revokedCount)
    return [
      "revoked",
      "O alvo mudou",
      pack.revokedCount === 1
        ? "1 confirmação anulada"
        : pack.revokedCount + " confirmações anuladas",
    ];
  if (choices > 1)
    return ["", "Sem consenso", choices + " escolhas diferentes"];
  return [
    "",
    "Em votação",
    votes.length + " de " + count + (count === 1 ? " voto" : " votos"),
  ];
}

// The ring follows the accepted ballot, so restoring a tab never replays a seal.
function PackSeal({ pack }) {
  const Icon =
    pack.locked && !pack.empty ? LockKeyhole : pack.revokedCount ? Undo2 : Moon;
  return (
    <span className="pack-seal" aria-hidden="true">
      <svg viewBox="0 0 48 48" className="pack-orbit">
        <circle cx="24" cy="24" r="20" />
        <circle cx="24" cy="24" r="20" pathLength="100" />
        <circle
          cx="24"
          cy="24"
          r="16.5"
          pathLength="100"
          style={{
            strokeDashoffset:
              100 -
              (100 * pack.confirmations.length) / (pack.voters.length || 1),
          }}
        />
      </svg>
      <Icon size={18} strokeWidth={2} />
    </span>
  );
}

function jumpTo(id) {
  const section = document.getElementById(id);
  if (!section) return;
  section.focus({ preventScroll: true });
  const root = section.closest(".room-content");
  const footer = section
    .closest(".narrative-panel")
    ?.querySelector(".step-footer");
  // When the folded ballot fits, keep the table shortcut intact. The extra
  // bottom padding of the mobile scrollport is not a reason to scroll.
  if (
    root &&
    footer &&
    section.closest(".pack-folded") &&
    matchMedia("(max-width: 700px)").matches &&
    footer.getBoundingClientRect().bottom + root.scrollTop <=
      root.getBoundingClientRect().bottom
  ) {
    root.scrollTop = 0;
    return;
  }
  section.scrollIntoView({
    block: "start",
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "instant"
      : "smooth",
  });
}

function PackControls({ state, busy, send, initial, onJump }) {
  const { pack, isHost, me } = state;
  const [status, title, detail] = summary(state);
  const confirmed = pack.confirmations.includes(me?.id);
  const closing = isHost && pack.locked;
  return (
    <div className="pack-controls">
      <div
        className={
          "consensus-status " +
          status +
          (pack.locked && !initial.locked ? " sealed-now" : "")
        }
      >
        <PackSeal pack={pack} />
        <div role="status" aria-atomic="true" className="pack-summary">
          <strong>{title}</strong>
          <p>{detail}</p>
        </div>
        <button
          className="pack-jump"
          aria-controls={closing ? "pack-close" : "pack-votes"}
          onClick={() => onJump(closing ? "pack-close" : "pack-votes")}
        >
          {closing ? (
            <>
              <Feather size={16} />
              {pack.empty ? "Fecho" : "Lê agora"}
            </>
          ) : (
            <>
              Votos
              <ChevronDown size={16} />
            </>
          )}
        </button>
      </div>
      {!isHost && (
        <button
          className="primary full pack-confirm"
          disabled={busy || !pack.consensus || pack.locked || confirmed}
          onClick={() =>
            send({
              type: "packConfirm",
              round: pack.round,
              version: pack.version,
            })
          }
        >
          {pack.locked ? (
            <LockKeyhole size={16} />
          ) : confirmed ? (
            <Check size={17} />
          ) : (
            <Shield size={17} />
          )}
          {pack.locked
            ? "Voto bloqueado"
            : confirmed
              ? "Confirmado · à espera dos outros"
              : pack.consensus
                ? "Confirmar o alvo da alcateia"
                : pack.votes[me.id]
                  ? "À espera de consenso"
                  : "Escolhe o teu voto na lista"}
        </button>
      )}
    </div>
  );
}

function VoteRow({ voter, pack, mine, initial }) {
  const vote = pack.votes[voter.id];
  // Each row is keyed by voter and target. Only a new choice gets a flash.
  const [changed] = useState(initial.version !== pack.version);
  const confirmed = pack.confirmations.includes(voter.id);
  return (
    <li className={changed ? "pack-update" : ""}>
      <span>
        {voter.name}
        {mine ? " (tu)" : ""}
      </span>
      <ArrowRight size={14} aria-hidden="true" />
      <strong className="vote-arrival">{targetName(pack, vote)}</strong>
      <span className={"pack-vote-state" + (confirmed ? " confirmed" : "")}>
        {confirmed ? (
          <Check size={16} aria-label="Confirmado" />
        ) : pack.consensus ? (
          "Por confirmar"
        ) : vote ? (
          "Votou"
        ) : (
          "Por votar"
        )}
      </span>
    </li>
  );
}

export default function PackPanel({ state, send, act, busy }) {
  const { pack, isHost } = state;
  const [initial] = useState(pack);
  const [folded, setFolded] = useState(false);
  const panel = useRef(null);
  useLayoutEffect(() => {
    if (isHost || !pack.locked || initial.locked) return;
    // Closing a long ballot removes the target grid. Don't leave the player
    // at its old scroll position looking at the back of their card.
    const root = panel.current.closest(".room-content");
    if (
      panel.current.getBoundingClientRect().top <
      (root?.getBoundingClientRect().top ?? 0)
    )
      panel.current.scrollIntoView({ behavior: "instant", block: "start" });
  }, [isHost, initial.locked, pack.locked]);
  function onJump(id) {
    // Hide the opening only when asked. Remote votes never move the script
    // while it is being read. Scroll against the updated layout.
    if (isHost && !pack.empty) setFolded(true);
    requestAnimationFrame(() => jumpTo(id));
  }
  const votes = !pack.empty && (
    <div id="pack-votes" tabIndex={-1}>
      {folded && (
        <button
          className="pack-reopen"
          onClick={() => {
            setFolded(false);
            requestAnimationFrame(() => jumpTo("pack-top"));
          }}
        >
          <BookOpen size={15} /> Voltar ao guião de abertura
        </button>
      )}
      {isHost && <h3>Votos da alcateia</h3>}
      <div className="pack-privacy">
        <EyeOff size={13} /> Só a alcateia e o narrador veem estes votos.
      </div>
      <ul className="pack-votes" aria-label="Quem votou em quem">
        {pack.voters.map((p) => (
          <VoteRow
            key={p.id + ":" + (pack.votes[p.id] || "")}
            voter={p}
            pack={pack}
            mine={p.id === state.me?.id}
            initial={initial}
          />
        ))}
      </ul>
    </div>
  );
  return (
    <section
      className={
        "pack-panel " +
        (isHost ? "pack-host" : "pack-player") +
        (folded ? " pack-folded" : "")
      }
      id="pack-top"
      ref={panel}
      tabIndex={-1}
      aria-label="Votação da alcateia"
    >
      {!isHost && <h2>A decisão da alcateia</h2>}
      <PackControls
        state={state}
        send={send}
        busy={busy}
        initial={initial}
        onJump={onJump}
      />
      {isHost ? <NarratorScript state={state}>{votes}</NarratorScript> : votes}
      {!isHost && !pack.locked && (
        <>
          <h3>O teu voto</h3>
          <div className="pack-targets">
            {[
              ...pack.targets,
              { id: "none", name: "Não atacar nesta noite" },
            ].map((p) => {
              const selected = pack.votes[state.me.id] === p.id;
              return (
                <button
                  key={p.id}
                  aria-pressed={selected}
                  className={selected ? "selected" : ""}
                  disabled={busy}
                  onClick={() =>
                    send({ type: "packVote", round: pack.round, target: p.id })
                  }
                >
                  <span>{p.name}</span>
                  <span className="pack-choice" aria-hidden="true" />
                </button>
              );
            })}
          </div>
          <p className="pack-rule">
            Podes mudar de alvo até todos confirmarem. Cada mudança anula as
            confirmações anteriores.
          </p>
        </>
      )}
      {!isHost && pack.locked && (
        <p className="pack-rule">
          Espera pelo sinal do narrador para fechar os olhos.
        </p>
      )}
      {state.isHost && pack.voters.some((p) => p.offline) && (
        <details className="manual-pack">
          <summary>Lobos sem telemóvel</summary>
          {pack.voters
            .filter((p) => p.offline)
            .map((p) => (
              <div key={p.id}>
                <label>
                  {p.name}
                  <select
                    disabled={busy || pack.locked}
                    value={pack.votes[p.id] || ""}
                    onChange={(e) =>
                      e.target.value &&
                      act("manualPackVote", {
                        id: p.id,
                        round: pack.round,
                        target: e.target.value,
                      })
                    }
                  >
                    <option value="">Registar a escolha deste Lobo</option>
                    {[...pack.targets, { id: "none", name: "Não atacar" }].map(
                      (t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ),
                    )}
                  </select>
                </label>
                <button
                  className="secondary full"
                  disabled={
                    busy ||
                    !pack.consensus ||
                    pack.locked ||
                    pack.confirmations.includes(p.id)
                  }
                  onClick={() =>
                    act("manualPackConfirm", {
                      id: p.id,
                      round: pack.round,
                      version: pack.version,
                    })
                  }
                >
                  Registar confirmação de {p.name}
                </button>
              </div>
            ))}
        </details>
      )}
    </section>
  );
}
