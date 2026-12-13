import React from "react";
import {
  ArrowRight,
  Crown,
  Feather,
  KeyRound,
  Leaf,
  LockKeyhole,
  Mail,
  Moon,
  Shield,
  Skull,
  Sun,
} from "lucide-react";
import { PrivateReply, VisionEye } from "./Seer";
import { role } from "./game-data";
import "./chapter.css";

const people = new Intl.ListFormat("pt-PT");
const messageTitles = {
  raposa: "Faro da Raposa",
  medium: "Mensagem do Médium",
  alfa: "Maldição do Alfa",
  conversao: "O teu Modelo morreu",
  "menino-selvagem": "O teu Modelo",
  careto: "Troca do Careto",
  herdeira: "Herança",
  ladrao: "Carta de reserva",
  menina: "A Menina foi vista",
  ratazana: "A infeção",
  inquisidor: "A acusação",
};

function Secret({ item, me }) {
  if (item.role) {
    const card = role(item.role);
    return (
      <>
        <div className="turn-card">
          <div>
            <img src={card.image} alt="" />
            <span>
              <Moon size={36} />
              <small>✦</small>
            </span>
          </div>
        </div>
        <div className="message-text">
          <h2>{card.name}</h2>
          <p>
            {item.team === "lobos"
              ? "Jogas pela alcateia."
              : "Jogas pela aldeia."}
          </p>
          <p>{card.description}</p>
        </div>
      </>
    );
  }
  if (item.kind === "raposa")
    return (
      <>
        <VisionEye open />
        <div className="message-text">
          <h2>{item.danger ? "Há perigo no trio." : "Nenhum Lobo no trio."}</h2>
          <p>{people.format(item.trio)}</p>
          <p>
            {item.danger
              ? "Detetaste pelo menos um Lobo. Manténs o teu poder."
              : "Nenhum é Lobo. Perdeste o teu poder."}
          </p>
        </div>
      </>
    );
  if (item.kind === "medium")
    return (
      <>
        <div className="letter-fold" aria-hidden="true">
          <div>{item.letter}</div>
          <span />
        </div>
        <div className="message-text">
          <h2>Recebeste a letra «{item.letter}».</h2>
          <p>Quem a enviou não pode dar mais pistas.</p>
        </div>
      </>
    );
  const [Icon, title, text] = {
    "menino-selvagem": [
      Leaf,
      item.model,
      "Enquanto fores Aldeão, não podes votar no teu Modelo. Se morrer, passas a Lobo.",
    ],
    conversao: [
      Moon,
      "És agora Lobo.",
      "O teu Modelo morreu. Na próxima caçada, acordas com a alcateia.",
    ],
    alfa: [
      Moon,
      "És agora Lobo.",
      "Foste amaldiçoado pelo Alfa. Conservas o poder da tua carta.",
    ],
    menina: [Skull, "Foste vista.", "Morreste em vez da vítima escolhida."],
    ratazana: [
      Moon,
      "Infetaste um Lobo.",
      "A identidade fica em segredo até ao próximo amanhecer.",
    ],
    inquisidor: [
      Feather,
      item.success ? "Acertaste." : "A acusação falhou.",
      item.success ? "Salvaste a aldeia." : "A tua acusação custou-te a vida.",
    ],
  }[item.kind] || [Mail, "Informação privada", me.notes[item.noteIndex]];
  return (
    <>
      <div className="message-orbit">
        <Icon size={42} />
      </div>
      <div className="message-text">
        <h2>{title}</h2>
        <p>{text}</p>
      </div>
    </>
  );
}

function noticeTime(item) {
  return `${item.kind === "herdeira" ? "Dia" : "Noite"} ${item.round}`;
}

function NoticeButton({ item, me, label, onRead }) {
  return (
    <PrivateReply
      label={label}
      onRead={onRead}
      title={`${noticeTime(item)} · ${messageTitles[item.kind] || "Só para ti"}`}
    >
      <Secret item={item} me={me} />
    </PrivateReply>
  );
}

export function Messages({ state, archive = false, read, onRead }) {
  const me = state.me;
  const items = me.notices || [];
  const current = items.at(-1)?.round === state.round ? items.at(-1) : null;
  if (archive) {
    const previous = current ? items.slice(0, -1) : items;
    return previous.length ? (
      <details className="seer-history message-history">
        <summary>Mensagens anteriores · {previous.length}</summary>
        {previous.map((item, i) => (
          <NoticeButton
            key={i}
            item={item}
            me={me}
            label={`${noticeTime(item)} · ${i + 1}`}
          />
        ))}
      </details>
    ) : null;
  }
  if (me.awaitingLetter)
    return (
      <div className="secret-mail waiting" role="status">
        <Mail size={34} aria-hidden="true" />
        <strong>À espera de uma letra</strong>
        <small>A mensagem chega quando o narrador terminar a chamada.</small>
      </div>
    );
  if (!current) return null;
  const compact =
    read ||
    current.kind === "menino-selvagem" ||
    state.phase === "vote" ||
    state.voted ||
    state.pack ||
    state.myAction;
  return (
    <div className={"secret-mail" + (compact ? " brief" : "")}>
      <span role="status">
        <LockKeyhole size={14} />
        {read
          ? "Mensagem privada"
          : items.at(-2)?.round === state.round
            ? "Tens uma mensagem nova"
            : "Tens uma mensagem"}
      </span>
      {!compact && (
        <div className="sealed-letter" aria-hidden="true">
          <Mail size={72} strokeWidth={1} />
          <span>✦</span>
        </div>
      )}
      <NoticeButton
        key={items.length}
        item={current}
        me={me}
        label={read ? "Rever em privado" : "Consultar em privado"}
        onRead={onRead}
      />
    </div>
  );
}

