import GuideActions from "./GuideActions";
import React, { useEffect, useState } from "react";
import { Shield, Check, ArrowRight } from "lucide-react";
export default function BadgeElection({ state, send, act, busy, dock }) {
  const e = state.badgeElection;
  const [target, setTarget] = useState("");
  useEffect(() => setTarget(""), [e?.key, e?.myVote]);
  if (!e) return null;
  const candidates = state.players.filter((p) => e.candidates.includes(p.id));
  return (
    <section className="panel badge-election" aria-label="Eleição da Insígnia">
      <Shield size={28} />
      <h2>
        {e.ballot > 1
          ? "Desempate da eleição da Insígnia."
          : "Quem recebe a Insígnia?"}
      </h2>
      <p>
        {e.ballot > 1
          ? "Houve empate. Todos voltam a votar apenas entre os candidatos empatados."
          : "Cada pessoa viva e não presa tem um voto. O eleito terá voto duplo e decidirá os empates da aldeia."}
      </p>
      <p role="status">
        {e.voteCount} de {e.voterCount} jogadores elegíveis votaram.
      </p>
      <div className="vote-options">
        {candidates.map((p) =>
          state.isHost || !e.canVote ? (
            <div className="election-result" key={p.id}>
              <span>{p.name}</span>
              <strong>{e.tally[p.id] || 0}</strong>
            </div>
          ) : (
            <button
              key={p.id}
              className={(target || e.myVote) === p.id ? "selected" : ""}
              disabled={busy}
              onClick={() => setTarget(p.id)}
            >
              <span>{p.name}</span>
              <span>
                {e.tally[p.id] || 0} votos{" "}
                {(target || e.myVote) === p.id && <Check size={16} />}
              </span>
            </button>
          ),
        )}
      </div>
      {!state.isHost && e.canVote && (
        <button
          className="primary full"
          disabled={busy || !target || target === e.myVote}
          onClick={() => send({ type: "badgeVote", key: e.key, target })}
        >
          {e.myVote ? "Atualizar escolha" : "Votar para a Insígnia"}
        </button>
      )}
      {!state.isHost && state.me?.jailed && (
        <p>
          Estás preso e não podes votar hoje. A eleição continua com os
          restantes jogadores.
        </p>
      )}
      {state.isHost && (
        <>
          {state.players
            .filter((p) => p.alive && !p.jailed && p.offline)
            .map((p) => (
              <label key={p.id}>
                Voto de {p.name} · sem telemóvel
                <select
                  disabled={busy}
                  value={e.votes[p.id] || ""}
                  onChange={(event) =>
                    event.target.value &&
                    act("manualBadgeVote", {
                      id: p.id,
                      key: e.key,
                      target: event.target.value,
                    })
                  }
                >
                  <option value="">Ainda não votou</option>
                  {candidates.map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.name}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          <GuideActions dock={dock}>
            <button
              className="primary full"
              disabled={busy || !e.ready}
              onClick={() => act("closeBadgeElection")}
            >
              {e.ready ? "Concluir eleição" : "À espera dos jogadores"}
              <ArrowRight size={18} />
            </button>
            <button
              className="secondary full"
              disabled={busy}
              onClick={() => act("cancelBadgeElection")}
            >
              Cancelar eleição
            </button>
          </GuideActions>
        </>
      )}
    </section>
  );
}
