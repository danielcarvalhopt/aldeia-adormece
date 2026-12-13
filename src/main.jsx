import { voteSummary } from "./vote-summary";
import GuideActions from "./GuideActions";
import BadgeElection from "./BadgeElection.jsx";
import { DecisionHistory, ExportHistory } from "./DecisionHistory.jsx";
import { observeKeyboardViewport } from "./keyboard-viewport.js";
import { readNoteDraft, writeNoteDraft } from "./note-draft.js";
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Scale,
  Moon,
  Sun,
  ArrowRight,
  ArrowLeft,
  Users,
  BookOpen,
  AudioLines,
  Volume2,
  VolumeX,
  Play,
  Pause,
  X,
  Plus,
  Check,
  Copy,
  Shield,
  Eye,
  EyeOff,
  ScrollText,
  ChevronRight,
  ChevronDown,
  DoorOpen,
  Radio,
  Settings2,
  Heart,
  Skull,
  Vote,
  Clock,
  Crown,
  RotateCcw,
  WifiOff,
  ExternalLink,
  Search,
  Feather,
  Sparkles,
} from "lucide-react";
import { ROLES, role, wolfCount, MODES, NORMAL } from "./game-data";
import PackPanel, { packReminder } from "./PackPanel";
import credits from "./credits.json";
import { readSession, saveSession } from "./session";
import { readPending } from "./pending.js";
import { newCreationKey, openRoomConnection } from "./room-connection.js";
import { PowerAction, PowerMonitor, RoleMonitor } from "./PowerAction";
import PrivateScreen from "./PrivateScreen";
import { BondProgress, isBond } from "./Bond";
import NarratorScript from "./NarratorScript";
import { HostTable, AuditHistory } from "./HostTable";
import {
  PhaseMoment,
  useRoomMotion,
  cardTilt,
  clearCardTilt,
} from "./GameMotion";
import "./styles.css";
import "./bond.css";
import "./witch.css";
import "./seer.css";
import { Messages, PublicResult, FinalMoment, Transfer } from "./Chapter";
import {
  SeerMonitor,
  SeerDelivery,
  SeerAnswer,
  VisionHistory,
  PrivateNotes,
} from "./Seer";
import { isPotion, Potions } from "./Potions";
import { WitchMonitor } from "./Witch";
const img = (id) => `/assets/${id}.webp`;
function App() {
  useEffect(() => observeKeyboardViewport(window, document), []);
  const [state, setState] = useState(null),
    [session, setSession] = useState(() => {
      try {
        return readSession(
          sessionStorage,
          localStorage,
          new URLSearchParams(location.search).get("sala"),
        );
      } catch {
        return null;
      }
    }),
    [recovery] = useState(() =>
      readPending(session, new URLSearchParams(location.search).get("sala")),
    ),
    [connected, setConnected] = useState(false),
    [error, setError] = useState(""),
    [modal, setModal] = useState(
      recovery?.data.type === "join" ? recovery.data : null,
    ),
    [tab, setTab] = useState("game"),
    [detail, setDetail] = useState(null),
    [busy, setBusy] = useState(false),
    [toast, setToast] = useState("");
  useRoomMotion(tab, state?.code);
  const pendingPlayerAction =
    !state?.isHost &&
    ((state?.myAction && !state.myAction.submitted) ||
      state?.badgeElection?.canVote ||
      (state?.phase === "vote" &&
        !state.pendingTieBreak &&
        state.me?.alive &&
        !state.me?.jailed));
  // New screens and new calls start at their heading, never at the previous
  // screen's scroll offset. Live votes/submissions must not move the reader.
  const visibleTurn =
    tab === "game"
      ? state?.isHost
        ? state?.step?.id
        : state?.myAction?.key ||
          state?.badgeElection?.key ||
          (state?.pack ? `pack:${state.pack.round}` : "")
      : null;
  const lastScreen = useRef(null);
  const [guideDock, setGuideDock] = useState(null);
  const narrating =
    state?.isHost &&
    tab === "game" &&
    !["lobby", "ended"].includes(state.phase);
  const choiceDraft = useRef(null);
  const callId = state?.isHost ? state.step?.id : state?.myAction?.id;
  const privateCall = !!callId && callId !== "alcateia";
  const [lastMessage, setLastMessage] = useState(null);
  const recent = state?.me?.notices?.at(-1);
  const messageKey =
    recent && recent.round === state.round
      ? [state.code, state.me.id, state.round, state.me.notices.length].join(
          ":",
        )
      : null;
  const newMessage = !!messageKey && messageKey !== lastMessage;
  useLayoutEffect(() => {
    if (!messageKey) setLastMessage(null);
  }, [messageKey]);
  const [lastRead, setLastRead] = useState(null);
  const latest = state?.me?.visions?.at(-1);
  const vision = latest && latest.round === state.round ? latest : null;
  const visionKey = vision
    ? [state.code, state.me.id, vision.round, vision.noteIndex].join(":")
    : null;
  const unread = !!vision && lastRead !== visionKey;
  useLayoutEffect(() => {
    if (!visionKey) setLastRead(null);
  }, [visionKey]);
  const callKey = privateCall ? (state.powerTurn || state.myAction)?.key : null;
  const choosing =
    privateCall &&
    (state.isHost
      ? state.powerTurn?.actors.some((p) => p.offline && !p.submitted)
      : !state.myAction.submitted);
  useLayoutEffect(() => {
    if (!choosing || choiceDraft.current?.key !== callKey)
      choiceDraft.current = null;
  }, [choosing, callKey]);
  useLayoutEffect(() => {
    // Close the previous card before exposing a new private call.
    setDetail(null);
  }, [state?.pack?.round, callKey, state?.me?.role, state?.me?.team]);
  useLayoutEffect(() => {
    const screen = `${state?.code}:${tab}`;
    const changedScreen = lastScreen.current !== screen;
    lastScreen.current = screen;
    const content = document.querySelector(".room-content");
    if (!content) return;
    if (
      matchMedia("(max-width: 700px)").matches ||
      guideDock?.childElementCount
    )
      content.scrollTo({
        top:
          tab === "game" && choosing && !choiceDraft.current?.review
            ? choiceDraft.current?.top || 0
            : 0,
        behavior: "instant",
      });
    else
      (changedScreen
        ? document.querySelector(".room-tabs")
        : content
      )?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [
    tab,
    state?.code,
    state?.phase,
    state?.round,
    visibleTurn,
    messageKey,
    state?.me?.awaitingLetter,
  ]);
  const connection = useRef(),
    audio = useRef(),
    [music, setMusic] = useState(false),
    [volume, setVolume] = useState(0.35);
  useEffect(() => {
    try {
      saveSession(sessionStorage, localStorage, session);
    } catch {
      // The current socket still works when browser storage is disabled.
    }
  }, [session]);
  useEffect(() => {
    const client = openRoomConnection({
      initialSession: session,
      initialPending: recovery,
      setSession,
      setConnected,
      setBusy,
      setError,
      setState,
      onEntry() {
        setModal(null);
        setTab("game");
      },
    });
    connection.current = client;
    return () => client.close();
  }, []);
  useEffect(() => {
    const code = new URLSearchParams(location.search).get("sala");
    if (code && !session && !recovery) setModal({ type: "join", code });
  }, []);
  const entryForm = modal?.type === "create" || modal?.type === "join";
  useEffect(() => {
    if (!error || entryForm) return;
    const t = setTimeout(() => setError(""), 7000);
    return () => clearTimeout(t);
  }, [error, entryForm]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2500);
    return () => clearTimeout(t);
  }, [toast]);
  function send(data) {
    const sent = connection.current.send(data);
    if (sent && (data.type === "create" || data.type === "join")) {
      // An earlier invitation must not take precedence over a new request
      // when the tab reloads in the middle of recovery.
      const url = new URL(location.href);
      if (
        url.searchParams.has("sala") &&
        url.searchParams.get("sala") !== data.code
      ) {
        url.searchParams.delete("sala");
        history.replaceState(history.state, "", url);
      }
    }
    return sent;
  }
  function openForm(type) {
    setError("");
    setModal({ type });
  }
  const act = (action, data = {}) => send({ type: "action", action, data });
  async function toggleMusic() {
    if (!audio.current) {
      audio.current = new Audio("/assets/banda-sonora.mp3");
      audio.current.loop = true;
      audio.current.volume = volume;
    }
    if (music) {
      audio.current.pause();
      setMusic(false);
    } else {
      try {
        await audio.current.play();
        setMusic(true);
      } catch {
        setError("Não foi possível iniciar a banda sonora. Tenta novamente.");
      }
    }
  }
  function leave() {
    setModal({ type: "leave" });
  }
  function copy(text) {
    if (navigator.clipboard?.writeText)
      navigator.clipboard
        .writeText(text)
        .then(() => setToast("Copiado. A aldeia está à tua espera."))
        .catch(() => setToast(text));
    else setToast(text);
  }
  const blocked = busy || !connected;
  const livingCount = state?.players.filter((p) => p.alive).length;
  const deadCount = state?.players.length - livingCount;
  const showCards = () => {
    setTab("cards");
    if (!state) setModal({ type: "catalogue" });
  };
  return (
    <div
      className={`app ${state ? "in-room" : ""}`}
      data-phase={state?.phase || "welcome"}
      data-host={state?.isHost || undefined}
    >
      <header className="site-header">
        <a
          className="brand"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            if (!state) {
              setTab("game");
              setModal(null);
            } else setTab("game");
          }}
          aria-label="A Aldeia Adormece — início"
        >
          <span className="brand-mark">
            <Moon size={24} />
            <span>✦</span>
          </span>
          <span>
            A ALDEIA<span>ADORMECE</span>
          </span>
        </a>
        <nav className="desktop-nav">
          <button onClick={showCards}>As personagens</button>
          <button onClick={() => setModal({ type: "rules" })}>
            Como jogar
          </button>
        </nav>
        <div className="header-actions">
          <div className={`music-control ${music ? "playing" : ""}`}>
            <button
              onClick={toggleMusic}
              aria-label={
                music ? "Pausar banda sonora" : "Reproduzir banda sonora"
              }
              title="Banda sonora original"
            >
              {music ? <AudioLines size={18} /> : <VolumeX size={18} />}
              <span>{music ? "Som ligado" : "Banda sonora"}</span>
            </button>
            <input
              aria-label="Volume da banda sonora"
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={volume}
              onChange={(e) => {
                const v = Number(e.target.value);
                setVolume(v);
                if (audio.current) audio.current.volume = v;
              }}
            />
          </div>
          <button
            className="icon-button credits-access"
            onClick={() => setModal({ type: "credits" })}
            aria-label="Créditos e autores do jogo"
            title="Créditos e autores do jogo"
          >
            <Feather size={18} />
          </button>
          {state && (
            <button
              className="icon-button"
              onClick={leave}
              aria-label="Sair da sala"
            >
              <DoorOpen size={19} />
            </button>
          )}
        </div>
      </header>
      {!connected && (
        <div className="connection" role="status">
          <WifiOff size={16} />{" "}
          {busy && state
            ? "A recuperar a ligação e a confirmar a jogada…"
            : "A ligar à aldeia…"}
        </div>
      )}
      {!state ? (
        <Landing
          onCreate={() => openForm("create")}
          onJoin={() => openForm("join")}
          onRules={() => setModal({ type: "rules" })}
          onCard={setDetail}
          onCards={showCards}
        />
      ) : (
        <main className="room-shell">
          <div className="room-heading">
            <div>
              <PhaseMoment state={state} />
              <h1>{state.name}</h1>
            </div>
            <button
              className="room-code"
              onClick={() =>
                copy(
                  `${state.inviteBase || location.origin}/?sala=${state.code}`,
                )
              }
              title="Copiar convite"
            >
              <span>Aldeia</span>
              <strong>{state.code}</strong>
              <Copy size={16} />
            </button>
          </div>
          <div className="room-tabs">
            <button
              className={tab === "game" ? "active" : ""}
              onClick={() => setTab("game")}
            >
              {state.isHost ? <Moon size={18} /> : <Eye size={18} />}
              <span>{state.isHost ? "A partida" : "A minha carta"}</span>
            </button>
            <button
              className={tab === "cards" ? "active" : ""}
              onClick={() => setTab("cards")}
            >
              <BookOpen size={18} />
              <span>Cartas em jogo</span>
              <small>
                {state.phase === "lobby"
                  ? state.specials.length + 2
                  : Object.keys(state.deckCounts || {}).length}
              </small>
            </button>
            {state.isHost && (
              <button
                className={tab === "notes" ? "active" : ""}
                onClick={() => setTab("notes")}
              >
                <ScrollText size={18} />
                <span>Bloco de notas</span>
              </button>
            )}
            <button
              className={tab === "village" ? "active" : ""}
              onClick={() => setTab("village")}
            >
              <Users size={18} />
              <span>{state.isHost ? "A mesa" : "A aldeia"}</span>
            </button>
          </div>
          {((tab === "game" &&
            (state.pack ||
              privateCall ||
              state.me?.visions?.length > 0 ||
              state.me?.notices?.length > 0 ||
              state.feedback)) ||
            (state.isHost &&
              (privateCall || tab === "village" || tab === "notes"))) && (
            <PrivateScreen />
          )}
          {tab !== "game" &&
            (pendingPlayerAction ||
              unread ||
              newMessage ||
              state.pack ||
              (privateCall && state.isHost)) && (
              <button className="turn-reminder" onClick={() => setTab("game")}>
                <span>
                  {state.pack
                    ? packReminder(state)
                    : state.isHost
                      ? state.powerTurn?.ready
                        ? "Respostas recebidas · voltar ao guião"
                        : "Chamamento em curso · voltar ao guião"
                      : newMessage && !pendingPlayerAction
                        ? "Mensagem privada · voltar à partida"
                        : unread && !pendingPlayerAction
                          ? "Tens uma resposta · voltar à partida"
                          : "É a tua vez · tens uma ação na partida"}
                </span>
                <ArrowRight size={17} />
              </button>
            )}
          <div className="room-content">
            {narrating && (
              <button
                className="table-shortcut"
                onClick={() => setTab("village")}
              >
                <Users size={16} />
                <span>Estado completo da mesa</span>
                <strong>
                  {livingCount} {livingCount === 1 ? "vivo" : "vivos"} ·{" "}
                  {deadCount} {deadCount === 1 ? "eliminado" : "eliminados"}
                </strong>
                <ChevronRight size={15} />
              </button>
            )}
            {tab === "cards" ? (
              <Catalogue state={state} onCard={setDetail} />
            ) : tab === "notes" && state.isHost ? (
              <Notes busy={blocked} key={state.code} state={state} act={act} />
            ) : tab === "village" ? (
              <>
                {state.isHost && state.phase !== "lobby" && (
                  <HostTable state={state} onCard={setDetail} />
                )}
                <Village busy={blocked} state={state} act={act} />
              </>
            ) : state.phase === "lobby" ? (
              <Lobby state={state} act={act} busy={blocked} copy={copy} />
            ) : state.phase === "ended" ? (
              <End busy={blocked} state={state} act={act} onCard={setDetail} />
            ) : state.isHost ? (
              <Narrator
                dock={guideDock}
                choiceDraft={choiceDraft}
                state={state}
                act={act}
                busy={blocked}
                onCard={setDetail}
              />
            ) : (
              <Player
                confirming={busy}
                messageRead={!newMessage}
                readMessage={() => setLastMessage(messageKey)}
                vision={vision}
                seen={!unread}
                markSeen={() => setLastRead(visionKey)}
                choiceDraft={choiceDraft}
                state={state}
                send={send}
                onCard={setDetail}
                busy={blocked}
              />
            )}
          </div>
          {narrating && (
            <div
              className="guide-actions"
              ref={setGuideDock}
              role="group"
              aria-label="Ações do guião"
            />
          )}
        </main>
      )}
      <footer className="site-footer">
        <span>Um jogo de olhos fechados. Uma aldeia de olhos bem abertos.</span>
        <button onClick={() => setModal({ type: "credits" })}>
          O jogo & os seus autores <ArrowRight size={13} />
        </button>
      </footer>
      {!entryForm && (error || toast) && (
        <div
          className={`toast ${error ? "error" : ""}`}
          role={error ? "alert" : "status"}
        >
          {error || toast}
          <button
            aria-label="Fechar aviso"
            onClick={() => {
              setError("");
              setToast("");
            }}
          >
            <X size={16} />
          </button>
        </div>
      )}
      {modal && (
        <Modal
          title={
            {
              create: "Uma nova história.",
              join: "A tua aldeia espera por ti.",
              rules: "Primeiro, fecha os olhos.",
              credits: "O jogo e os seus autores.",
              leave: "Sair desta aldeia?",
              catalogue: "Quem vive na aldeia?",
            }[modal.type]
          }
          onClose={() => {
            connection.current.cancelEntry();
            setError("");
            setModal(null);
          }}
          wide={modal.type === "catalogue"}
        >
          {modal.type === "create" ? (
            <CreateForm
              onSubmit={(data) => send({ type: "create", ...data })}
              error={error}
              busy={busy}
              connected={connected}
            />
          ) : modal.type === "join" ? (
            <JoinForm
              initial={modal}
              error={error}
              onSubmit={(data) => send({ type: "join", ...data })}
              busy={busy}
              connected={connected}
            />
          ) : modal.type === "rules" ? (
            <Rules />
          ) : modal.type === "catalogue" ? (
            <Catalogue onCard={setDetail} />
          ) : modal.type === "credits" ? (
            <Credits />
          ) : modal.type === "leave" ? (
            <>
              <p>
                A partida continua para os outros jogadores. Guarda o código da
                aldeia. A tua sessão neste dispositivo mantém-se disponível para
                regressares.
              </p>
              <button
                className="primary full"
                onClick={() => {
                  connection.current.pause();
                  setState(null);
                  setModal(null);
                }}
              >
                Voltar ao início
              </button>
              <button
                className="text-button full"
                onClick={() => setModal(null)}
              >
                Continuar a jogar
              </button>
            </>
          ) : null}
        </Modal>
      )}
      {!state && session && (
        <button
          className="resume"
          onClick={() => send({ type: "resume", ...session })}
        >
          <RotateCcw size={16} /> Regressar à aldeia {session.code}
        </button>
      )}
      {detail && (
        <Modal title={detail.name} onClose={() => setDetail(null)}>
          <div className="role-detail">
            <img src={detail.image} alt={`Carta ${detail.name}`} />
            <div>
              <span className={`team-tag ${detail.team}`}>
                {detail.team === "lobos" ? "Alcateia" : "Aldeia"}
              </span>
              <p>{detail.description}</p>
              <p className="muted small">
                A tua identidade é um segredo. A tua capacidade de convencer os
                outros é a tua melhor arma.
              </p>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
function Landing({ onCreate, onJoin, onRules, onCard, onCards }) {
  return (
    <main>
      <section className="hero">
        <div className="hero-copy">
          <div className="story-label">
            <span /> Talasnal, Serra da Lousã · 1911
          </div>
          <h1>
            A aldeia
            <br />
            adormece<span className="title-dot">.</span>
          </h1>
          <p className="hero-subtitle">À noite, nem todos fecham os olhos.</p>
          <p className="hero-description">
            Entre os aldeões, escondem-se os lobos.
            <br className="desktop-break" /> Reúne os teus amigos. Guarda o teu
            segredo.
            <br className="desktop-break" /> E descobre em quem podes confiar.
          </p>
          <div className="hero-buttons">
            <button className="primary" onClick={onCreate}>
              <Feather size={19} /> Quero narrar <ArrowRight size={19} />
            </button>
            <button className="secondary" onClick={onJoin}>
              <Users size={19} /> Entrar na aldeia
            </button>
          </div>
          <div className="hero-meta">
            <span>
              <Users size={15} /> 8–25 jogadores
            </span>
            <span>
              <Moon size={15} /> Um narrador
            </span>
            <span>À mesma mesa</span>
          </div>
        </div>
        <div
          className="hero-art"
          aria-label="Cartas ilustradas do jogo original"
        >
          <div className="moon-orbit orbit-one" />
          <div className="moon-orbit orbit-two" />
          <span className="star star-a">✦</span>
          <span className="star star-b">✧</span>
          <span className="star star-c">✧</span>
          <span className="star star-d">·</span>
          <div className="moon-disc" />
          <div className="card-fan">
            <img
              className="fan-card fan-left"
              src={img("vidente")}
              alt="Carta da Vidente"
            />
            <img
              className="fan-card fan-right"
              src={img("bruxa")}
              alt="Carta da Bruxa"
            />
            <img
              className="fan-card fan-center"
              src={img("lobeco")}
              alt="Carta do Lobeco diante da lua"
            />
          </div>
          <div className="art-caption">
            <span /> Ninguém é quem parece. <span />
          </div>
        </div>
      </section>
      <section className="how-strip">
        <div>
          <span className="feature-symbol">
            <Feather size={23} />
          </span>
          <div>
            <h3>Uma voz guia a noite.</h3>
            <p>O narrador conduz. A aldeia decide.</p>
          </div>
        </div>
        <div>
          <span className="feature-symbol">
            <EyeOff size={23} />
          </span>
          <div>
            <h3>Um segredo em cada mão.</h3>
            <p>A tua personagem, no teu telemóvel.</p>
          </div>
        </div>
        <button onClick={onRules}>
          É a tua primeira noite?
          <span>
            Descobre como jogar <ArrowRight size={16} />
          </span>
        </button>
      </section>
      <section className="characters-section">
        <div className="section-heading">
          <div>
            <div className="eyebrow">Conhece os teus vizinhos</div>
            <h2>Todos têm algo a esconder.</h2>
          </div>
          <button className="text-button" onClick={onCards}>
            Ver as 21 personagens <ArrowRight size={17} />
          </button>
        </div>
        <div className="character-preview">
          {["lobeco", "vidente", "bruxa", "cacador", "cupido", "aldeao"].map(
            (id) => (
              <button
                className="preview-card"
                key={id}
                onClick={() => onCard(role(id))}
              >
                <div className="preview-image">
                  <img src={img(id)} alt="" loading="lazy" />
                </div>
                <h3>{role(id).name}</h3>
                <span>
                  {role(id).team === "lobos" ? "Pela alcateia" : "Pela aldeia"}{" "}
                  <ChevronRight size={12} />
                </span>
              </button>
            ),
          )}
        </div>
      </section>
    </main>
  );
}
function Modal({ title, onClose, children, wide = false }) {
  const ref = useRef(),
    closing = useRef(false),
    exitMotion = useRef();
  function dismiss() {
    if (closing.current) return;
    closing.current = true;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches)
      return onClose();
    exitMotion.current = ref.current.animate(
      [
        { opacity: 1, transform: "translateY(0) scale(1)" },
        { opacity: 0, transform: "translateY(12px) scale(.98)" },
      ],
      { duration: 160, easing: "ease-in", fill: "forwards" },
    );
    exitMotion.current.finished.then(onClose).catch(() => {});
  }
  useEffect(() => {
    const previous = document.activeElement;
    ref.current?.showModal();
    function key(e) {
      if (e.key === "Escape") {
        e.preventDefault();
        dismiss();
      }
    }
    document.addEventListener("keydown", key);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", key);
      document.body.style.overflow = overflow;
      exitMotion.current?.cancel();
      previous?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={`modal ${wide ? "wide" : ""}`}
      onClick={(e) => {
        if (e.target === ref.current) dismiss();
      }}
    >
      <div className="modal-tools">
        <button
          className="modal-close icon-button"
          aria-label="Fechar"
          onClick={dismiss}
        >
          <X size={21} />
        </button>
      </div>
      <div className="modal-inner">
        <div className="modal-emblem">
          <Moon size={24} />
        </div>
        <h2>{title}</h2>
        {children}
      </div>
    </dialog>
  );
}
function CreateForm({ onSubmit, busy, connected, error }) {
  const intent = useRef(null);
  const [name, setName] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (busy || !connected) return;
        const title = name.trim() || "A nossa aldeia";
        if (intent.current?.name !== title)
          intent.current = { name: title, createKey: newCreationKey() };
        onSubmit(intent.current);
      }}
    >
      <p>Tu contas a história. Os teus amigos tentam sobreviver-lhe.</p>
      <label>
        Nome da aldeia
        <input
          autoFocus
          readOnly={busy}
          maxLength={40}
          placeholder="A nossa aldeia"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <div className="hint">
        <Users size={19} />
        <span>
          Depois de criares a sala, partilha o código com 8 a 25 jogadores. O
          narrador não conta como jogador.
        </span>
      </div>
      {error && (
        <div className="form-error" role="alert">
          {error}
        </div>
      )}
      <button className="primary full" disabled={busy || !connected}>
        {!connected && <WifiOff size={17} aria-hidden="true" />}
        <span aria-live="polite">
          {!connected
            ? busy
              ? "A restabelecer a ligação…"
              : "A ligar…"
            : busy
              ? "A criar aldeia…"
              : "Criar aldeia"}
        </span>
        {!busy && connected && <ArrowRight size={18} />}
      </button>
    </form>
  );
}
function JoinForm({ initial, onSubmit, busy, connected, error }) {
  const [room, setRoom] = useState(initial.code || ""),
    [name, setName] = useState(initial.name || ""),
    intent = useRef(initial.joinKey ? initial : null);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (busy || !connected) return;
        const player = name.trim();
        if (intent.current?.code !== room || intent.current.name !== player)
          intent.current = {
            code: room,
            name: player,
            joinKey: newCreationKey(),
          };
        onSubmit(intent.current);
      }}
    >
      <p>Pede o código ao narrador. O teu segredo está à espera.</p>
      <label>
        Código da aldeia
        <input
          className="code-input"
          inputMode="numeric"
          pattern="[0-9]{6}"
          required
          maxLength={6}
          placeholder="000000"
          readOnly={busy}
          value={room}
          onChange={(e) => setRoom(e.target.value.replace(/\D/g, ""))}
        />
      </label>
      <label>
        Como te chamas?
        <input
          required
          maxLength={24}
          readOnly={busy}
          placeholder="O teu nome"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      {error && (
        <div className="form-error" role="alert">
          {error}
        </div>
      )}
      <button className="primary full" disabled={busy || !connected}>
        <span aria-live="polite">
          {busy
            ? connected
              ? "A entrar…"
              : "A recuperar a entrada…"
            : connected
              ? "Entrar na aldeia"
              : "A ligar à aldeia…"}
        </span>
        {!busy && connected && <ArrowRight size={18} />}
      </button>
    </form>
  );
}
function Lobby({ state, act, busy, copy }) {
  const [name, setName] = useState(""),
    n = state.players.length;
  const chooseMode = (m) =>
    act("configure", {
      mode: m,
      specials:
        m === "iniciante"
          ? ["vidente"]
          : m === "normal"
            ? ["vidente", "bruxa", "cacador"]
            : ["vidente", "bruxa", "cupido", "lobo-alfa"],
    });
  return (
    <div className="lobby-grid">
      <section className="panel lobby-main">
        <span className="status">
          <span /> A reunir a aldeia
        </span>
        <h2>
          {state.isHost
            ? "As melhores histórias começam à mesa."
            : "Já tens lugar à mesa."}
        </h2>
        <p>
          {state.isHost
            ? "Partilha o convite e espera pelos teus jogadores. As cartas só serão distribuídas quando iniciares a partida."
            : "Enquanto os outros chegam, conhece as cartas em jogo. A tua identidade será revelada quando o narrador iniciar a partida."}
        </p>
        <div className="invitation">
          <span>Código da aldeia</span>
          <strong>
            {state.code.slice(0, 3)} {state.code.slice(3)}
          </strong>
          <button
            className="secondary"
            onClick={() =>
              copy(`${state.inviteBase || location.origin}/?sala=${state.code}`)
            }
          >
            <Copy size={16} /> Copiar convite
          </button>
        </div>
        <div className="players-heading">
          <h3>À volta da mesa</h3>
          <span>{n} / 25 jogadores</span>
        </div>
        <div className="lobby-players">
          {state.players.map((p, i) => (
            <div className="lobby-person" key={p.id}>
              <span className="avatar">{p.name.slice(0, 1).toUpperCase()}</span>
              <span>{p.name}</span>
              {state.isHost ? (
                <button
                  className="icon-button"
                  disabled={busy}
                  onClick={() => act("remove", { id: p.id })}
                  aria-label={`Remover ${p.name}`}
                >
                  <X size={14} />
                </button>
              ) : state.me?.id === p.id ? (
                <small>Tu</small>
              ) : (
                <Check size={14} />
              )}
            </div>
          ))}
          {n === 0 && (
            <div className="empty-players">
              <Users size={28} />
              <span>
                A aldeia ainda está em silêncio.
                <br />
                Convida o primeiro jogador.
              </span>
            </div>
          )}
        </div>
        {state.isHost && (
          <details className="add-physical">
            <summary>Alguém joga com cartas físicas?</summary>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!busy && name.trim() && act("add", { name })) setName("");
              }}
            >
              <input
                aria-label="Nome do jogador presencial"
                placeholder="Nome do jogador"
                value={name}
                maxLength={24}
                onChange={(e) => setName(e.target.value)}
              />
              <button
                className="secondary"
                disabled={!name.trim() || busy}
                aria-label="Adicionar jogador"
              >
                <Plus size={20} />
              </button>
            </form>
            <p className="small muted">
              Adiciona quem não usa telemóvel. O narrador terá de lhe indicar a
              personagem em segredo.
            </p>
          </details>
        )}
      </section>
      <aside className="lobby-settings">
        <div className="panel">
          <div className="panel-heading">
            <Settings2 size={19} />
            <h3>Escolhe a tua história</h3>
          </div>
          <div className="mode-list">
            {MODES.map((m) => (
              <button
                key={m.id}
                disabled={!state.isHost || busy}
                className={`mode-option ${state.mode === m.id ? "selected" : ""}`}
                onClick={() => chooseMode(m.id)}
              >
                <span className="radio-dot" />
                <span>
                  <strong>{m.name}</strong>
                  <small>{m.description}</small>
                </span>
                {state.mode === m.id && <Check size={18} />}
              </button>
            ))}
          </div>
          <p className="small muted">
            {MODES.find((m) => m.id === state.mode)?.detail}
          </p>
          {state.isHost && state.mode !== "iniciante" && (
            <details className="special-picker">
              <summary>
                Escolher personagens especiais <ChevronDown size={16} />
              </summary>
              <div>
                {ROLES.filter(
                  (r) =>
                    !["aldeao", "lobeco"].includes(r.id) &&
                    (state.mode === "avancada" || NORMAL.includes(r.id)),
                ).map((r) => (
                  <label key={r.id}>
                    <input
                      type="checkbox"
                      disabled={busy}
                      checked={state.specials.includes(r.id)}
                      onChange={() =>
                        act("configure", {
                          mode: state.mode,
                          specials: state.specials.includes(r.id)
                            ? state.specials.filter((id) => id !== r.id)
                            : [...state.specials, r.id],
                        })
                      }
                    />
                    {r.name}
                  </label>
                ))}
              </div>
            </details>
          )}
          <div className="setup-stats">
            <span>
              <Users size={16} /> {n} jogadores
            </span>
            <span>
              <Moon size={16} /> {wolfCount(n)} Lobos
            </span>
          </div>
          {state.isHost ? (
            <>
              <button
                className="primary full"
                disabled={n < 8 || busy}
                onClick={() => act("start")}
              >
                <Moon size={18} /> Adormecer a aldeia <ArrowRight size={18} />
              </button>
              <p className="small centered muted">
                {n < 8
                  ? `Faltam ${8 - n} jogadores para começar.`
                  : "As identidades serão sorteadas em segredo."}
              </p>
            </>
          ) : (
            <div className="waiting">
              <span className="pulse-dot" /> À espera do narrador
            </div>
          )}
        </div>
        <div className="host-tip">
          <Feather size={21} />
          <p>
            Sentem-se pela ordem da lista. Algumas personagens dependem de quem
            está ao seu lado.
          </p>
        </div>
      </aside>
    </div>
  );
}
function normalizeSearch(value) {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLocaleLowerCase("pt-PT")
    .trim();
}
function Catalogue({ state, onCard }) {
  const [filter, setFilter] = useState("todos"),
    [query, setQuery] = useState("");
  let counts = state?.deckCounts;
  if (state?.phase === "lobby") {
    counts = {};
    state.specials.forEach((id) => (counts[id] = 1));
    counts.lobeco = Math.max(
      0,
      wolfCount(state.players.length) -
        state.specials.filter((id) => role(id).team === "lobos").length,
    );
    counts.aldeao =
      Math.max(
        0,
        state.players.length - state.specials.length - counts.lobeco,
      ) + (state.specials.includes("ladrao") ? 2 : 0);
  }
  const list = ROLES.filter(
    (r) =>
      (!state || counts?.[r.id] > 0) &&
      (filter === "todos" || r.team === filter) &&
      normalizeSearch(r.name).includes(normalizeSearch(query)),
  );
  return (
    <section className="catalogue">
      <div className="section-heading">
        <div>
          <h2>
            {state
              ? "Os segredos desta aldeia."
              : "Um papel para cada destino."}
          </h2>
          <p className="muted">
            {state
              ? "Conhece as cartas do baralho inicial, sem revelar quem as tem."
              : "Descobre os poderes das 21 personagens do jogo."}
          </p>
        </div>
      </div>
      {state?.specials.includes("ladrao") && (
        <div className="hint">
          <EyeOff size={18} />
          <span>
            Inclui as duas cartas de reserva do Ladrão. A aldeia não sabe quais
            ficaram de fora.
          </span>
        </div>
      )}
      <div className="catalogue-controls">
        <div className="segmented">
          {[
            ["todos", "Todas"],
            ["aldeia", "Aldeia"],
            ["lobos", "Alcateia"],
          ].map(([id, label]) => (
            <button
              key={id}
              className={filter === id ? "active" : ""}
              onClick={() => setFilter(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="search">
          <Search size={17} />
          <input
            aria-label="Procurar personagem"
            placeholder="Procurar personagem"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </div>
      <div className="catalogue-grid">
        {list.map((r) => (
          <button
            className="catalogue-card"
            key={r.id}
            onClick={() => onCard(r)}
          >
            <div>
              <img src={r.image} alt="" loading="lazy" />
              {state && <span className="card-count">×{counts[r.id]}</span>}
            </div>
            <h3>{r.name}</h3>
            <span className={`team-label ${r.team}`}>
              {r.team === "lobos" ? "Alcateia" : "Aldeia"}
            </span>
            <p>{r.description}</p>
            <span className="card-more">
              Conhecer o poder <ArrowRight size={14} />
            </span>
          </button>
        ))}
      </div>
      {!list.length && (
        <p className="empty-state">
          Não há personagens com este nome nesta seleção.
        </p>
      )}
    </section>
  );
}
function Runoff({ state }) {
  return (
    <div className="runoff-call" role="status">
      <Scale size={23} aria-hidden="true" />
      <div>
        <strong>Desempate</strong>
        <span>
          {state.players
            .filter((p) => state.tie?.includes(p.id))
            .map((p) => p.name)
            .join(" · ")}
        </span>
      </div>
    </div>
  );
}
function CloseVote({ missing, act, busy, dock }) {
  const [confirming, setConfirming] = useState(false);
  function close() {
    setConfirming(false);
    act("closeVote");
  }
  return (
    <>
      <GuideActions dock={dock}>
        <button
          className="primary full"
          disabled={busy}
          id="close-vote"
          onClick={() => (missing ? setConfirming(true) : close())}
        >
          Encerrar votação <ArrowRight size={18} />
        </button>
      </GuideActions>
      {confirming && (
        <Modal title="Encerrar a votação?" onClose={() => setConfirming(false)}>
          <div className="early-vote">
            <p role="status">
              {missing === 0
                ? "Todos votaram."
                : missing === 1
                  ? "Ainda falta um voto."
                  : `Ainda faltam ${missing} votos.`}{" "}
              Depois de encerrares, ninguém poderá alterar o resultado.
            </p>
            <button
              className="primary full"
              onClick={() => setConfirming(false)}
            >
              Continuar a votação
            </button>
            <button className="secondary full" onClick={close} disabled={busy}>
              Confirmar fecho
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}

function Narrator({ state, act, busy, onCard, choiceDraft, dock }) {
  const step = state.step;
  const bond = isBond(step?.id);
  const witch = isPotion(step?.id);
  const seer = step?.id === "vidente";
  const guided = !!step && step.id !== "alcateia";
  const otherRole = guided && !bond && !witch && !seer;
  const eligibleVoters = state.players.filter(
    (p) => p.alive && !p.jailed,
  ).length;
  return (
    <div className="game-grid">
      <section
        className={
          "panel narrative-panel" +
          (bond
            ? " guided-call bond-host"
            : witch
              ? " guided-call witch-host"
              : seer
                ? " guided-call seer-host"
                : otherRole
                  ? " guided-call role-host"
                  : "")
        }
      >
        {state.feedback &&
          (state.phase === "night" ||
            (state.phase === "day" && !state.voted)) && (
            <SeerDelivery
              key={state.round + ":" + (step?.id || state.phase)}
              state={state}
            />
          )}
        {otherRole && (
          <RoleMonitor key={state.powerTurn?.key || step.id} state={state} />
        )}
        {seer && <SeerMonitor state={state} />}
        {witch && (
          <WitchMonitor key={state.powerTurn?.key || step.id} state={state} />
        )}
        {bond && state.powerTurn && (
          <BondProgress key={state.powerTurn.key} state={state} />
        )}
        {!step && state.phase === "day" && !state.badgeElection && (
          <Transfer state={state} />
        )}
        {step?.id !== "alcateia" && <NarratorScript state={state} />}
        {state.badgeElection ? (
          <BadgeElection state={state} act={act} busy={busy} dock={dock} />
        ) : step ? (
          <>
            {state.powerTurn ? (
              <PowerMonitor
                choiceDraft={choiceDraft}
                turn={state.powerTurn}
                state={state}
                act={act}
                busy={busy}
              />
            ) : step.id === "alcateia" ? (
              <PackPanel state={state} act={act} busy={busy} />
            ) : null}
            <GuideActions dock={dock}>
              {["alcateia", "lobo-vermelho", "lobo-judas"].includes(step.id) &&
                state.players.some(
                  (p) => p.role === "menina" && p.alive && p.team !== "lobos",
                ) &&
                (state.seen ? (
                  <div className="girl-seen" role="status">
                    <Check size={18} />
                    Registado. A Menina será a vítima.
                  </div>
                ) : (
                  <button
                    className="secondary full catch-girl"
                    disabled={busy}
                    onClick={() => act("seen")}
                  >
                    <Eye size={16} /> A Menina foi vista a espreitar
                  </button>
                ))}
              <div className="step-footer">
                <button
                  className="primary"
                  disabled={busy || !step.canAdvance}
                  onClick={() => act("advance")}
                >
                  {state.powerTurn && !state.powerTurn.ready
                    ? "À espera dos jogadores"
                    : step.id === "alcateia" && !state.pack?.locked
                      ? "À espera da alcateia"
                      : guided
                        ? "Já li · continuar"
                        : "Concluir e continuar"}{" "}
                  <ArrowRight size={18} />
                </button>
              </div>
            </GuideActions>
          </>
        ) : state.phase === "vote" ? (
          <>
            {state.runoff && <Runoff state={state} />}
            <h2 className="vote-title">
              {state.runoff ? "Vamos desempatar." : "A aldeia vota."}
            </h2>
            {state.badge && (
              <p className="muted small">O voto da Insígnia vale por dois.</p>
            )}
            <p className="vote-progress" role="status">
              {state.voteCount} de {eligibleVoters} jogadores votaram.
            </p>
            <progress
              className="vote-meter"
              aria-label="Votos recebidos"
              value={state.voteCount}
              max={eligibleVoters || 1}
            />
            {state.voteCount < eligibleVoters ? (
              <details className="vote-wait">
                <summary>
                  Quem falta votar? · {eligibleVoters - state.voteCount}
                </summary>
                <p>
                  {state.players
                    .filter((p) => p.alive && !p.jailed && !state.votes[p.id])
                    .map((p) => p.name)
                    .join(" · ")}
                </p>
              </details>
            ) : (
              <div role="status" className="all-voted">
                <Check size={16} />
                Todos votaram. Podes encerrar a votação.
              </div>
            )}
            <VoteResults key={"results:" + state.runoff} state={state} />
            {state.players.some((p) => p.offline && p.alive) && (
              <details className="manual-votes">
                <summary>Registar votos dos jogadores sem telemóvel</summary>
                {state.players
                  .filter((p) => p.offline && p.alive && !p.jailed)
                  .map((p) => (
                    <label key={p.id}>
                      {p.name}
                      <select
                        disabled={busy}
                        value={state.votes[p.id] || ""}
                        onChange={(e) => {
                          if (e.target.value)
                            act("manualVote", {
                              id: p.id,
                              target: e.target.value,
                            });
                        }}
                      >
                        <option value="">Ainda não votou</option>
                        {state.players
                          .filter(
                            (q) =>
                              q.alive &&
                              !q.immune &&
                              (!state.tie || state.tie.includes(q.id)),
                          )
                          .map((q) => (
                            <option key={q.id} value={q.id}>
                              {q.name}
                            </option>
                          ))}
                      </select>
                    </label>
                  ))}
              </details>
            )}
            <CloseVote
              dock={dock}
              key={"close:" + state.runoff}
              missing={eligibleVoters - state.voteCount}
              act={act}
              busy={busy}
            />
          </>
        ) : (
          <>
            <GuideActions dock={dock}>
              {!state.voted && (
                <div className="debate-timer">
                  <Clock size={20} />
                  {state.timerEnd ? (
                    <Timer end={state.timerEnd} />
                  ) : (
                    <strong className="debate-label">Debate</strong>
                  )}
                  <button
                    className="secondary small-button"
                    disabled={busy}
                    onClick={() =>
                      act("timer", { minutes: state.timerEnd ? null : 3 })
                    }
                  >
                    {state.timerEnd ? "Parar" : "Iniciar 3 minutos"}
                  </button>
                </div>
              )}
              <button
                className="primary full"
                disabled={busy}
                onClick={() => act(state.voted ? "nextNight" : "openVote")}
              >
                {state.voted ? <Moon size={18} /> : <Vote size={18} />}{" "}
                {state.voted ? "Adormecer a aldeia" : "Abrir votação"}{" "}
                <ArrowRight size={18} />
              </button>
              {!state.badge && (
                <button
                  className="secondary full elect-badge"
                  disabled={busy}
                  onClick={() => act("openBadgeElection")}
                >
                  <Shield size={18} /> Eleger a Insígnia
                </button>
              )}
            </GuideActions>
            <details
              className="morning-news"
              key={state.round + ":" + state.voted}
            >
              <summary>Últimos acontecimentos</summary>
              {state.log
                .filter((l) => l.round === state.round)
                .slice(0, 5)
                .map((l, i) => (
                  <p key={i}>{l.text}</p>
                ))}
            </details>
          </>
        )}
      </section>
      <aside>
        <HostTable state={state} onCard={onCard} compact />
        {state.phase === "day" &&
          !state.step &&
          !state.badgeElection &&
          state.players.filter((p) => p.alive && p.team === "lobos").length >=
            state.players.filter((p) => p.alive && p.team !== "lobos").length &&
          !state.players.some(
            (p) => p.alive && (p.lover || p.role === "lobo-judas"),
          ) && (
            <details className="technical-win">
              <summary>Verificar empate técnico</summary>
              <p className="small muted">
                A alcateia tem pelo menos tantos jogadores como a aldeia.
                Confirma que não há poderes ou uma Insígnia capazes de alterar o
                resultado (livro, p. 29).
              </p>
              <button
                className="secondary full"
                disabled={busy}
                onClick={() => act("technicalWin")}
              >
                Confirmar vitória da alcateia
              </button>
            </details>
          )}
        <div className="host-tip">
          <EyeOff size={20} />
          <p>Este ecrã é só teu. Não mostres as identidades aos jogadores.</p>
        </div>
      </aside>
    </div>
  );
}
function Player({
  confirming,
  state,
  send,
  onCard,
  busy,
  choiceDraft,
  vision,
  seen,
  markSeen,
  messageRead,
  readMessage,
}) {
  const [revealed, setRevealed] = useState(false),
    [instantHide, setInstantHide] = useState(true),
    [target, setTarget] = useState("");
  const inbox = useRef();
  useLayoutEffect(() => {
    if (inbox.current) inbox.current.open = false;
    setInstantHide(true);
    setRevealed(false);
  }, [
    state.me?.role,
    state.me?.team,
    state.phase,
    state.myAction?.key,
    state.pack?.round,
    state.me?.notices?.length,
  ]);
  useEffect(() => {
    const hide = () => {
      if (document.hidden) {
        if (inbox.current) inbox.current.open = false;
        setInstantHide(true);
        setRevealed(false);
      }
    };
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, []);
  useLayoutEffect(() => {
    setTarget("");
    if (state.phase === "vote" && state.runoff)
      document
        .querySelector(".runoff-call")
        ?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [state.phase, state.round, state.runoff]);
  useEffect(() => setTarget(""), [state.me.vote]);
  const me = state.me,
    r = role(me.role);
  const activeAction =
    !!state.myAction ||
    (me.alive &&
      (!!state.badgeElection?.canVote ||
        (state.phase === "vote" && !state.pendingTieBreak) ||
        !!state.pack));
  const eventsFirst =
    activeAction ||
    !me.alive ||
    !!vision ||
    state.phase !== "night" ||
    me.awaitingLetter ||
    me.notices?.at(-1)?.round === state.round;
  const previous = (me.visions || []).filter((v) => v !== vision);
  const visionNotes = new Set(me.visions?.map((v) => v.noteIndex));
  for (const entry of me.notices || [])
    if (entry.noteIndex != null) visionNotes.add(entry.noteIndex);
  const notes = me.notes.filter((_, i) => !visionNotes.has(i));
  const pendingVote = target && target !== me.vote;
  const nameOf = (id) => state.players.find((p) => p.id === id)?.name;
  const privateInbox = notes.length > 0 && (
    <details
      ref={inbox}
      className="private-inbox"
      key={`${me.id}:${notes.length}`}
    >
      <summary>
        <EyeOff size={16} /> Informações secretas · {notes.length}
      </summary>
      {notes.map((note, i) => (
        <p key={i}>{note}</p>
      ))}
    </details>
  );
  const personalCard = (
    <section className="player-card-area">
      <div className="card-tools">
        <div>
          {revealed && <h2>{r.name}</h2>}
          <span>{revealed ? "Carta visível" : "Carta oculta"}</span>
        </div>
        <button
          className="text-button"
          onClick={() => onCard(r)}
          aria-label="O que faz a minha carta?"
        >
          <BookOpen size={16} />
          Poder
        </button>
      </div>
      <button
        className={`secret-card ${revealed ? "revealed" : ""} ${instantHide ? "privacy-reset" : ""}`}
        onClick={(event) => {
          if (!revealed && matchMedia("(max-width: 700px)").matches) {
            event.currentTarget.scrollIntoView({
              block: "nearest",
              behavior: "instant",
            });
          }
          setInstantHide(revealed);
          setRevealed(!revealed);
        }}
        onPointerMove={cardTilt}
        onPointerLeave={clearCardTilt}
        onBlur={clearCardTilt}
        aria-pressed={revealed}
        aria-label={
          revealed ? "Ocultar a minha carta" : "Revelar a minha carta"
        }
      >
        <div className="card-rotor">
          <div className="card-face card-front" aria-hidden={!revealed}>
            <img
              className={r.id === "aldeao" ? "villager-art" : undefined}
              src={r.image}
              alt={revealed ? `A tua carta: ${r.name}` : ""}
              draggable="false"
            />
          </div>
          <div className="card-face card-back" aria-hidden={revealed}>
            <div className="back-top">
              A ALDEIA
              <br />
              ADORMECE
            </div>
            <div className="back-emblem">
              <Moon size={54} />
              <span>✦</span>
            </div>
            <div className="back-bottom">
              <Eye size={18} />
              <span>Toca para revelar</span>
              <small>Só tu deves ver.</small>
            </div>
          </div>
        </div>
      </button>
      <p className="small muted centered">
        <EyeOff size={14} />{" "}
        {revealed
          ? "Toca na carta para voltar a escondê-la."
          : "Confirma que ninguém está a espreitar."}
      </p>
      {revealed && (
        <div className="my-role">
          <span className={`team-tag ${me.team}`}>
            {me.team === "lobos" ? "Jogas pela alcateia" : "Jogas pela aldeia"}
          </span>
          <p>{r.description}</p>
          {state.potions && !isPotion(state.myAction?.id) && (
            <Potions potions={state.potions} />
          )}
          {me.team !== r.team && (
            <div className="hint">
              Foste convertido em Lobo. Conservas o poder da tua personagem.
            </div>
          )}
          {me.lover && state.myAction?.id !== "apaixonados" && (
            <p className="private-note">
              <Heart size={16} /> Estás apaixonado por {me.lover}.
            </p>
          )}
          {me.model && (
            <p className="private-note">O teu Modelo: {me.model}.</p>
          )}
          {notes.length > 0 && (
            <details className="private-notes">
              <summary>As tuas informações secretas</summary>
              {notes.map((n, i) => (
                <p key={i}>{n}</p>
              ))}
            </details>
          )}
        </div>
      )}
    </section>
  );
  return (
    <div className={`player-layout ${eventsFirst ? "has-action" : ""}`}>
      {!eventsFirst && personalCard}
      <section className="player-events panel">
        {vision && (
          <SeerAnswer
            key={state.phase + ":" + vision.noteIndex}
            vision={vision}
            seen={seen}
            markSeen={markSeen}
            compact={activeAction || state.voted}
          />
        )}
        {!state.myAction && (
          <Messages
            key={state.phase}
            state={state}
            read={messageRead}
            onRead={readMessage}
          />
        )}
        {state.phase === "vote" && privateInbox}
        {state.badgeElection && me.alive ? (
          <BadgeElection state={state} send={send} busy={busy} />
        ) : state.myAction ? (
          <PowerAction
            draft={choiceDraft}
            potions={state.potions}
            key={state.myAction.key}
            action={state.myAction}
            busy={busy}
            submit={(data) => send({ type: "powerChoice", ...data })}
          />
        ) : !me.alive ? (
          <>
            {state.phase === "day" && <Transfer state={state} />}
            {state.phase === "day" && <PublicResult state={state} />}
            <Skull className="large-icon" size={32} />
            <h2>A aldeia lembra-se de ti.</h2>
            <p>
              Foste eliminado. Não comuniques com os outros jogadores.
              {state.specials.includes("medium") &&
                state.voted &&
                state.morning?.verdict === me.name &&
                " Se o Médium te chamar na próxima noite, podes enviar uma única letra."}
            </p>
          </>
        ) : state.pack ? (
          <>
            <PackPanel state={state} send={send} busy={busy} />
            <button
              className="secondary full action-card-help"
              onClick={() => onCard(r)}
            >
              <BookOpen size={16} /> Consultar a minha carta
            </button>
          </>
        ) : me.awaitingLetter ? null : state.phase === "verdict" ? (
          <>
            <Moon className="large-icon" size={32} />
            <h2>A aldeia aguarda.</h2>
            <p>A votação terminou. Espera pelo anúncio do narrador.</p>
          </>
        ) : state.phase === "night" ? (
          <>
            <Moon className="large-icon" size={32} />
            <h2>A aldeia adormece.</h2>
            <p>
              Fecha os olhos e escuta o narrador. Só acordes quando a tua
              personagem for chamada.
            </p>
            <div className="quiet-note">
              Quando chegar a tua vez, escolhe e confirma no teu telemóvel. Só
              tu e o narrador veem a tua ação.
            </div>
          </>
        ) : state.pendingTieBreak ? (
          <>
            <Shield size={32} />
            <h2>A Insígnia está a desempatar.</h2>
            <p>
              Os votos estão fechados. Aguarda a escolha de{" "}
              {
                state.players.find((p) => p.id === state.pendingTieBreak.actor)
                  ?.name
              }{" "}
              e a conclusão pelo narrador.
            </p>
          </>
        ) : state.phase === "vote" ? (
          <>
            {state.runoff && <Runoff state={state} />}
            <h2 className="vote-title">De quem desconfias?</h2>
            {me.jailed ? (
              <p>Hoje não podes falar nem votar.</p>
            ) : (
              <>
                <p>
                  {state.runoff
                    ? "Há um empate. Vota novamente entre os suspeitos."
                    : "Podes mudar o voto até ao fecho."}
                </p>
                <div
                  key={String(state.runoff)}
                  className="vote-options day-candidates"
                >
                  {state.players
                    .filter(
                      (p) =>
                        p.alive &&
                        !p.immune &&
                        (!state.tie || state.tie.includes(p.id)),
                    )
                    .map((p) => (
                      <button
                        key={p.id}
                        className={
                          target === p.id || (!target && me.vote === p.id)
                            ? "selected"
                            : ""
                        }
                        disabled={
                          busy ||
                          (me.team !== "lobos" &&
                            me.role === "menino-selvagem" &&
                            p.name === me.model)
                        }
                        aria-pressed={
                          target === p.id || (!target && me.vote === p.id)
                        }
                        onClick={() => setTarget(p.id)}
                      >
                        <span>
                          {p.name}
                          {me.team !== "lobos" &&
                            me.role === "menino-selvagem" &&
                            p.name === me.model && <small> · Modelo</small>}
                        </span>
                        {(target === p.id || (!target && me.vote === p.id)) && (
                          <Check size={17} />
                        )}
                      </button>
                    ))}
                </div>
                <div className="ballot-confirmation">
                  <div
                    role="status"
                    aria-atomic="true"
                    className="vote-feedback"
                  >
                    {confirming ? (
                      <p>
                        {target ? (
                          <>
                            A confirmar o voto em{" "}
                            <strong>{nameOf(target)}</strong>…
                          </>
                        ) : (
                          "A confirmar o voto…"
                        )}
                      </p>
                    ) : !target && !me.vote ? (
                      <p>Seleciona uma pessoa.</p>
                    ) : pendingVote ? (
                      <p>
                        Por confirmar — <strong>{nameOf(target)}</strong>.
                        {me.vote && (
                          <> Continua a contar o voto em {nameOf(me.vote)}.</>
                        )}
                      </p>
                    ) : (
                      me.vote && (
                        <p className="success-message">
                          <Check size={16} /> Voto registado em{" "}
                          {nameOf(me.vote)}.
                        </p>
                      )
                    )}
                  </div>
                  <button
                    className="primary full"
                    disabled={!pendingVote || busy}
                    onClick={() => send({ type: "vote", target })}
                  >
                    {me.vote ? "Atualizar voto" : "Confirmar voto"}{" "}
                    <Vote size={17} />
                  </button>
                </div>
              </>
            )}
          </>
        ) : (
          <>
            <Transfer state={state} />
            <PublicResult state={state} />
            {!state.voted && <Timer end={state.timerEnd} />}
          </>
        )}
        {activeAction && !state.pack && (
          <button
            className="secondary full action-card-help"
            onClick={() => onCard(r)}
          >
            <BookOpen size={16} /> Consultar a minha carta
          </button>
        )}
        {state.myAction && (
          <Messages
            key={"messages:" + (state.myAction?.key || state.phase)}
            state={state}
            read={messageRead}
            onRead={readMessage}
          />
        )}
        <Messages state={state} archive />
        {!!previous.length && <VisionHistory visions={previous} />}
        {state.phase !== "vote" && privateInbox}
        {state.phase !== "night" && (
          <details className="player-news">
            <summary>Últimos acontecimentos</summary>
            {state.log.slice(0, 5).map((l, i) => (
              <p key={i}>{l.text}</p>
            ))}
          </details>
        )}
        <div className="player-help">
          <BookOpen size={18} />
          <span>
            As dúvidas não precisam de esperar. Consulta os poderes de todos em{" "}
            <strong>Cartas em jogo</strong>.
          </span>
        </div>
      </section>
      {eventsFirst && personalCard}
    </div>
  );
}
function VoteResults({ state }) {
  const { candidates, top, tied } = voteSummary(
    state.players,
    state.tally,
    state.tie,
  );
  const max = Math.max(1, ...Object.values(state.tally));
  return (
    <>
      <div className="vote-leaders" aria-live="polite">
        <strong>
          {!top.length
            ? "Ainda sem votos"
            : tied
              ? "Empate na liderança · " + tied + " pessoas"
              : "Mais votados"}
        </strong>
        {top.map((p) => (
          <div key={p.id}>
            <span>{p.name}</span>
            <b>{state.tally[p.id]}</b>
          </div>
        ))}
        {tied > 2 && (
          <small>
            Mais {tied - 2} em igualdade. Consulta a contagem completa.
          </small>
        )}
      </div>
      <details className="vote-breakdown">
        <summary>Contagem completa · {candidates.length}</summary>
        <button
          type="button"
          className="text-button"
          onClick={() => {
            const button = document.getElementById("close-vote");
            button.focus({ preventScroll: true });
            button.scrollIntoView({ block: "center" });
          }}
        >
          Ir para o fecho <ArrowRight size={16} />
        </button>
        <div className="vote-results">
          {candidates.map((p) => (
            <div key={p.id}>
              <span>{p.name}</span>
              <div className="vote-bar">
                <i
                  style={{
                    width: `${((state.tally[p.id] || 0) / max) * 100}%`,
                  }}
                />
              </div>
              <strong>{state.tally[p.id] || 0}</strong>
            </div>
          ))}
        </div>
      </details>
    </>
  );
}
function Timer({ end }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  if (!end)
    return <span className="muted small">O debate tem o seu tempo.</span>;
  const seconds = Math.max(0, Math.ceil((end - now) / 1000));
  return (
    <strong className="timer">
      {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
      {seconds === 0 && <span className="timer-end"> · Tempo terminado</span>}
    </strong>
  );
}
function Village({ busy, state, act }) {
  return (
    <section className="panel">
      <div className="section-heading">
        <div>
          <h2>À volta da mesa.</h2>
          <p className="muted">
            A ordem dos lugares importa. O jogo acontece entre vocês.
          </p>
        </div>
        <span className="team-tag">
          {state.players.filter((p) => p.alive).length} na aldeia
        </span>
      </div>
      <div className="village-grid">
        {state.players.map((p, i) => (
          <div
            className={`village-person ${!p.alive ? "eliminated" : ""}`}
            key={p.id}
          >
            <span className="seat">{String(i + 1).padStart(2, "0")}</span>
            <span className="avatar">{p.name[0]}</span>
            <div>
              <strong>{p.name}</strong>
              <small>
                {p.role
                  ? role(p.role)?.name
                  : p.alive
                    ? "Identidade secreta"
                    : "Eliminado"}
                {!p.alive && p.role ? " · Eliminado" : ""}
                {p.jailed ? " · Preso" : ""}
                {p.immune ? " · Imune" : ""}
              </small>
            </div>
            {p.id === state.badge && <Shield size={18} />}
            {!p.alive && <Skull size={18} />}
          </div>
        ))}
      </div>
      {state.isHost &&
        state.phase === "day" &&
        !state.step &&
        (state.badgeElection ? (
          <BadgeElection busy={busy} state={state} act={act} />
        ) : !state.badge ? (
          <button
            disabled={busy}
            className="secondary"
            onClick={() => act("openBadgeElection")}
          >
            <Shield size={18} /> Eleger a Insígnia nos telemóveis
          </button>
        ) : null)}
    </section>
  );
}
function Notes({ busy, state, act }) {
  const savedText = state.hostNote || "";
  const draftKey = `aldeia-note-draft:${state.code}`;
  const [text, setText] = useState(() =>
    readNoteDraft(sessionStorage, draftKey, savedText),
  );
  const saved = text === savedText;
  useEffect(() => {
    writeNoteDraft(sessionStorage, draftKey, text, savedText);
  }, [text, savedText, draftKey]);
  return (
    <section>
      <div className="section-heading">
        <div>
          <h2>A memória do narrador.</h2>
          <p className="muted">
            O teu bloco de notas, longe dos olhos da aldeia.
          </p>
        </div>
        <a
          className="text-button"
          href="/assets/bloco-notas.pdf"
          target="_blank"
          rel="noreferrer"
        >
          Bloco original <ExternalLink size={16} />
        </a>
      </div>
      <AuditHistory events={state.events} />
      <DecisionHistory state={state} />
      <div className="notes-grid">
        <div className="panel">
          <h3>Os fios da história</h3>
          <div className="notes-players">
            {state.players
              .filter((p) => p.role)
              .map((p) => (
                <div key={p.id}>
                  <strong>
                    {p.name} <span>{role(p.role)?.name}</span>
                  </strong>
                  <p>
                    {!p.alive ? "Eliminado. " : ""}
                    {p.team === "lobos" ? "É Lobo. " : ""}
                    {p.lover
                      ? `Apaixonado por ${state.players.find((q) => q.id === p.lover)?.name}. `
                      : ""}
                    {p.model
                      ? `Modelo: ${state.players.find((q) => q.id === p.model)?.name}. `
                      : ""}
                    {Object.keys(p.used || {}).length
                      ? `Poderes usados: ${Object.keys(p.used).join(", ")}.`
                      : ""}
                  </p>
                  {state.privatePlayers?.find((q) => q.id === p.id)?.cursed && (
                    <small>Amaldiçoado pelo Lobo Alfa.</small>
                  )}
                  {state.privatePlayers?.find((q) => q.id === p.id)
                    ?.infected && (
                    <small>
                      Infetado pela Ratazana: morre na noite{" "}
                      {state.privatePlayers.find((q) => q.id === p.id).infected}
                      .
                    </small>
                  )}
                  <PrivateNotes player={p} state={state} />
                </div>
              ))}
            {state.phase === "lobby" && (
              <p className="muted">
                As identidades e os poderes aparecem aqui depois do sorteio.
              </p>
            )}
          </div>
        </div>
        <div>
          <div className="panel">
            <h3>As tuas anotações</h3>
            <label className="sr-only" htmlFor="host-notes">
              Notas privadas do narrador
            </label>
            <textarea
              id="host-notes"
              rows={8}
              maxLength={10000}
              placeholder="As letras do Médium, suspeitas, pormenores que não queres esquecer…"
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                writeNoteDraft(
                  sessionStorage,
                  draftKey,
                  e.target.value,
                  savedText,
                );
              }}
            />
            {!saved && (
              <p className="small muted" role="status">
                Rascunho neste dispositivo · falta guardar na partida.
              </p>
            )}
            <button
              className="secondary full"
              onClick={() => {
                act("note", { text });
              }}
              disabled={busy || saved}
            >
              <Check size={16} />
              {saved ? "Notas guardadas" : "Guardar notas"}
            </button>
          </div>
          <div className="panel timeline">
            <h3>O que a aldeia já viveu</h3>
            {state.log.length ? (
              state.log.map((l, i) => (
                <div key={i}>
                  <span>
                    {l.phase === "night" ? "Noite" : "Dia"} {l.round}
                  </span>
                  <p>{l.text}</p>
                </div>
              ))
            ) : (
              <p className="muted">A história ainda está por começar.</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
function End({ busy, state, act, onCard }) {
  const [confirm, setConfirm] = useState(false);
  const lovers = state.players.filter((p) => p.lover);
  return (
    <section className="ending">
      <div className="ending-emblem">
        {state.winner?.team === "bebado" ? (
          <Crown size={45} />
        ) : state.winner?.team === "casal" ? (
          <Heart size={45} />
        ) : state.winner?.team === "lobos" ? (
          <Moon size={45} />
        ) : (
          <Sun size={45} />
        )}
      </div>
      <span className="eyebrow">A história chegou ao fim</span>
      <h2>{state.winner?.title}</h2>
      <FinalMoment state={state} />
      <p>Os segredos já podem sair à luz.</p>
      {lovers.length > 0 && (
        <div className="hint" role="note">
          <Heart size={20} />
          <div>
            <strong>Objetivo dos Apaixonados</strong>
            <br />
            {lovers.map((p) => p.name).join(" e ")} formaram o casal. Só vencem
            quando são os dois últimos sobreviventes.
            {state.winner?.team === "casal"
              ? " Nesta partida, o casal venceu."
              : " Nesta partida, o casal não venceu, mesmo que tenha sobrevivido."}
          </div>
        </div>
      )}
      <div className="end-roster">
        {state.players.map((p, i) => (
          <button
            style={{ "--reveal-delay": Math.floor(i / 3) * 50 + "ms" }}
            key={p.id}
            onClick={() => onCard(role(p.role))}
          >
            <img src={img(p.role)} alt="" />
            <strong>{p.name}</strong>
            <span>{role(p.role)?.name}</span>
            {state.winner?.ids.includes(p.id) && (
              <small>
                <Sparkles size={12} /> Vencedor
              </small>
            )}
          </button>
        ))}
      </div>
      <ExportHistory state={state} />
      <Scores busy={busy} state={state} act={act} />
      {state.isHost && (
        <button
          className="primary"
          disabled={busy}
          onClick={() => (confirm ? act("reset") : setConfirm(true))}
        >
          <RotateCcw size={18} />
          {confirm ? "Confirmar nova partida" : "Jogar outra vez"}
        </button>
      )}
    </section>
  );
}
function Scores({ busy, state, act }) {
  return (
    <details className="scores">
      <summary>Jogar com pontuação · ver resultados</summary>
      <p className="small muted">
        Pontuação opcional do livro. O narrador pode ajustar os pontos de poder,
        incluindo denúncias da Menina (+3) que acontecem à mesa.
      </p>
      <div className="score-table">
        <table>
          <thead>
            <tr>
              <th>Jogador</th>
              <th>Equipa</th>
              <th>Sobrev.</th>
              <th>Poder</th>
              <th>Casal</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {state.scores?.map((s) => (
              <tr key={s.id}>
                <td>{state.players.find((p) => p.id === s.id)?.name}</td>
                <td>{s.team}</td>
                <td>{s.survival}</td>
                <td>
                  {state.isHost ? (
                    <input
                      type="number"
                      aria-label={`Pontos de poder de ${state.players.find((p) => p.id === s.id)?.name}`}
                      disabled={busy}
                      defaultValue={s.power}
                      key={s.power}
                      min="-100"
                      max="100"
                      onBlur={(e) => {
                        if (Number(e.target.value) !== s.power)
                          act("powerScore", {
                            id: s.id,
                            points: Number(e.target.value),
                          });
                      }}
                    />
                  ) : (
                    s.power
                  )}
                </td>
                <td>{s.couple}</td>
                <td>{s.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
function Rules() {
  return (
    <div className="rules-content">
      <p>
        Um jogo presencial de mistério, conversa e desconfiança, para{" "}
        <strong>8 a 25 jogadores e um narrador</strong>.
      </p>
      {[
        [
          "Reúne a aldeia.",
          "Todos entram com o código do narrador. Sentem-se pela ordem da lista. Cada pessoa recebe uma personagem secreta.",
        ],
        [
          "A noite chega.",
          "Todos fecham os olhos. O narrador chama as personagens, pela ordem do livro. Quem é chamado acorda, escolhe na app e confirma. O narrador acompanha e conclui cada etapa.",
        ],
        [
          "A aldeia acorda.",
          "O narrador anuncia as mortes, sem revelar a causa. Os sobreviventes discutem e tentam descobrir os Lobos.",
        ],
        [
          "A aldeia decide.",
          "Cada jogador vota no seu telemóvel. O mais votado é eliminado. Com Insígnia, o portador desempata no seu telemóvel. Sem Insígnia, repete-se a votação em caso de empate; um segundo empate não elimina ninguém.",
        ],
      ].map(([title, text], i) => (
        <div className="rule-step" key={title}>
          <span>{i + 1}</span>
          <div>
            <h3>{title}</h3>
            <p>{text}</p>
          </div>
        </div>
      ))}
      <div className="hint">
        <Moon size={20} />
        <span>
          A Aldeia vence ao eliminar o último Lobo. A alcateia procura eliminar
          os Aldeões. Há objetivos especiais para o casal, o Bêbado, o Judas e o
          Menino Selvagem.
        </span>
      </div>
      <p className="small muted">
        Consulta sempre os poderes das cartas em jogo. No turno preliminar e
        durante a noite, a app guia o narrador pela sequência do livro.
      </p>
      <a
        className="secondary full"
        href="/assets/livro-regras.pdf"
        target="_blank"
        rel="noreferrer"
      >
        <BookOpen size={18} /> Abrir o livro de regras original{" "}
        <ExternalLink size={16} />
      </a>
    </div>
  );
}
function Credits() {
  return (
    <div className="credits">
      <p>
        Esta aplicação utiliza os materiais originais de{" "}
        <strong>A Aldeia adormece</strong>.
      </p>
      <p>
        Coordenação e grafismo do jogo: <strong>{credits.coordination}</strong>.
        <br />
        Banda sonora: <strong>{credits.soundtrack}</strong>.
      </p>
      <h3>Ilustrações</h3>
      <ul className="credits-artists">
        {credits.illustrators.map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ul>
      <h3>Jogos de origem</h3>
      <p>
        A Aldeia adormece é uma reinterpretação dos jogos indicados na ficha
        artística: {credits.lineage}
      </p>
      <p className="muted small">{credits.notice}</p>
      <a
        className="text-button"
        href="/assets/livro-regras.pdf#page=34"
        target="_blank"
        rel="noreferrer"
      >
        Ver a ficha artística original <ExternalLink size={16} />
      </a>
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