export function publicEvents(state) {
  const { morning, players, voted, round, badgeTransfer } = state;
  if (!morning || morning.round !== round) return [];
  const events = [];
  if (!voted) {
    if (state.specials.includes("careto"))
      events.push([
        "check",
        "Confirmem a vossa carta em privado.",
        LockKeyhole,
      ]);
    if (morning.boar != null)
      events.push([
        "boar",
        morning.boar
          ? "O Javali fareja o perigo!"
          : "O Javali não fareja o perigo.",
        Leaf,
      ]);
    for (const name of morning.infections || [])
      events.push([
        "infection",
        name + " morreu pela infeção da Ratazana.",
        Skull,
      ]);
    for (const p of players) {
      if (p.jailed)
        events.push([
          "jail",
          p.name + " não pode falar nem votar hoje.",
          KeyRound,
        ]);
      if (p.immune)
        events.push([
          "immune",
          p.name + " tem imunidade. Hoje não recebe votos.",
          Shield,
        ]);
    }
  }
  for (const shot of morning.shots || [])
    if (shot.phase === (voted ? "day" : "night"))
      events.push([
        "shot",
        shot.hunter + " levou " + shot.target + " consigo.",
        Skull,
      ]);
  if (badgeTransfer?.round === round)
    events.push([
      "transfer",
      "A Insígnia passou de " +
        badgeTransfer.from +
        " para " +
        badgeTransfer.to +
        ".",
      Crown,
    ]);
  return events;
}

export function PublicResult({ state }) {
  const { morning, voted, me, players, badgeTransfer } = state;
  const deaths = morning?.deaths || [];
  const events = publicEvents(state);
  const infection =
    deaths.length === 1 && events.find(([kind]) => kind === "infection");
  const result = voted
    ? morning?.verdict
      ? "A aldeia eliminou " + morning.verdict + "."
      : "Ninguém foi eliminado na votação."
    : infection
      ? infection[1]
      : deaths.length
        ? people.format(deaths.map((p) => p.name)) +
          (deaths.length === 1
            ? " morreu esta noite."
            : " morreram esta noite.")
        : "A noite terminou sem vítimas.";
  return (
    <div className="chapter" role="status">
      <div className="horizon" aria-hidden="true">
        <span>{voted ? <Moon size={38} /> : <Sun size={38} />}</span>
        <svg viewBox="0 0 170 24">
          <path d="M1 22Q46 18 71 14L85 11L98 14Q120 18 169 22 M45 23Q85 17 125 23" />
          <path d="M56 16v-6l6-5 6 5v4M106 14v-5l4-4 5 4v7" />
        </svg>
      </div>
      <h2>{voted ? "A aldeia decidiu." : "A aldeia acorda."}</h2>
      {morning && <p className="chapter-result">{result}</p>}
      {events
        .filter((event) => event !== infection && event[0] !== "transfer")
        .map(([kind, line, Icon], i) => (
          <div className={"fact " + kind} key={line} style={{ "--i": i }}>
            <Icon aria-hidden="true" size={20} />
            <span>{line}</span>
          </div>
        ))}
      {state.badge && (!badgeTransfer || me.id === state.badge) && (
        <div className="fact transfer">
          <Crown size={18} />
          {me.id === state.badge
            ? "Tens a Insígnia. O teu voto vale por dois."
            : players.find((p) => p.id === state.badge)?.name +
              " recebeu a Insígnia."}
        </div>
      )}
      {me.alive && (
        <p>
          {voted
            ? "Fecha os olhos quando o narrador chamar a noite."
            : me.jailed
              ? "Hoje não podes falar nem votar."
              : me.immune
                ? "Podes votar e ninguém pode votar em ti."
                : "Observa as reações. Em quem confias?"}
        </p>
      )}
    </div>
  );
}

export function FinalMoment({ state }) {
  const { me, winner, morning } = state;
  const verdict = morning?.verdict;
  const shot = morning?.shots?.at(-1);
  const won = me && winner?.ids.includes(me.id);
  const last =
    winner?.team === "bebado" && verdict
      ? verdict + " recebeu mais votos no primeiro dia."
      : /Inquisidor/.test(winner?.title)
        ? "A acusação do Inquisidor acertou nos Lobos."
        : shot && shot.phase === (state.voted ? "day" : "night")
          ? shot.hunter + " levou " + shot.target + " consigo."
          : verdict
            ? "A aldeia eliminou " + verdict + "."
            : morning?.deaths?.length
              ? "A última noite levou " +
                people.format(morning.deaths.map((p) => p.name)) +
                "."
              : null;
  return (
    <div className="final-moment">
      {state.isHost && (
        <span>
          <Feather size={15} /> Lê em voz alta
        </span>
      )}
      {last && <p>{last}</p>}
      {me && (
        <strong className={won ? "victory" : undefined}>
          {won ? (
            <>
              <Crown size={18} /> Venceste
            </>
          ) : (
            "A tua partida terminou"
          )}{" "}
          · {role(me.role)?.name}
        </strong>
      )}
    </div>
  );
}

export function Transfer({ state }) {
  const pass = state.badgeTransfer;
  if (!pass || pass.round !== state.round) return null;
  return (
    <div
      className="badge-passage"
      role="status"
      aria-label="Sucessão da Insígnia"
    >
      <small>Passagem da Insígnia</small>
      <strong>{pass.from}</strong>
      <span aria-hidden="true">
        <ArrowRight size={35} />
        <Crown size={19} />
      </span>
      <strong>{pass.to}</strong>
    </div>
  );
}
