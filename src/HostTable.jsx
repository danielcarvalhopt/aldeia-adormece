import React from "react";
import { PrivateNotes } from "./Seer";
import { Users, EyeOff, Skull, Heart, Shield, ScrollText } from "lucide-react";
import { role, POWER_LABELS } from "./game-data";
export function causeText(c) {
  const names = (c.actors || []).map((a) => a.name).join(", ");
  if (c.caught || c.kind === "menina")
    return `Apanhada a espreitar pelos Lobos${names ? ` · ${names}` : ""}`;
  if (c.kind === "aldeia")
    return `Eliminado pela aldeia${names ? ` · votos de ${names}` : ""}`;
  if (c.kind === "desgosto") return `Desgosto pela morte de ${names}`;
  return `${POWER_LABELS[c.kind] || "Causa não registada"}${names ? ` · ${names}` : ""}`;
}
export function HostTable({ state, onCard, compact = false }) {
  const living = state.players.filter((p) => p.alive),
    fallen = state.players.length - living.length,
    wolves = living.filter((p) => p.team === "lobos").length,
    roles = [...new Set(state.players.map((p) => p.role).filter(Boolean))];
  return (
    <section
      className={`panel host-table ${compact ? "compact-table" : ""}`}
      aria-label="Estado completo da mesa"
    >
      <div className="panel-heading">
        <Users size={20} />
        <h2>A mesa do narrador</h2>
        <EyeOff size={17} />
      </div>
      <div className="table-totals">
        <span>
          <strong>{living.length}</strong>{" "}
          {living.length === 1 ? "vivo" : "vivos"}
        </span>
        <span>
          <strong>{fallen}</strong> {fallen === 1 ? "eliminado" : "eliminados"}
        </span>
        <span>
          <strong>{wolves}</strong> {wolves === 1 ? "Lobo vivo" : "Lobos vivos"}
        </span>
      </div>
      <details className="table-deck">
        <summary>Personagens atualmente em jogo</summary>
        <div>
          {roles.map((id) => (
            <button key={id} onClick={() => onCard(role(id))}>
              {role(id)?.name}
              <span>
                Vivos ·{" "}
                {state.players.filter((p) => p.role === id && p.alive).length} /{" "}
                {state.players.filter((p) => p.role === id).length}
              </span>
            </button>
          ))}
        </div>
      </details>
      <div className="table-players">
        {state.players.map((p, i) => (
          <article
            className={`table-person ${!p.alive ? "is-dead" : ""} ${p.pending ? "is-pending" : ""}`}
            key={p.id}
          >
            <div className="table-person-heading">
              <button
                className="table-card"
                aria-label={`Consultar ${role(p.role)?.name} de ${p.name}`}
                onClick={() => p.role && onCard(role(p.role))}
              >
                {p.role ? (
                  <img src={role(p.role).image} alt="" />
                ) : (
                  <Users size={20} />
                )}
              </button>
              <div>
                <h3>
                  <span>{i + 1}.</span> {p.name}
                  {p.id === state.badge && <Shield size={13} />}
                </h3>
                <p>
                  {role(p.role)?.name || "Carta por distribuir"}
                  {p.team === "lobos" && role(p.role)?.team !== "lobos"
                    ? " · convertido em Lobo"
                    : ""}
                </p>
              </div>
              <span className={`life-state ${p.alive ? "alive" : "dead"}`}>
                {p.alive ? (p.pending ? "Em risco" : "Vivo") : "Eliminado"}
              </span>
            </div>
            {p.death && (
              <div className="death-details">
                <span>
                  <Skull size={13} />{" "}
                  {p.death.phase === "night" ? "Noite" : "Dia"} {p.death.round}{" "}
                  · morreu como {role(p.death.role)?.name}
                </span>
                {p.death.causes.map((c, i) => (
                  <p key={i}>{causeText(c)}</p>
                ))}
              </div>
            )}
            {!p.alive && !p.death && (
              <p className="small muted">
                Causa não registada nesta partida antiga.
              </p>
            )}
            {p.pending && (
              <div className="pending-details">
                <strong>Eliminação pendente</strong>
                {p.pendingCauses?.map((c, i) => (
                  <p key={i}>{causeText(c)}</p>
                ))}
                <small>
                  Ainda pode ser alterada pelos poderes desta noite.
                </small>
              </div>
            )}
            {(p.lover ||
              p.model ||
              p.infected ||
              p.cursed ||
              p.jailed ||
              p.immune) && (
              <div className="table-effects">
                {p.lover && (
                  <span>
                    <Heart size={12} />{" "}
                    {state.players.find((q) => q.id === p.lover)?.name}
                  </span>
                )}
                {p.model && (
                  <span>
                    Modelo: {state.players.find((q) => q.id === p.model)?.name}
                  </span>
                )}
                {p.cursed && <span>Maldição do Alfa</span>}
                {p.infected && <span>Infetado · noite {p.infected}</span>}
                {p.jailed && <span>Preso</span>}
                {p.immune && <span>Imune</span>}
              </div>
            )}
            {!!p.powers?.length && (
              <div className="power-statuses">
                {p.powers.map((power) => (
                  <div key={power.id}>
                    <span>{power.label}</span>
                    <strong
                      className={
                        ["Usado", "Perdido"].includes(power.status)
                          ? "spent"
                          : ""
                      }
                    >
                      {power.status}
                    </strong>
                    {power.lastUse && (
                      <small>
                        Último uso:{" "}
                        {power.lastUse.phase === "night" ? "noite" : "dia"}{" "}
                        {power.lastUse.round}
                        {power.lastUse.targets.length
                          ? ` · ${power.lastUse.targets.map((t) => t.name).join(", ")}`
                          : ""}
                      </small>
                    )}
                  </div>
                ))}
              </div>
            )}
            {!compact && <PrivateNotes player={p} state={state} />}
          </article>
        ))}
      </div>
    </section>
  );
}
export function AuditHistory({ events = [] }) {
  return (
    <section className="panel audit-history">
      <h3>
        <ScrollText size={18} /> Registo privado da partida
      </h3>
      {events.length ? (
        events.map((e) => (
          <article key={e.id}>
            <span>
              {e.phase === "night" ? "Noite" : "Dia"} {e.round} ·{" "}
              {e.type === "death"
                ? "Eliminação"
                : POWER_LABELS[e.kind] || e.kind}
            </span>
            <p>
              {e.actors.map((p) => p.name).join(", ") || "Narrador"}
              {e.targets.length
                ? " → " + e.targets.map((p) => p.name).join(", ")
                : ""}
            </p>
            {e.detail && (
              <small>
                {e.type === "death"
                  ? e.detail
                      .split(", ")
                      .map((k) => POWER_LABELS[k] || k)
                      .join(" + ")
                  : e.detail}
              </small>
            )}
          </article>
        ))
      ) : (
        <p className="muted small">
          As escolhas e os poderes aparecem aqui assim que forem usados.
        </p>
      )}
    </section>
  );
}
