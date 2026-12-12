import React from "react";
import { Feather, EyeOff, ArrowRight } from "lucide-react";
export default function NarratorScript({ state }) {
  const step = state.step;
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
          ? `Hoje, ${deaths.map((p) => p.name).join(" e ")} ${deaths.length === 1 ? "morreu" : "morreram"}.`
          : "A votação terminou sem eliminar ninguém.",
        "A aldeia adormece. Todos fecham os olhos.",
      ];
    } else {
      const deaths = state.players.filter(
        (p) => p.death?.phase === "night" && p.death.round === state.round,
      );
      say = [
        "A aldeia acorda.",
        deaths.length
          ? `Esta noite, ${deaths.map((p) => p.name).join(", ")} ${deaths.length === 1 ? "morreu" : "morreram"}.`
          : "Esta noite, a aldeia acordou sem vítimas.",
        "Observem os vossos vizinhos. Falem das vossas suspeitas. Todos os que podem participar têm direito a defender-se.",
      ];
    }
  }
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
      {say.map((line, i) => (
        <blockquote key={i}>{line}</blockquote>
      ))}
      {step && !step.enabled && (
        <div className="script-private inactive-call">
          <EyeOff size={16} />
          <p>
            <strong>Poder indisponível · Só para ti</strong>
            <br />
            Faz o chamamento habitual. Não há escolhas a aguardar.
          </p>
        </div>
      )}
      {step?.enabled && (
        <details className="script-help">
          <summary>Instruções privadas</summary>
          <p>{step.description}</p>
        </details>
      )}
      {close && (
        <div className="script-close">
          <span>
            {!step.enabled
              ? "Lê após uma breve pausa"
              : step.id === "alcateia"
                ? "Depois de todos bloquearem o voto"
                : "Depois de receberes a confirmação e concluíres a etapa"}
          </span>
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
