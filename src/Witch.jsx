import React from "react";
import { Check, EyeOff, Feather } from "lucide-react";
import { Potions } from "./Potions";
import { useChoiceDraft } from "./useChoiceDraft";

function Instructions({ action }) {
  if (action.id === "cura")
    return (
      <p>
        {!action.targets.length
          ? "Esta noite não há vítimas que possas curar. Guarda a poção."
          : "Escolhe quem salvar ou guarda a poção para outra noite."}
      </p>
    );
  return (
    <p className="cure-note">
      {action.healedName ? (
        <>
          Curaste <strong>{action.healedName}</strong>. Escolhe outra pessoa ou
          guarda o veneno.
        </>
      ) : (
        "Escolhe quem envenenar ou guarda a poção para outra noite."
      )}
    </p>
  );
}

export function WitchAction({
  action,
  submit,
  busy,
  draft,
  potions,
  autoScroll = true,
}) {
  const { panel, targets, setTargets, review, setReview } = useChoiceDraft(
    action,
    draft,
    autoScroll,
  );
  const sent = action.submitted;
  const cure = action.id === "cura";
  const chosen = sent
    ? action.choice.targets
    : review === "save"
      ? []
      : targets;
  const name = action.targets.find((p) => p.id === chosen[0])?.name;
  const summary = name || (sent ? "Poção guardada" : "Guardar a poção");
  const title = cure ? "Poção curativa" : "Poção venenosa";
  return (
    <section
      className={"power-action witch-action " + action.id}
      aria-label={title}
      ref={panel}
    >
      <div className="witch-heading">
        <span>
          Bruxa ·{" "}
          {sent
            ? "Escolha confirmada"
            : review
              ? "Revê a tua escolha"
              : "É a tua vez"}
        </span>
        <h2>{title}</h2>
      </div>
      <Potions active={action.id} potions={potions} choice={action.choice} />
      {review || sent ? (
        <div
          className={
            "potion-decision " + (sent ? "power-receipt" : "power-review")
          }
          role="status"
        >
          <strong>
            {name &&
              (sent
                ? cure
                  ? "Curaste "
                  : "Envenenaste "
                : cure
                  ? "Curar "
                  : "Envenenar ")}
            <span className={sent ? "confirmed-choice" : undefined}>
              {summary}
            </span>
          </strong>
          {sent ? (
            <>
              <p>
                {name
                  ? "O frasco ficou vazio."
                  : "A poção continua disponível."}
              </p>
              <span className="potion-wait">
                <Check size={17} /> A aguardar o narrador
              </span>
            </>
          ) : (
            <>
              <p>
                {name
                  ? "Só podes usar esta poção uma vez."
                  : "Poderás usá-la noutra noite."}
              </p>
              <button
                className="primary full"
                disabled={busy}
                onClick={() => submit({ key: action.key, targets: chosen })}
              >
                <Check size={17} />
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
          <Instructions action={action} />
          {!!action.targets.length && (
            <div
              className="pack-targets"
              aria-label={cure ? "Quem salvar" : "Quem envenenar"}
            >
              {action.targets.map((p) => {
                const selected = targets[0] === p.id;
                return (
                  <button
                    key={p.id}
                    disabled={busy}
                    className={selected ? "selected" : ""}
                    aria-pressed={selected}
                    onClick={() => setTargets(selected ? [] : [p.id])}
                  >
                    <span>{p.name}</span>
                    {selected && <Check size={18} />}
                  </button>
                );
              })}
            </div>
          )}
          <div className="potion-options">
            <button
              className={action.targets.length ? "secondary" : "primary full"}
              disabled={busy}
              onClick={() => setReview("save")}
            >
              Guardar a poção
            </button>
            {!!action.targets.length && (
              <button
                className="primary"
                disabled={busy || !targets.length}
                onClick={() => setReview("use")}
              >
                Rever a minha escolha
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}

export function WitchMonitor({ state }) {
  const { step, powerTurn: turn, potions } = state;
  const actor = turn?.actors[0];
  const choice = actor?.choice;
  const target = choice?.targets[0];
  const name = state.players.find((p) => p.id === target)?.name;
  const cure = step.id === "cura";
  function jump() {
    const node = document.getElementById("witch-close");
    node.focus({ preventScroll: true });
    node.scrollIntoView({
      block: "start",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  return (
    <div className={"witch-monitor " + step.id + (turn?.ready ? " ready" : "")}>
      {potions && (
        <Potions active={step.id} potions={potions} choice={choice} />
      )}
      <div role="status" aria-atomic="true">
        <span>
          <EyeOff size={13} /> Só para ti{actor && " · " + actor.name}
        </span>
        <strong>{cure ? "Cura" : "Veneno"}</strong>
        <div>
          {!actor
            ? potions?.[step.id]
              ? "Poção já usada"
              : "Sem ação"
            : !choice
              ? "A escolher"
              : !name
                ? "Poção guardada"
                : (cure ? "Curou " : "Envenenou ") + name}
        </div>
      </div>
      {turn?.ready && (
        <button aria-controls="witch-close" onClick={jump}>
          <Feather size={15} /> Lê agora
        </button>
      )}
    </div>
  );
}
