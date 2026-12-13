import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Check, EyeOff, Feather, LockKeyhole } from "lucide-react";
import { role } from "./game-data";
import { RoleEmblem } from "./RoleEmblem";
import { useChoiceDraft } from "./useChoiceDraft";
import "./role-action.css";

const titles = {
  cacador: "O último disparo",
  careto: "A troca do Careto",
  raposa: "O faro da Raposa",
  inquisidor: "A acusação",
  "lobo-vermelho": "A segunda caçada",
  "lobo-judas": "A traição",
  alfa: "A maldição do Alfa",
  herdeira: "A herança",
  ladrao: "Cartas de reserva",
  "menino-selvagem": "O teu Modelo",
  prisao: "Prisão",
  imunidade: "Imunidade",
  medium: "Uma letra para o Médium",
  sucessor: "Passar a Insígnia",
};
const help = {
  cacador: "Mesmo eliminado, escolhes já quem levas contigo. Não há defesa.",
  sucessor: "Escolhe quem recebe a Insígnia e o poder de desempatar.",
  desempate: "A decisão é tua. Escolhe qual dos empatados será eliminado.",
  "menino-selvagem":
    "Não podes votar no teu Modelo enquanto fores Aldeão. Se morrer, passas a Lobo.",
  raposa:
    "Escolhe o centro de três vizinhos vivos. Se nenhum for Lobo, perdes o faro.",
  medium: "Envia uma única letra. Só o Médium e o narrador recebem a mensagem.",
  javali:
    "Ao amanhecer, a aldeia saberá se há algum Lobo ao teu lado entre os jogadores vivos.",
  menina:
    "Podes espreitar durante a ação dos Lobos. Se te descobrirem, morres no lugar da vítima.",
  "lobo-vermelho":
    "Escolhe uma segunda vítima. Perdes este poder quando morrer um Lobo.",
  "lobo-judas": "Podes eliminar outro Lobo esta noite.",
  prisao:
    "Quem prenderes não pode falar nem votar no próximo dia. Só podes prender uma vez.",
  imunidade:
    "Quem protegeres não pode receber votos no próximo dia. Só podes proteger uma vez.",
  careto:
    "Escolhe duas pessoas para trocarem de carta. Podes incluir-te na troca.",
};

function instructions({ id, count, victimName, forceReserve }) {
  switch (id) {
    case "inquisidor":
      return `Acusa ${count === 1 ? "uma pessoa" : count + " pessoas"}. ${count === 1 ? "Se acertares" : "Se acertares em pelo menos dois Lobos"}, a aldeia vence. Se falhares, morres.`;
    case "ladrao":
      return forceReserve
        ? "As duas cartas são Lobos. Tens de escolher uma."
        : "Escolhe uma das reservas ou mantém a tua carta.";
    case "alfa":
      return `A alcateia escolheu ${victimName}. Podes transformar a vítima em Lobo em vez de a matar.`;
    case "herdeira":
      return `A aldeia eliminou ${victimName}. Podes herdar essa carta antes de conheceres a identidade.`;
    default:
      return help[id];
  }
}

function describe(action, choice) {
  switch (action.kind) {
    case "ack":
      return "Compreendi";
    case "letter":
      return `Letra «${choice.letter}»`;
    case "reserve":
      return Number.isInteger(choice.reserve)
        ? `Ficar com ${role(action.reserve[choice.reserve]).name}`
        : "Manter a minha carta";
    case "use":
      if (action.id === "alfa")
        return choice.use
          ? `Amaldiçoar ${action.victimName}`
          : "Guardar a maldição";
      return choice.use
        ? `Herdar a carta de ${action.victimName}`
        : "Manter a minha carta";
    default:
      return (
        choice.targets
          .map((id) => action.targets.find((p) => p.id === id)?.name)
          .join(" e ") || "Não usar o poder"
      );
  }
}

