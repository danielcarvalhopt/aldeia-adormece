import React, { useState, useRef, useEffect } from "react";
import {
  Check,
  Shield,
  Heart,
  Flame,
  Feather,
  FlaskConical,
  Eye,
} from "lucide-react";
import { role } from "./game-data";
const help = {
  cupido: "Escolhe duas pessoas para se apaixonarem. Podes ser uma delas.",
  cacador:
    "O teu último disparo. Escolhe quem levas contigo. A escolha é definitiva depois de confirmares.",
  sucessor: "Entrega a Insígnia a um dos sobreviventes.",
  desempate:
    "Escolhe quem é eliminado entre os empatados. Os votos estão fechados; a escolha só é aplicada depois de confirmares e o narrador concluir.",
  "menino-selvagem":
    "Escolhe o teu Modelo. Se morrer, passas a jogar pela alcateia.",
  vidente:
    "Escolhe quem queres investigar. O resultado chega às tuas informações secretas quando o narrador concluir esta etapa.",
  raposa:
    "Escolhe o centro do trio que queres investigar. Receberás o resultado em segredo.",
  cura: "Podes curar uma das vítimas apresentadas, ou guardar a poção.",
  veneno: "Podes envenenar uma pessoa, ou guardar a poção.",
  medium:
    "Envia uma única letra ao Médium. Só ele e o narrador recebem a mensagem.",
  ladrao:
    "Consulta as cartas de reserva e decide se queres trocar. Com duas cartas Lobo, a troca é obrigatória.",
  alfa: "Queres usar a tua maldição nesta noite? Só a podes usar uma vez.",
  herdeira: "Queres herdar a carta da pessoa eliminada?",
  apaixonados:
    "Reconheçam-se sem mostrar as vossas cartas. Confirmem separadamente que compreenderam.",
};
export function PowerAction({ action, submit, busy, autoScroll = true }) {
  const panel = useRef();
  useEffect(() => {
    if (!autoScroll) return;
    panel.current?.scrollIntoView({
      block: "start",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }, [action.key, action.submitted, autoScroll]);

  const [targets, setTargets] = useState([]),
    [reserve, setReserve] = useState(null),
    [use, setUse] = useState(false),
    [letter, setLetter] = useState(""),
    [review, setReview] = useState(false);
  const reviewPanel = useRef();
  useEffect(() => {
    if (review)
      reviewPanel.current?.scrollIntoView({
        block: "nearest",
        behavior: "instant",
      });
  }, [review]);
  const Icon =
    action.id === "cupido" || action.id === "apaixonados"
      ? Heart
      : action.id === "cacador"
        ? Flame
        : Feather;
  const select = (id) => {
    setReview(false);
    setTargets((old) =>
      old.includes(id)
        ? old.filter((x) => x !== id)
        : action.count === 1
          ? [id]
          : old.length < action.count
            ? [...old, id]
            : old,
    );
  };
  const valid =
    action.kind === "letter"
      ? /^\p{L}$/u.test(letter.trim().normalize("NFC"))
      : action.kind === "reserve"
        ? !action.forceReserve || reserve !== null
        : action.kind === "targets"
          ? targets.length === action.count ||
            (!action.mandatory && !targets.length)
          : true;
  const choice = action.submitted
    ? action.choice
    : { targets, reserve, use, letter };
  const selectedTargets = choice?.targets || [];
  const selectedReserve = choice?.reserve ?? null;
  const selectedNames = selectedTargets.map(
    (id) => action.targets?.find((p) => p.id === id)?.name,
  );
  const summary =
    action.kind === "letter"
      ? `Letra «${(choice?.letter || "").toLocaleUpperCase("pt-PT")}»`
      : action.kind === "reserve"
        ? selectedReserve === null
          ? "Manter a minha carta"
          : `Ficar com ${role(action.reserve[selectedReserve]).name}`
        : action.kind === "use"
          ? choice?.use
            ? "Usar o poder"
            : "Guardar o poder"
          : selectedTargets.length
            ? selectedNames.join(" e ")
            : action.kind === "ack"
              ? "Compreendi"
              : action.id === "cura" || action.id === "veneno"
                ? "Guardar a poção"
                : "Não usar o poder";
  return (
    <section ref={panel} className="power-action" aria-label="A tua ação">
      {["cura", "veneno"].includes(action.id) ? (
        <span
          aria-hidden="true"
          className={`elixir ${action.id} ${action.submitted && selectedTargets.length ? "poured" : ""}`}
        >
          <FlaskConical size={34} />
        </span>
      ) : action.id === "vidente" ? (
        <Eye className="seer-eye" size={28} />
      ) : (
        <Icon size={28} />
      )}
      {action.submitted ? (
        <h2>A aguardar o narrador</h2>
      ) : (
        <>
          {" "}
          <span className="eyebrow">É a tua vez</span>
          <h2>{action.title}</h2>
          {!(action.id === "veneno" && action.healedName) && (
            <p>
              {help[action.id] ||
                (action.kind === "ack"
                  ? "Consulta a tua carta e confirma que compreendeste o teu papel."
                  : `Escolhe ${action.count} ${action.count === 1 ? "pessoa" : "pessoas"}, ou passa se não quiseres usar o poder.`)}
            </p>
          )}
        </>
      )}
      {action.id === "veneno" && (
        <p className="cure-note">
          {action.healedName ? (
            <>
              Curaste <strong>{action.healedName}</strong> esta noite. Escolhe
              outra pessoa ou guarda o veneno.
            </>
          ) : action.cureUsed ? (
            "Cura usada numa noite anterior."
          ) : (
            "Ainda tens a poção curativa."
          )}
        </p>
      )}
      {action.partner && (
        <div className="lover-reveal">
          <Heart size={24} />
          <span>
            O teu par é <strong>{action.partner}</strong>
          </span>
        </div>
      )}
      {action.submitted ? (
        <div className="power-receipt" role="status">
          {action.id === "cacador" ? (
            <span className="hunter-seal" aria-hidden="true">
              <Check size={20} />
            </span>
          ) : (
            <Shield size={22} />
          )}
          <div>
            <strong>Escolha confirmada.</strong>
            <p className="confirmed-choice">{summary}</p>
          </div>
        </div>
      ) : (
        <>
          {action.kind === "targets" && (
            <>
              <div className="selection-count">
                {targets.length} de {action.count} selecionados
              </div>
              {!action.mandatory && !review && (
                <button
                  className="secondary full"
                  disabled={busy}
                  onClick={() => {
                    setTargets([]);
                    setReview(true);
                  }}
                >
                  {action.id === "cura" || action.id === "veneno"
                    ? "Guardar a poção"
                    : "Não usar o poder"}
                </button>
              )}
              <div className="pack-targets">
                {action.targets.map((p) => (
                  <button
                    key={p.id}
                    className={targets.includes(p.id) ? "selected" : ""}
                    aria-pressed={targets.includes(p.id)}
                    disabled={busy}
                    onClick={() => select(p.id)}
                  >
                    <span>{p.name}</span>
                    {targets.includes(p.id) && <Check size={17} />}
                  </button>
                ))}
              </div>
            </>
          )}
          {action.kind === "reserve" && (
            <div className="reserve-cards">
              {action.reserve.map((id, i) => (
                <button
                  key={i}
                  className={reserve === i ? "selected" : ""}
                  aria-pressed={reserve === i}
                  disabled={busy}
                  onClick={() => {
                    setReserve(reserve === i ? null : i);
                    setReview(false);
                  }}
                >
                  <img src={role(id).image} alt={role(id).name} />
                  <span>{role(id).name}</span>
                </button>
              ))}
            </div>
          )}
          {action.kind === "use" && (
            <div className="pack-targets">
              {[true, false].map((v) => (
                <button
                  key={String(v)}
                  aria-pressed={use === v}
                  className={use === v ? "selected" : ""}
                  disabled={busy}
                  onClick={() => {
                    setUse(v);
                    setReview(false);
                  }}
                >
                  {v ? "Usar o poder" : "Guardar o poder"}
                  {use === v && <Check size={17} />}
                </button>
              ))}
            </div>
          )}
          {action.kind === "letter" && (
            <label className="letter-field">
              A tua letra
              <input
                aria-label="Letra para o Médium"
                value={letter}
                maxLength={2}
                autoComplete="off"
                onChange={(e) => {
                  setLetter(e.target.value);
                  setReview(false);
                }}
              />
            </label>
          )}
          <div ref={reviewPanel} className="power-confirmation">
            {review && (
              <div className="power-review" role="status">
                {action.id === "cupido" && selectedNames.length === 2 ? (
                  <strong className="cupid-pair">
                    <span>{selectedNames[0]}</span>
                    <span className="cupid-thread" aria-label="e">
                      <Heart size={16} aria-hidden="true" />
                    </span>
                    <span>{selectedNames[1]}</span>
                  </strong>
                ) : (
                  <strong>{summary}</strong>
                )}
                <p>
                  Depois de confirmares, esta escolha não pode ser alterada.
                </p>
                <button
                  className="text-button"
                  onClick={() => setReview(false)}
                >
                  Voltar à escolha
                </button>
              </div>
            )}
            <button
              className="primary full"
              disabled={busy || !valid}
              onClick={() =>
                review || action.kind === "ack"
                  ? submit({ key: action.key, targets, reserve, use, letter })
                  : setReview(true)
              }
            >
              <Check size={18} />
              {review ? (
                <span>
                  Confirmar escolha definitiva
                  <small className="confirm-target">{summary}</small>
                </span>
              ) : action.kind === "ack" ? (
                "Compreendi"
              ) : (
                "Rever a minha escolha"
              )}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
export function PowerMonitor({ turn, state, act, busy }) {
  return (
    <section className="power-monitor">
      <h3>{turn.ready ? "Escolhas confirmadas" : "À espera dos jogadores"}</h3>
      <p>
        As escolhas são feitas nos telemóveis. Conclui o chamamento quando todos
        confirmarem.
      </p>
      {turn.actors.map((p) => (
        <div key={p.id} className="power-player">
          <div className="power-player-status">
            <strong>{p.name}</strong>
            <span>{p.submitted ? "Confirmado ✓" : "A escolher…"}</span>
          </div>
          {p.choice && (
            <p className="small muted">
              {p.choice.targets
                .map((id) => state.players.find((q) => q.id === id)?.name)
                .join(" e ") ||
                p.choice.letter ||
                (Number.isInteger(p.choice.reserve)
                  ? `Carta: ${role(state.step.reserve[p.choice.reserve]).name}`
                  : p.choice.use
                    ? "Usar o poder"
                    : ["cura", "veneno"].includes(state.step.id)
                      ? "Poção guardada"
                      : "Confirmou / passou")}
            </p>
          )}
          {p.offline && !p.submitted && (
            <details>
              <summary>Registar na app por {p.name} (sem telemóvel)</summary>
              <PowerAction
                key={`${turn.key}:${p.id}`}
                action={p.action}
                autoScroll={false}
                busy={busy}
                submit={(data) => act("manualPower", { ...data, id: p.id })}
              />
            </details>
          )}
        </div>
      ))}
    </section>
  );
}
