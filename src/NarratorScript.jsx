import { isPotion } from "./Potions";
import React from "react";
import { publicEvents } from "./Chapter";
import { isBond } from "./Bond";
import { Feather, EyeOff, ArrowRight } from "lucide-react";
const list = new Intl.ListFormat("pt-PT");
function closingCue(step, pack, turn) {
  if (isBond(step.id) || isPotion(step.id) || step.id === "vidente") {
    if (!turn) return "Lê após uma breve pausa";
    if (turn.ready) return "Lê agora";
    if (step.id === "vidente") return "Lê quando a Vidente confirmar";
    if (isPotion(step.id)) return "Lê quando a Bruxa confirmar";
    return step.id === "cupido"
      ? "Lê quando o Cupido confirmar"
      : "Lê quando os dois confirmarem";
  }
  if (!step.enabled || pack?.empty) return "Lê após uma breve pausa";
  if (pack) return pack.locked ? "Lê agora" : "Lê quando todos confirmarem";
  if (!turn) return "Lê após uma breve pausa";
  return turn.ready ? "Lê agora" : "Lê após a confirmação";
}
export default function NarratorScript({ state, children }) {
  const step = state.step;
  const bond = isBond(step?.id);
  const witch = isPotion(step?.id);
  const seer = step?.id === "vidente";
  const guided = !!step && step.id !== "alcateia";
  const ready = state.pack?.locked || (guided && state.powerTurn?.ready);
  const news =
    state.phase === "day" && !step && !state.badgeElection
      ? publicEvents(state)
      : [];
  let say = step?.script?.say || [],
    close = step?.script?.close;
  if (!step) {
    if (state.badgeElection)
      say = [
        "A aldeia elege o portador da Insígnia. Cada pessoa viva e não presa escolhe no seu telemóvel.",
        "Cada participante elegível tem um voto nesta eleição. Em caso de empate, voltamos a votar entre os candidatos empatados.",
      ];
    else if (state.phase === "vote")
      say = state.runoff
        ? [
            "A votação terminou empatada. Vamos votar novamente entre os suspeitos.",
          ]
        : [
            "A aldeia vai votar. Escolham quem acreditam ser um Lobo.",
            "Podem mudar o voto até eu encerrar a votação.",
          ];
    else if (state.voted) {
      const deaths = state.players.filter(
        (p) => p.death?.phase === "day" && p.death.round === state.round,
      );
      say = [
        "A aldeia tomou a sua decisão.",
        deaths.length
          ? `Hoje, ${list.format(deaths.map((p) => p.name))} ${deaths.length === 1 ? "morreu" : "morreram"}.`
          : "A votação terminou sem eliminar ninguém.",
        "A aldeia adormece. Todos fecham os olhos.",
      ];
    } else {
      const deaths = state.players.filter(
        (p) => p.death?.phase === "night" && p.death.round === state.round,
      );
      // The public infection announcement already names the victim.
      const otherDeaths = deaths.filter(
        (p) => !state.morning?.infections?.includes(p.name),
      );
      say = [
        "A aldeia acorda.",
        ...(otherDeaths.length
          ? [
              `Esta noite, ${list.format(otherDeaths.map((p) => p.name))} ${otherDeaths.length === 1 ? "morreu" : "morreram"}.`,
            ]
          : deaths.length
            ? []
            : ["Esta noite, a aldeia acordou sem vítimas."]),
        "Observem os vossos vizinhos. Falem das vossas suspeitas. Todos os que podem participar têm direito a defender-se.",
      ];
    }
  }
  if (news.length) say.splice(-1, 0, ...news.map(([, text]) => text));
  return (
    <section
      key={`${step?.id || state.phase}:${state.round}`}
      className="narrator-script"
      aria-label="Guião para ler em voz alta"
    >
      <div className="script-label">
        <Feather size={17} />
        <strong>Lê em voz alta</strong>
        {step?.number > 0 && (
          <span>
            {step.number} / {step.total}
          </span>
        )}
      </div>
      {step?.introduction && (
        <blockquote className="script-intro">{step.introduction}</blockquote>
      )}
      {say.map((line) => (
        <blockquote
          key={line}
          className={
            news.some(([, text]) => line === text) ? "spoken-event" : undefined
          }
        >
          {line}
        </blockquote>
      ))}
      {step && (!step.enabled || (guided && !state.powerTurn)) && (
        <div className="script-private inactive-call">
          <EyeOff size={16} />
          <p>
            <strong>Poder indisponível · Só para ti</strong>
            <br />
            Faz o chamamento habitual. Não há escolhas a aguardar.
          </p>
        </div>
      )}
      {step?.enabled && (!guided || state.powerTurn) && (
        <details className="script-help">
          <summary>Instruções privadas</summary>
          <p>{step.description}</p>
        </details>
      )}
      {children}
      {close && (
        <div
          className={"script-close" + (ready ? " ready" : "")}
          id={
            bond
              ? "bond-close"
              : witch
                ? "witch-close"
                : seer
                  ? "seer-close"
                  : state.pack
                    ? "pack-close"
                    : "role-close"
          }
          tabIndex={guided || state.pack ? -1 : undefined}
        >
          <span>{closingCue(step, state.pack, state.powerTurn)}</span>
          <blockquote>{close}</blockquote>
        </div>
      )}
      {step && (
        <div className="script-next">
          <ArrowRight size={14} /> A seguir: {step.nextTitle}
        </div>
      )}
    </section>
  );
}
