import React from "react";
import { Check, Shield, Moon, ArrowRight } from "lucide-react";
export default function PackPanel({ state, send, act, busy }) {
  const pack = state.pack;
  if (!pack) return null;
  const missing = pack.voters.length - pack.confirmations.length;
  const me = state.me?.id,
    targetName = (id) =>
      id === "none"
        ? "Não atacar"
        : pack.targets.find((p) => p.id === id)?.name || "Ainda não votou";
  return (
    <section className="pack-panel" aria-label="Votação da alcateia">
      <div className="pack-heading">
        <Moon size={24} />
        <div>
          <h2>A decisão da alcateia</h2>
          <p>
            {state.isHost
              ? "Apenas tu e os Lobos vivos veem estes votos."
              : "Só a alcateia e o narrador veem estes votos."}
          </p>
        </div>
      </div>
      <div
        className={`consensus-status ${pack.locked ? "locked" : pack.consensus ? "unanimous" : ""}`}
        key={`${pack.locked}:${pack.consensus}`}
        role="status"
      >
        <Shield size={18} />
        <div>
          <strong>
            {pack.empty
              ? "Não há Lobos vivos"
              : pack.locked
                ? "Decisão bloqueada"
                : pack.consensus
                  ? "Há consenso. Falta confirmar."
                  : "Procurem o consenso."}
          </strong>
          <p>
            {pack.consensus
              ? `${targetName(pack.consensusTarget)} · ${pack.confirmations.length} de ${pack.voters.length} confirmações${missing ? (missing === 1 ? " · Falta 1" : " · Faltam " + missing) : ""}`
              : "Todos têm de escolher o mesmo alvo. Podem mudar o voto enquanto a decisão não estiver fechada."}
          </p>
        </div>
      </div>
      <ul className="pack-votes" aria-label="Quem votou em quem">
        {pack.voters.map((p) => (
          <li
            key={p.id + ":" + (pack.votes[p.id] || "")}
            className={pack.votes[p.id] ? "pack-update" : ""}
          >
            <span>
              {p.name}
              {p.id === me ? " (tu)" : ""}
            </span>
            <ArrowRight size={14} />
            <strong className="vote-arrival">
              {targetName(pack.votes[p.id])}
            </strong>
            {pack.confirmations.includes(p.id) ? (
              <Check size={16} aria-label="Confirmado" />
            ) : (
              <span className="vote-awaiting">
                {pack.votes[p.id] ? "Por confirmar" : "Por votar"}
              </span>
            )}
          </li>
        ))}
      </ul>
      {!state.isHost && (
        <>
          <button
            className="primary full pack-confirm"
            disabled={
              busy ||
              !pack.consensus ||
              pack.locked ||
              pack.confirmations.includes(me)
            }
            onClick={() =>
              send({
                type: "packConfirm",
                round: pack.round,
                version: pack.version,
              })
            }
          >
            <Shield size={17} />
            {pack.locked
              ? "Voto bloqueado"
              : pack.confirmations.includes(me)
                ? "Confirmado · à espera dos outros"
                : "Confirmar o alvo da alcateia"}
          </button>
          <h3>O teu voto</h3>
          <div className="pack-targets">
            {[
              ...pack.targets,
              { id: "none", name: "Não atacar nesta noite" },
            ].map((p) => (
              <button
                key={p.id}
                aria-pressed={pack.votes[me] === p.id}
                className={pack.votes[me] === p.id ? "selected" : ""}
                disabled={busy || pack.locked}
                onClick={() =>
                  send({ type: "packVote", round: pack.round, target: p.id })
                }
              >
                <span>{p.name}</span>
                {pack.votes[me] === p.id && <Check size={17} />}
              </button>
            ))}
          </div>
          {!pack.locked && (
            <p className="small muted pack-rule">
              Se alguém mudar de alvo, todas as confirmações são anuladas. Os
              votos só ficam bloqueados quando todos confirmarem o mesmo alvo.
            </p>
          )}
        </>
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
      {pack.locked && (
        <p className="pack-locked-note">
          {state.isHost
            ? "Podes concluir o chamamento e continuar o guião."
            : "A escolha ficou registada. Aguarda a indicação do narrador e volta a fechar os olhos."}
        </p>
      )}
    </section>
  );
}