function explanation(action, choice) {
  if (action.kind === "use") {
    if (!choice.use)
      return action.id === "alfa"
        ? "A vítima não será amaldiçoada."
        : "A identidade da pessoa eliminada será revelada sem troca.";
    return action.id === "alfa"
      ? "A vítima passa a Lobo e gastas a única maldição."
      : "Só vais conhecer a nova carta depois de confirmares.";
  }
  if (action.kind === "targets" && !choice.targets.length)
    return "Vais passar esta noite sem usar o poder.";
  switch (action.id) {
    case "desempate":
      return "A tua decisão elimina esta pessoa e não pode ser alterada.";
    case "sucessor":
      return "Depois de confirmares, não podes mudar de sucessor.";
    case "careto":
      return "A troca é definitiva. Só os envolvidos podem consultar as novas cartas.";
    case "inquisidor":
      return "Se a acusação falhar, morres.";
    case "raposa":
      return "O resultado ficará disponível em privado.";
    case "prisao":
      return "Não poderá falar nem votar no próximo dia.";
    case "imunidade":
      return "Não poderá receber votos no próximo dia.";
    case "medium":
      return "Depois de enviares, não podes substituir a letra.";
    default:
      return "Depois de confirmares, não podes mudar a escolha.";
  }
}

function Trio({ people, centre, confirmed }) {
  const pos = people.findIndex((p) => p.id === centre);
  if (pos < 0) return null;
  return (
    <div className="role-trio" aria-label="Trio a investigar">
      {[-1, 0, 1].map((offset) => (
        <span
          key={offset}
          className={confirmed && offset === 0 ? "confirmed-choice" : undefined}
        >
          {people[(pos + offset + people.length) % people.length].name}
        </span>
      ))}
    </div>
  );
}

function Letter({ value, setValue, review, busy }) {
  return (
    <label className="letter-field">
      A tua letra
      <input
        aria-label="Letra para o Médium"
        value={value || ""}
        autoComplete="off"
        autoCapitalize="characters"
        enterKeyHint="done"
        maxLength={2}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (
            event.key === "Enter" &&
            !event.nativeEvent.isComposing &&
            review
          ) {
            event.preventDefault();
            review();
          }
        }}
        disabled={busy}
      />
      {value && !busy && !review && (
        <span role="alert">Escreve uma só letra.</span>
      )}
    </label>
  );
}

export function RoleAction({ action, submit, busy, draft, autoScroll = true }) {
  const { id, kind, submitted: sent } = action;
  // A single selection slot is enough for a letter, a reserve index or a
  // yes/no choice. Like target IDs, they stay in the local per-call draft.
  const {
    panel,
    targets: selection,
    setTargets: setSelection,
    review,
    setReview,
  } = useChoiceDraft(action, draft, autoScroll);
  const [wasSent] = useState(sent);
  const [exposed, setExposed] = useState(false);
  const reserveHidden = kind === "reserve" && !exposed;
  const privateContent = sent || review ? "a escolha" : "as reservas";
  useEffect(() => {
    if (!exposed) return;
    const hide = () => {
      if (document.hidden) setExposed(false);
    };
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, [exposed]);
  useLayoutEffect(() => {
    if (!autoScroll && (review || exposed))
      panel.current.scrollIntoView({ block: "start", behavior: "instant" });
  }, [review, exposed, panel, autoScroll]);
  const first = selection[0];
  const letter =
    kind === "letter"
      ? (first || "").trim().normalize("NFC").toLocaleUpperCase("pt-PT")
      : "";
  const choice = sent
    ? action.choice
    : {
        targets: kind === "targets" && review !== "skip" ? selection : [],
        ...(kind === "reserve" && review !== "skip" && { reserve: first }),
        ...(kind === "use" && { use: first }),
        ...(kind === "letter" && { letter }),
      };
  const skipped =
    (kind === "targets" && !choice.targets.length) ||
    (kind === "reserve" && !Number.isInteger(choice.reserve)) ||
    (kind === "use" && !choice.use);
  const summary = describe(action, choice);
  const valid =
    kind === "letter"
      ? /^\p{L}$/u.test(letter)
      : kind === "targets"
        ? selection.length === action.count
        : kind === "use" || kind === "reserve"
          ? first !== undefined
          : true;
  const choose = (target) =>
    setSelection((old) =>
      old.includes(target)
        ? old.filter((x) => x !== target)
        : action.count === 1
          ? [target]
          : old.length < action.count
            ? [...old, target]
            : old,
    );
  const stage = sent
    ? skipped
      ? "saved"
      : "sealed"
    : review
      ? "checking"
      : "choosing";
  const send = () => submit({ key: action.key, ...choice });
  const trio = id === "raposa" && choice.targets.length > 0 && (
    <Trio people={action.targets} centre={choice.targets[0]} confirmed={sent} />
  );
  const options =
    kind === "targets"
      ? action.targets
      : kind === "use"
        ? [
            { id: true, name: "Usar o poder" },
            { id: false, name: "Guardar o poder" },
          ]
        : [];
  return (
    <section
      className={`power-action role-action ${id}-action`}
      ref={panel}
      data-power={id}
      aria-label="A tua ação"
    >
      <div className="role-heading">
        <span>
          {sent
            ? "A aguardar o narrador"
            : review && !reserveHidden
              ? "Revê a tua escolha"
              : "É a tua vez"}
        </span>
        <h2>{sent ? "Escolha confirmada" : titles[id] || action.title}</h2>
      </div>
      <RoleEmblem
        id={id}
        stage={stage}
        animate={sent ? !wasSent && !skipped : review === "new"}
      />
      {reserveHidden ? (
        <div className="role-concealed">
          <p>
            {sent || review
              ? "A escolha está oculta."
              : "As cartas estão ocultas."}{" "}
            Confirma que ninguém está a espreitar.
          </p>
          <button className="primary full" onClick={() => setExposed(true)}>
            <LockKeyhole size={16} />
            Revelar {privateContent}
          </button>
        </div>
      ) : sent || review ? (
        <div className={sent ? "power-receipt" : "power-review"} role="status">
          {trio || (
            <div
              className={
                "role-summary" + (summary.length > 20 ? " long-summary" : "")
              }
            >
              {sent && id === "cacador" && (
                <span
                  className={"hunter-seal" + (wasSent ? " restored" : "")}
                  aria-hidden="true"
                >
                  <Check size={19} />
                </span>
              )}
              <strong className={sent ? "confirmed-choice" : undefined}>
                {summary}
              </strong>
            </div>
          )}
          <p>
            {sent
              ? kind === "ack"
                ? "Podes voltar a fechar os olhos."
                : "O narrador vai concluir a etapa."
              : explanation(action, choice)}
          </p>
          {!sent && (
            <>
              <button className="primary full" disabled={busy} onClick={send}>
                <Check size={17} />
                <span>
                  {busy ? "A enviar…" : "Confirmar escolha definitiva"}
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
          <p>{instructions(action)}</p>
          {kind === "ack" ? (
            <button className="primary full" disabled={busy} onClick={send}>
              <Check size={17} />
              {busy ? "A enviar…" : "Compreendi"}
            </button>
          ) : (
            <>
              {kind === "reserve" && (
                <div className="reserve-cards">
                  {action.reserve.map((r, i) => (
                    <button
                      key={i}
                      aria-pressed={first === i}
                      disabled={busy}
                      className={first === i ? "selected" : ""}
                      onClick={() => setSelection(first === i ? [] : [i])}
                    >
                      <img src={role(r).image} alt="" />
                      <span>{role(r).name}</span>
                    </button>
                  ))}
                </div>
              )}
              {kind === "letter" && (
                <Letter
                  value={first}
                  setValue={(value) => setSelection([value])}
                  review={valid && !busy ? () => setReview("new") : null}
                  busy={busy}
                />
              )}
              {options.length > 0 && (
                <div className="pack-targets">
                  {options.map((p) => {
                    const selected = selection.includes(p.id);
                    return (
                      <button
                        key={String(p.id)}
                        className={selected ? "selected" : ""}
                        aria-pressed={selected}
                        disabled={
                          busy ||
                          (!selected &&
                            kind === "targets" &&
                            action.count > 1 &&
                            selection.length === action.count)
                        }
                        onClick={() =>
                          kind === "use" ? setSelection([p.id]) : choose(p.id)
                        }
                      >
                        <span>{p.name}</span>
                        {selected && <Check size={17} />}
                      </button>
                    );
                  })}
                </div>
              )}
              <div className="role-options">
                {trio}
                {kind === "targets" && action.count > 1 && (
                  <div className="selection-count" role="status">
                    {selection.length} de {action.count} selecionados
                  </div>
                )}
                <div className="role-buttons">
                  {kind === "targets" && !action.mandatory && (
                    <button
                      className="secondary"
                      disabled={busy}
                      onClick={() => setReview("skip")}
                    >
                      Não usar o poder
                    </button>
                  )}
                  {kind === "reserve" && !action.forceReserve && (
                    <button
                      className="secondary"
                      disabled={busy}
                      onClick={() => setReview("skip")}
                    >
                      Manter a minha carta
                    </button>
                  )}
                  <button
                    className="primary"
                    disabled={busy || !valid}
                    onClick={() => setReview("new")}
                  >
                    Rever a minha escolha
                  </button>
                </div>
              </div>
            </>
          )}
        </>
      )}
      {exposed && (
        <button className="text-button" onClick={() => setExposed(false)}>
          Ocultar {privateContent}
        </button>
      )}
    </section>
  );
}

function privateStatus(state, actor) {
  const { step } = state;
  if (!actor) return "Sem ação";
  const choice = actor.choice;
  if (!choice) return actor.offline ? "Regista a escolha" : "A aguardar";
  if (step.id === "medium") return "Letra selada";
  if (step.id === "ladrao")
    return Number.isInteger(choice.reserve)
      ? "Vai trocar de carta"
      : "Mantém a carta";
  if (step.id === "alfa")
    return choice.use ? "Amaldiçoar " + step.victimName : "Maldição guardada";
  if (step.id === "herdeira")
    return choice.use
      ? "Herdar a carta de " + step.victimName
      : "Mantém a carta";
  if (!step.count) return "Confirmou";
  return (
    choice.targets
      .map((id) => state.players.find((p) => p.id === id)?.name)
      .join(" e ") || "Passou esta noite"
  );
}

export function RoleMonitor({ state }) {
  const { step, powerTurn: turn } = state;
  const actor = turn?.actors[0];
  const ready = !!turn?.ready;
  const [wasReady] = useState(ready);
  const box = useRef(null);
  const choice = actor?.choice;
  const passed =
    ready &&
    (step.id === "ladrao"
      ? !Number.isInteger(choice.reserve)
      : ["alfa", "herdeira"].includes(step.id)
        ? !choice.use
        : step.count > 0 && !choice.targets.length);
  const jump = () => {
    const target = document.getElementById("role-close");
    if (!target) return;
    target.focus({ preventScroll: true });
    target.scrollIntoView({
      block: "start",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  };
  useLayoutEffect(() => {
    // Multi-name confirmations can exceed the normal strip height.
    const element = box.current;
    const panel = element.closest(".guided-call");
    if (!panel) return;
    const measure = () =>
      panel.style.setProperty(
        "--monitor-height",
        element.offsetHeight + 12 + "px",
      );
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => {
      observer.disconnect();
      panel.style.removeProperty("--monitor-height");
    };
  }, []);
  return (
    <div
      className={"role-monitor" + (ready ? " ready" : "")}
      data-power={step.id}
      ref={box}
    >
      <RoleEmblem
        id={step.id}
        stage={!ready ? "choosing" : passed ? "saved" : "sealed"}
        animate={ready && !wasReady && !passed}
      />
      <div role="status" aria-atomic="true">
        <span>
          <EyeOff size={13} /> Só para ti{actor && " · " + actor.name}
        </span>
        <strong>{privateStatus(state, actor)}</strong>
      </div>
      {ready && (
        <button aria-controls="role-close" onClick={jump}>
          <Feather size={15} />
          Lê agora
        </button>
      )}
    </div>
  );
}
