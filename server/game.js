import { recordDecision } from "./decisions.js";
import {
  openBadgeElection,
  closeBadgeElection,
  badgeVote,
  electionView,
  electionOpen,
} from "./badge-election.js";
export { badgeVote } from "./badge-election.js";
import { randomInt, randomUUID } from "node:crypto";
import {
  ROLES,
  role,
  wolfCount,
  NORMAL,
  STEP_INFO,
  STEP_SCRIPT,
} from "../src/game-data.js";
import { packVoters, packState, packAction, resetPack } from "./pack.js";
import {
  cause,
  record,
  scheduleDeath,
  cancelDeath,
  powerStatus,
} from "./audit.js";
export { packAction, packState } from "./pack.js";
const assert = (ok, message) => {
  if (!ok) throw new Error(message);
};
export const alive = (g) => g.players.filter((p) => p.alive);
const find = (g, id) => g.players.find((p) => p.id === id);
const holder = (g, r) => alive(g).find((p) => p.role === r);
function threatened(g, id, seen = new Set()) {
  if (seen.has(id)) return false;
  seen.add(id);
  const p = find(g, id);
  return g.pending.includes(id) || !!(p?.lover && threatened(g, p.lover, seen));
}
const wolf = (p) => p?.team === "lobos";
const log = (g, text) =>
  g.log.unshift({ text, round: g.round, phase: g.phase });
// Results are snapshots, not references to players whose cards can change.
// The note index lets newer clients avoid displaying the same secret twice.
function notice(g, recipient, kind, details = {}, note) {
  const entry = { kind, round: g.round, ...details };
  if (note) entry.noteIndex = recipient.notes.push(note) - 1;
  (recipient.notices ??= []).push(entry);
}
function changedCard(g, recipient, kind) {
  notice(g, recipient, kind, { role: recipient.role, team: recipient.team });
}
function feedback(g, recipient, text) {
  g.feedback = text;
  g.feedbackFor = recipient.name;
  g.feedbackOffline = !!recipient.offline;
}
export function createGame(code, name) {
  const game = {
    code,
    host: randomUUID(),
    interactionId: randomUUID(),
    name: name || "A tua aldeia",
    phase: "lobby",
    mode: "iniciante",
    specials: ["vidente"],
    players: [],
    round: 0,
    log: [],
    votes: {},
    queue: [],
    pending: [],
    pendingCauses: {},
    events: [],
    decisions: [],
    historyComplete: true,
    historyStartedAt: new Date().toISOString(),
    badgeElection: null,
    tieBreak: null,
    used: {},
    wolfDied: false,
    revision: 0,
  };
  recordDecision(game, "create");
  return game;
}
export function addPlayer(g, name) {
  assert(g.phase === "lobby", "A partida já começou.");
  assert(g.players.length < 25, "A aldeia já tem 25 jogadores.");
  name = String(name || "")
    .trim()
    .slice(0, 24);
  assert(name.length > 0, "Escreve o teu nome.");
  assert(
    !g.players.some((p) => p.name.toLowerCase() === name.toLowerCase()),
    "Esse nome já está na aldeia.",
  );
  const p = {
    id: randomUUID(),
    token: randomUUID(),
    name,
    alive: true,
    notes: [],
  };
  g.players.push(p);
  recordDecision(g, "join", { actor: p.id });
  return p;
}
export function configure(g, mode, specials) {
  assert(g.phase === "lobby", "A partida já começou.");
  assert(["iniciante", "normal", "avancada"].includes(mode), "Modo inválido.");
  const s = [...new Set(specials || [])];
  assert(
    s.every((id) => role(id) && !["aldeao", "lobeco"].includes(id)),
    "Personagem inválida.",
  );
  assert(
    mode !== "normal" || s.every((id) => NORMAL.includes(id)),
    "Personagem apenas disponível na partida avançada.",
  );
  assert(
    !(s.includes("careto") && s.includes("menino-selvagem")),
    "O Careto e o Menino Selvagem não podem jogar juntos.",
  );
  g.mode = mode;
  g.specials = mode === "iniciante" ? ["vidente"] : s;
}
export function start(g) {
  assert(g.phase === "lobby", "A partida já começou.");
  const n = g.players.length;
  assert(
    n >= 8 && n <= 25,
    "São necessários 8 a 25 jogadores, sem contar com o narrador.",
  );
  assert(
    !g.specials.includes("lobo-vermelho") || n >= 15,
    "O Lobo Vermelho exige pelo menos 15 jogadores.",
  );
  const wc = wolfCount(n),
    sw = g.specials.filter((id) => role(id).team === "lobos");
  assert(sw.length <= wc, "Há demasiados Lobos especiais.");
  const deck = [...g.specials, ...Array(wc - sw.length).fill("lobeco")];
  assert(deck.length <= n, "Há demasiadas personagens para esta aldeia.");
  while (deck.length < n + (g.specials.includes("ladrao") ? 2 : 0))
    deck.push("aldeao");
  for (let i = deck.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  g.players.forEach((p) => {
    p.role = deck.pop();
    p.team = role(p.role).team;
    p.used = {};
    p.power = 0;
  });
  g.deckCounts = {};
  for (const id of [...g.players.map((p) => p.role), ...deck])
    g.deckCounts[id] = (g.deckCounts[id] || 0) + 1;
  g.reserve = deck;
  g.initialWolves = wc;
  g.phase = "night";
  g.round = 1;
  g.preliminary = true;
  g.queue = ["ladrao", "menino-selvagem", "javali", "menina", "cupido"].filter(
    (r) => g.specials.includes(r),
  );
  if (g.specials.includes("cupido")) g.queue.push("apaixonados");
  g.queue.push(...nightSteps(g));
  g.nightPlan = [...g.queue];
  resetPack(g);
  log(g, "A primeira noite chegou.");
}
function nightSteps(g) {
  return [
    "alcateia",
    ...(g.specials.includes("lobo-alfa") ? ["alfa"] : []),
    ...["lobo-vermelho", "lobo-judas"].filter((r) => g.specials.includes(r)),
    ...(g.specials.includes("bruxa") ? ["cura", "veneno"] : []),
    ...["vidente", "raposa"].filter((r) => g.specials.includes(r)),
    ...(g.specials.includes("policia") ? ["prisao", "imunidade"] : []),
    ...["inquisidor", "careto"].filter((r) => g.specials.includes(r)),
    ...(g.specials.includes("medium") && g.round > 1 ? ["medium"] : []),
  ];
}
const actorRole = (s) =>
  ({
    alfa: "lobo-alfa",
    cura: "bruxa",
    veneno: "bruxa",
    prisao: "policia",
    imunidade: "policia",
  })[s] || s;
function letterSenders(g) {
  return g.players.filter(
    (p) =>
      p.death?.phase === "day" &&
      p.death.round === g.round - 1 &&
      p.death.causes.some((c) => c.kind === "aldeia"),
  );
}
function available(g, s) {
  const p = holder(g, actorRole(s));
  if (!p) return false;
  if (s === "alfa" && !g.bites?.length) return false;
  if (s === "medium" && !letterSenders(g).length) return false;
  if (
    [
      "vidente",
      "raposa",
      "prisao",
      "imunidade",
      "inquisidor",
      "careto",
      "medium",
    ].includes(s) &&
    threatened(g, p.id)
  )
    return false;
  if (p.used[s]) return false;
  if (s === "lobo-vermelho" && g.wolfDied) return false;
  if (s === "inquisidor" && wolf(p)) return false;
  return true;
}
// Livro, pp. 11 e 23. As duas poções podem ser usadas na mesma noite,
// mas o veneno é para «outro jogador». O registo persiste após reconexão.
function healedTonight(g) {
  return g.events?.find((e) => e.round === g.round && e.kind === "cura")
    ?.targets[0];
}
export function stepDetails(g) {
  const s = g.queue[0];
  if (!s) return null;
  if (s === "desempate")
    return {
      id: s,
      title: "A Insígnia desempata.",
      description: "Só o portador escolhe entre os empatados no seu telemóvel.",
      script: {
        say: [
          "A votação terminou empatada. O portador da Insígnia escolhe no seu telemóvel quem é eliminado.",
        ],
        close: "A escolha de desempate ficou confirmada.",
      },
      number: 0,
      total: 0,
      nextTitle: "Resolver o resultado da votação.",
      count: 1,
      mandatory: true,
      enabled: true,
      targets: g.tieBreak.candidates,
      actor: find(g, g.tieBreak.actor)?.name,
      canAdvance: false,
    };
  let count = ["cupido", "careto"].includes(s)
    ? 2
    : s === "inquisidor"
      ? g.initialWolves === 1
        ? 1
        : g.initialWolves <= 3
          ? 2
          : 3
      : 1;
  let targets = alive(g);
  if (s === "alcateia" || s === "lobo-vermelho")
    targets = targets.filter((p) => !wolf(p));
  // Livro, p. 9. A segunda caçada exige outra vítima. A primeira
  // continua viva até ao amanhecer, pelo que alive(g) ainda a inclui.
  if (s === "lobo-vermelho")
    targets = targets.filter((p) => !g.bites?.includes(p.id));
  if (s === "lobo-judas")
    targets = targets.filter((p) => wolf(p) && p.role !== "lobo-judas");
  if (s === "cura")
    targets = targets.filter((p) => g.bites?.includes(p.id) && !wolf(p));
  if (s === "veneno") {
    const healed = healedTonight(g);
    if (healed) targets = targets.filter((p) => p.id !== healed.id);
  }
  if (s === "menino-selvagem")
    targets = targets.filter((p) => p.role !== "menino-selvagem");
  if (
    ["javali", "menina", "apaixonados", "medium", "alfa", "herdeira"].includes(
      s,
    )
  ) {
    targets = [];
    count = 0;
  }
  if (s === "alcateia") {
    targets = [];
    count = 0;
  }
  const enabled =
    ["alcateia", "apaixonados", "cacador", "sucessor", "herdeira"].includes(
      s,
    ) || available(g, s);
  return {
    id: s,
    title: STEP_INFO[s]?.[0] || s,
    description: STEP_INFO[s]?.[1],
    script: STEP_SCRIPT[s],
    introduction:
      g.nightPlan?.[0] === s
        ? "A aldeia adormece. Todos fecham os olhos. Escutem a minha voz e só acordem quando forem chamados."
        : null,
    number: (g.nightPlan || []).indexOf(s) + 1,
    total: g.nightPlan?.length,
    nextTitle:
      STEP_INFO[g.queue[1]]?.[0] ||
      (g.phase === "verdict"
        ? "Resolver a eliminação."
        : g.voted
          ? "A aldeia volta a adormecer."
          : "A aldeia acorda."),
    canAdvance: s !== "alcateia" || packState(g).locked,
    count:
      targets.length === 0 && ["cacador", "sucessor"].includes(s) ? 0 : count,
    enabled,
    targets: enabled ? targets.map((p) => p.id) : [],
    actor:
      s === "sucessor" ? find(g, g.badge)?.name : holder(g, actorRole(s))?.name,
    ...(s === "herdeira" || (s === "alfa" && enabled)
      ? { victimName: find(g, s === "alfa" ? g.bites[0] : g.verdict)?.name }
      : {}),
    reserve: s === "ladrao" ? g.reserve : undefined,
    mandatory:
      ["cupido", "menino-selvagem", "cacador", "sucessor"].includes(s) &&
      enabled &&
      targets.length > 0,
  };
}
function dead(g, id, night, sources) {
  const p = find(g, id);
  if (!p?.alive) return;
  p.alive = false;
  const deathSources = sources ||
    g.pendingCauses?.[id] || [cause(g, "desconhecida")];
  p.death = {
    round: g.round,
    phase: night ? "night" : "day",
    role: p.role,
    team: p.team,
    causes: deathSources,
  };
  record(g, "eliminacao", {
    type: "death",
    actors: deathSources.flatMap((c) => c.actors.map((a) => a.id)),
    targets: [id],
    detail: deathSources.map((c) => c.kind).join(", "),
  });
  g.deaths.push(id);
  if (wolf(p)) g.wolfDied = true;
  if (p.role === "cacador") g.queue.push("cacador");
  if (g.badge === id) g.queue.push("sucessor");
  if (night && p.role === "ratazana") {
    const i = g.players.indexOf(p);
    for (let n = 1; n < g.players.length; n++) {
      const q = g.players[(i + n) % g.players.length];
      if (q.alive && wolf(q)) {
        q.infected = g.round + 1;
        q.infectedBy = p.id;
        record(g, "ratazana", {
          actors: [p.id],
          targets: [q.id],
          detail: `Morte prevista na noite ${g.round + 1}.`,
        });
        break;
      }
    }
  }
  if (p.lover) {
    const loved = find(g, p.lover);
    if (loved?.alive) {
      g.loveDeaths ??= [];
      g.loveDeaths.push(loved.name);
    }
    dead(g, p.lover, night, [cause(g, "desgosto", [p.id])]);
  }
}
function convertWild(g) {
  for (const p of alive(g))
    if (
      p.role === "menino-selvagem" &&
      !wolf(p) &&
      p.model &&
      !find(g, p.model)?.alive
    ) {
      p.team = "lobos";
      record(g, "conversao", {
        actors: [p.id],
        targets: [p.id],
        detail: "O Modelo morreu.",
      });
      notice(
        g,
        p,
        "conversao",
        {},
        "O teu Modelo morreu. A partir de agora és Lobo.",
      );
    }
}
export function winner(g) {
  const a = alive(g),
    w = a.filter(wolf);
  if (!a.length)
    return { title: "A aldeia ficou em silêncio.", team: "nenhuma", ids: [] };
  if (a.length === 2 && a[0].lover === a[1].id)
    return { title: "O amor venceu.", team: "casal", ids: a.map((p) => p.id) };
  if (a.length === 1 && a[0].role === "lobo-judas")
    return { title: "O Lobo Judas venceu.", team: "judas", ids: [a[0].id] };
  if (!w.length)
    return {
      title: "A aldeia está a salvo.",
      team: "aldeia",
      ids: g.players.filter((p) => !wolf(p) && !p.lover).map((p) => p.id),
    };
  if (!a.some((p) => !wolf(p)) && !a.some((p) => p.role === "lobo-judas"))
    return {
      title: "A alcateia venceu.",
      team: "lobos",
      ids: g.players
        .filter((p) => wolf(p) && !p.lover && p.role !== "lobo-judas")
        .map((p) => p.id),
    };
  return null;
}
function checkEnd(g) {
  if (g.queue.length) return;
  if (!g.winner) g.winner = winner(g);
  if (g.winner) {
    for (const p of alive(g))
      if (p.role === "menino-selvagem" && !g.winner.ids.includes(p.id))
        g.winner.ids.push(p.id);
    g.phase = "ended";
    log(g, g.winner.title);
  }
}
function announce(g) {
  // Only announce resolved deaths. In particular an infected wolf dies before
  // the next hunt, but the village learns of this only at dawn (pp. 15, 26).
  const morning = (g.morning ??= {
    round: g.round,
    deaths: [],
    shots: [],
    infections: [],
    verdict: null,
  });
  for (const id of g.deaths) {
    const p = find(g, id);
    p.revealed = true;
    if (p.death.phase === "night") morning.deaths.push({ id, name: p.name });
    for (const source of p.death.causes) {
      if (source.kind === "cacador" && source.actors[0])
        morning.shots.push({
          hunter: source.actors[0].name,
          target: p.name,
          phase: p.death.phase,
        });
      if (source.kind === "ratazana") morning.infections.push(p.name);
    }
    if (p.death.causes.some((c) => c.caught)) notice(g, p, "menina");
    if (g.players.some((q) => q.infectedBy === id)) notice(g, p, "ratazana");
  }
  for (const name of g.loveDeaths || [])
    log(g, `${name} morreu de desgosto pelo seu amor.`);
  g.loveDeaths = [];
  if (g.deaths.length)
    log(
      g,
      `${new Intl.ListFormat("pt-PT").format(g.deaths.map((id) => find(g, id).name))} ${g.deaths.length === 1 ? "morreu" : "morreram"}.`,
    );
  else if (g.phase === "night") log(g, "A aldeia acordou sem vítimas.");
  convertWild(g);
}
function dawn(g) {
  g.timerEnd = null;
  g.deaths = [...(g.earlyDeaths || [])];
  g.earlyDeaths = [];
  for (const id of g.pending) dead(g, id, true);
  g.pending = [];
  g.queue.push(...(g.deferred || []));
  g.deferred = [];
  announce(g);
  g.phase = "day";
  g.deathContext = "night";
  g.votes = {};
  g.tie = null;
  g.runoff = false;
  const boar = holder(g, "javali");
  if (boar) {
    const a = alive(g),
      i = a.indexOf(boar);
    g.morning.boar =
      a.length > 1 &&
      (wolf(a[(i + 1) % a.length]) || wolf(a[(i + a.length - 1) % a.length]));
    log(
      g,
      g.morning.boar
        ? "O Javali fareja o perigo!"
        : "O Javali não fareja o perigo.",
    );
  }
  for (const p of alive(g)) {
    if (p.jailed) log(g, `${p.name} não pode falar nem votar hoje.`);
    if (p.immune) log(g, `${p.name} tem imunidade nesta votação.`);
  }
  checkEnd(g);
}
function clearFeedback(g) {
  g.feedback = null;
  g.feedbackFor = null;
  g.feedbackOffline = false;
  g.seerFeedback = null;
}
export function advance(g, data = {}) {
  assert(
    ["night", "day", "verdict", "vote"].includes(g.phase),
    "Não há nenhuma ação disponível.",
  );
  const d = stepDetails(g);
  assert(d, "Não há nenhuma ação pendente.");
  const s = d.id,
    ids = [...new Set(data.targets || [])];
  if (s === "alcateia") {
    assert(
      !ids.length,
      "A vítima é definida pelo consenso da alcateia, não pelo narrador.",
    );
    assert(
      packState(g).locked,
      "Aguarda o consenso e a confirmação de todos os Lobos.",
    );
  }
  assert(
    ids.every((id) => d.targets.includes(id)),
    "Escolha inválida.",
  );
  assert(
    ids.length === 0 || ids.length === d.count,
    "Escolhe o número indicado de jogadores.",
  );
  assert(!d.mandatory || ids.length === d.count, "Esta escolha é obrigatória.");
  clearFeedback(g);
  if (s === "desempate") {
    record(g, s, { actors: [g.tieBreak.actor], targets: ids });
    g.tieBreak = null;
    g.queue.shift();
    g.choices = null;
    g.interactionId = randomUUID();
    resolveVoteTarget(g, ids[0]);
    return;
  }
  const p = holder(g, actorRole(s));
  const actorIds =
    s === "alcateia"
      ? packVoters(g).map((q) => q.id)
      : s === "sucessor"
        ? [g.badge]
        : p
          ? [p.id]
          : [];
  if (s === "alcateia" && packState(g).target !== "none")
    ids.push(packState(g).target);
  let caughtGirl = false;
  const eventTargets =
    s === "alfa" ? g.bites || [] : s === "herdeira" ? [g.verdict] : ids;
  const performs =
    ids.length ||
    (["alfa", "herdeira"].includes(s) && data.use && d.enabled) ||
    (s === "ladrao" && Number.isInteger(data.reserve));
  if ((performs || s === "alcateia") && s !== "cacador")
    record(g, s, {
      actors: actorIds,
      targets: eventTargets,
      detail:
        s === "alcateia" && packState(g).target === "none"
          ? "Consenso: não atacar."
          : s === "ladrao"
            ? `Escolheu ${role(g.reserve[data.reserve])?.name}.`
            : "",
    });
  if (p && ["cupido", "ladrao", "menino-selvagem"].includes(s) && performs)
    p.used[s] = true;
  if (g.seen && ["alcateia", "lobo-vermelho", "lobo-judas"].includes(s)) {
    const girl = holder(g, "menina");
    if (girl) {
      caughtGirl = true;
      record(g, "menina", {
        actors: actorIds,
        targets: [girl.id],
        detail: "Apanhada a espreitar: substitui a vítima escolhida.",
      });
      girl.power = (girl.power || 0) - 1;
      ids.splice(0, ids.length, girl.id);
    }
    g.seen = false;
  }
  if (s === "ladrao" && d.enabled) {
    const i = data.reserve;
    const forced = g.reserve.every((r) => role(r).team === "lobos");
    assert(
      !forced || Number.isInteger(i),
      "O Ladrão tem de escolher uma das cartas Lobo.",
    );
    if (Number.isInteger(i)) {
      assert(i >= 0 && i < g.reserve.length, "Carta inválida.");
      const r = g.reserve[i];
      g.reserve[i] = p.role;
      p.role = r;
      p.team = role(r).team;
      changedCard(g, p, s);
    }
  }
  if (s === "menino-selvagem" && ids.length) {
    p.model = ids[0];
    notice(g, p, s, { model: find(g, p.model).name });
  }
  if (s === "cupido" && ids.length) {
    find(g, ids[0]).lover = ids[1];
    find(g, ids[1]).lover = ids[0];
  }
  if (s === "alcateia") {
    g.bites = [...ids];
    for (const id of ids)
      scheduleDeath(g, id, {
        ...cause(g, "alcateia", actorIds),
        caught: caughtGirl,
      });
  }
  if (s === "alfa" && data.use && d.enabled) {
    const victim = find(g, g.bites?.[0]);
    assert(victim, "Não há vítima para amaldiçoar.");
    victim.team = "lobos";
    victim.cursed = true;
    if (victim.role === "menino-selvagem") victim.model = null;
    notice(
      g,
      victim,
      s,
      {},
      "Foste amaldiçoado pelo Lobo Alfa. És Lobo e conservas o teu poder.",
    );
    cancelDeath(g, victim.id, ["alcateia"]);
    g.bites = [];
    p.used.alfa = true;
  }
  if (["lobo-vermelho", "lobo-judas", "veneno"].includes(s) && ids.length) {
    for (const id of ids)
      scheduleDeath(g, id, { ...cause(g, s, actorIds), caught: caughtGirl });
    if (s === "lobo-vermelho") g.bites.push(...ids);
    if (s === "lobo-judas") p.power = (p.power || 0) + 1;
    if (s === "veneno") {
      p.used.veneno = true;
      p.power = (p.power || 0) + (wolf(find(g, ids[0])) ? 8 : -5);
    }
  }
  if (s === "cura" && ids.length) {
    cancelDeath(g, ids[0], ["alcateia", "lobo-vermelho"]);
    p.used.cura = true;
  }
  if (s === "vidente" && ids.length) {
    const q = find(g, ids[0]);
    // Keep what the seer saw that night, even if the target changes sides.
    const vision = {
      round: g.round,
      name: q.name,
      team: wolf(q) ? "lobos" : "aldeia",
      noteIndex: p.notes.length,
    };
    (p.visions ??= []).push(vision);
    g.seerFeedback = { ...vision, offline: !!p.offline };
    feedback(
      g,
      p,
      `${q.name} é ${vision.team === "lobos" ? "Lobo" : "Aldeão"}.`,
    );
    p.notes.push(g.feedback);
  }
  if (s === "raposa" && ids.length) {
    const a = alive(g),
      i = a.findIndex((q) => q.id === ids[0]);
    const trio = [
      a[(i + a.length - 1) % a.length],
      a[i],
      a[(i + 1) % a.length],
    ];
    const yes = trio.some(wolf);
    feedback(
      g,
      p,
      yes
        ? "Há pelo menos um Lobo nesse trio."
        : "Não há Lobos nesse trio. A Raposa perdeu o poder.",
    );
    notice(g, p, s, { trio: trio.map((q) => q.name), danger: yes }, g.feedback);
    if (!yes) p.used.raposa = true;
    else p.power = (p.power || 0) + 1;
  }
  if (s === "prisao" && ids.length) {
    find(g, ids[0]).jailed = true;
    p.used.prisao = true;
  }
  if (s === "imunidade" && ids.length) {
    find(g, ids[0]).immune = true;
    p.used.imunidade = true;
  }
  if (s === "inquisidor" && ids.length) {
    p.used.inquisidor = true;
    const hits = ids.filter((id) => wolf(find(g, id))).length;
    const success = hits >= (g.initialWolves === 1 ? 1 : 2);
    notice(g, p, s, { success });
    p.power = (p.power || 0) + (success ? 30 : -3);
    if (success)
      g.winner = {
        title: "O Inquisidor salvou a aldeia.",
        team: "aldeia",
        ids: g.players.filter((q) => !wolf(q) && !q.lover).map((q) => q.id),
      };
    else scheduleDeath(g, p.id, cause(g, "inquisidor", [p.id]));
  }
  if (s === "careto" && ids.length) {
    p.used.careto = true;
    const a = find(g, ids[0]),
      b = find(g, ids[1]);
    [a.role, b.role] = [b.role, a.role];
    for (const q of [a, b]) {
      q.team = q.cursed ? "lobos" : role(q.role).team;
      q.used = q.role === "careto" ? { careto: true } : {};
      changedCard(g, q, s);
    }
  }
  if (s === "cacador" && ids.length) {
    const hunter = g.players.find(
      (q) => q.role === "cacador" && !q.alive && !q.shot,
    );
    if (hunter) {
      hunter.shot = true;
      hunter.power = (hunter.power || 0) + (wolf(find(g, ids[0])) ? 5 : -2);
    }
    g.deaths = [];
    record(g, "cacador", { actors: hunter ? [hunter.id] : [], targets: ids });
    dead(g, ids[0], g.phase === "night" || g.deathContext === "night", [
      cause(g, "cacador", hunter ? [hunter.id] : []),
    ]);
    announce(g);
    log(g, `Leva consigo ${find(g, ids[0]).name}.`);
    convertWild(g);
  }
  if (s === "sucessor" && ids.length) {
    g.badgeTransfer = {
      round: g.round,
      from: find(g, g.badge).name,
      to: find(g, ids[0]).name,
    };
    g.badge = ids[0];
  }
  if (s === "herdeira") {
    if (data.use) {
      const h = holder(g, "herdeira"),
        v = find(g, g.verdict);
      assert(h && !wolf(h) && !h.lover, "A Herdeira não pode usar o poder.");
      h.role = v.role;
      h.team = v.team;
      h.used = { ...v.used };
      h.notes = [...v.notes];
      h.visions = structuredClone(v.visions);
      h.model = v.model;
      // Private clues pass with the inherited character. Prior identities
      // and the former player's other personal notifications do not.
      const clues = (v.notices || []).filter(
        (n) => n.kind === v.role && ["raposa", "medium"].includes(n.kind),
      );
      (h.notices ??= []).push(...structuredClone(clues));
      changedCard(g, h, s);
    }
    finishVerdict(g);
  }
  if (s === "medium" && data.letter && d.enabled) {
    const recipient = holder(g, "medium");
    feedback(
      g,
      recipient,
      `Noite ${g.round}: recebeste a letra «${data.letter}».`,
    );
    notice(g, recipient, s, { letter: data.letter }, g.feedback);
    record(g, "medium", {
      actors: [recipient.id],
      detail: `Recebeu a letra «${data.letter}».`,
    });
  }
  g.interactionId = randomUUID();
  g.choices = null;
  g.queue.shift();
  if (!g.queue.length && g.phase === "night") dawn(g);
  else checkEnd(g);
}
export function vote(g, playerId, target) {
  assert(g.phase === "vote", "A votação ainda não está aberta.");
  assert(
    !g.tieBreak,
    "Os votos estão fechados. Aguarda o desempate da Insígnia.",
  );
  const p = find(g, playerId),
    t = find(g, target);
  assert(p?.alive && !p.jailed, "Não podes votar.");
  assert(t?.alive && !t.immune, "Esse jogador não pode receber votos.");
  assert(
    !g.tie || g.tie.includes(target),
    "Escolhe um dos jogadores empatados.",
  );
  assert(
    !(p.role === "menino-selvagem" && !wolf(p) && p.model === target),
    "Não podes votar no teu Modelo.",
  );
  const previous = g.votes[playerId];
  g.votes[playerId] = target;
  recordDecision(g, "vote", {
    actor: playerId,
    targets: [target],
    data: {
      previous: previous || null,
      weight: g.badge === playerId ? 2 : 1,
      runoff: !!g.runoff,
    },
  });
}
export function tally(g) {
  const c = {};
  for (const [id, target] of Object.entries(g.votes)) {
    const p = find(g, id);
    if (p?.alive && !p.jailed)
      c[target] = (c[target] || 0) + (g.badge === id ? 2 : 1);
  }
  return c;
}
function finishVerdict(g) {
  const victim = find(g, g.verdict);
  g.deaths = [];
  g.deathContext = "day";
  if (victim.role === "bebado" && g.round === 1 && !victim.lover)
    g.winner = {
      title: "O Bêbado enganou a aldeia.",
      team: "bebado",
      ids: [victim.id],
    };
  dead(g, victim.id, false, [
    cause(
      g,
      "aldeia",
      Object.entries(g.votes)
        .filter(([, target]) => target === victim.id)
        .map(([voter]) => voter),
    ),
  ]);
  g.lastExecuted = victim.id;
  announce(g);
  g.morning.verdict = victim.name;
  g.phase = "day";
  g.voted = true;
}
export function closeVote(g, target) {
  assert(g.phase === "vote", "Não há votação em curso.");
  assert(
    !g.tieBreak,
    "Aguarda a escolha de desempate do portador da Insígnia.",
  );
  assert(
    !target,
    "A escolha de desempate pertence ao jogador, não ao narrador.",
  );
  const counts = tally(g),
    max = Math.max(0, ...Object.values(counts));
  let tied = Object.keys(counts).filter((id) => counts[id] === max);
  recordDecision(g, "voteResult", {
    targets: tied,
    data: { tally: counts, votes: { ...g.votes }, runoff: !!g.runoff },
  });
  if (!max) {
    g.phase = "day";
    g.voted = true;
    log(g, "A aldeia não eliminou ninguém.");
    return;
  }
  if (tied.length > 1) {
    if (g.badge && find(g, g.badge)?.alive) {
      g.tie = tied;
      g.tieBreak = { actor: g.badge, candidates: tied };
      g.queue = ["desempate"];
      g.interactionId = randomUUID();
      g.choices = null;
      return;
    } else if (!g.runoff) {
      g.tie = tied;
      g.runoff = true;
      g.votes = {};
      log(g, "Empate. A aldeia vota novamente entre os suspeitos.");
      return;
    } else {
      g.phase = "day";
      g.voted = true;
      log(g, "O empate mantém-se. Ninguém é eliminado.");
      return;
    }
  }
  resolveVoteTarget(g, tied[0]);
}
function resolveVoteTarget(g, target) {
  g.verdict = target;
  const h = holder(g, "herdeira");
  if (h && !wolf(h) && !h.lover && h.id !== g.verdict) {
    g.phase = "verdict";
    g.queue = ["herdeira"];
  } else {
    finishVerdict(g);
    checkEnd(g);
  }
}
export function action(g, type, data = {}) {
  const before = { phase: g.phase, round: g.round, step: g.queue[0] || null };
  if (electionOpen(g))
    assert(
      !["openVote", "nextNight", "technicalWin", "advance"].includes(type),
      "Conclui ou cancela a eleição da Insígnia primeiro.",
    );
  switch (type) {
    case "note":
      g.hostNote = String(data.text || "").slice(0, 10000);
      break;
    case "timer":
      assert(g.phase === "day", "O temporizador é usado durante o debate.");
      g.timerEnd = data.minutes
        ? Date.now() + Math.min(15, Math.max(1, Number(data.minutes))) * 60000
        : null;
      break;
    case "manualPackVote":
    case "manualPackConfirm":
      assert(
        find(g, data.id)?.offline,
        "Este Lobo vota no próprio dispositivo.",
      );
      packAction(
        g,
        data.id,
        type === "manualPackVote" ? "vote" : "confirm",
        data,
      );
      break;
    case "configure":
      configure(g, data.mode, data.specials);
      break;
    case "add":
      addPlayer(g, data.name).offline = true;
      break;
    case "manualVote":
      assert(
        find(g, data.id)?.offline,
        "Este jogador vota no próprio dispositivo.",
      );
      vote(g, data.id, data.target);
      break;
    case "powerScore":
      assert(g.phase === "ended", "A pontuação é revista no final.");
      assert(find(g, data.id), "Jogador inválido.");
      assert(
        Number.isInteger(data.points) && Math.abs(data.points) <= 100,
        "Pontuação inválida.",
      );
      find(g, data.id).power = data.points;
      break;
    case "technicalWin":
      assert(
        g.phase === "day" && !g.queue.length,
        "Conclui as ações pendentes.",
      );
      assert(
        alive(g).filter(wolf).length >= alive(g).filter((p) => !wolf(p)).length,
        "A alcateia ainda não tem maioria.",
      );
      assert(
        !alive(g).some((p) => p.lover || p.role === "lobo-judas"),
        "Resolve primeiro os objetivos do casal e do Judas.",
      );
      g.winner = {
        title: "A alcateia venceu por empate técnico.",
        team: "lobos",
        ids: g.players
          .filter((p) => wolf(p) && !p.lover && p.role !== "lobo-judas")
          .map((p) => p.id),
      };
      checkEnd(g);
      break;
    case "remove": {
      assert(g.phase === "lobby", "A partida já começou.");
      const removed = find(g, data.id);
      if (removed?.joinHash) {
        // A delayed join must not undo the narrator's removal.
        const now = Date.now();
        g.removedJoins ??= {};
        for (const [digest, expiry] of Object.entries(g.removedJoins))
          if (expiry < now) delete g.removedJoins[digest];
        g.removedJoins[removed.joinHash] = now + 120000;
      }
      if (removed && g.receipts) delete g.receipts[removed.id];
      g.players = g.players.filter((p) => p.id !== data.id);
      break;
    }
    case "start":
      start(g);
      break;
    case "manualPower":
      assert(
        find(g, data.id)?.offline,
        "Este jogador escolhe no próprio dispositivo.",
      );
      submitPower(g, data.id, data);
      break;
    case "advance": {
      const turn = powerTurn(g);
      if (turn) {
        assert(turn.ready, "Aguarda a escolha da personagem no seu telemóvel.");
        assert(
          !(data.targets?.length || data.use || Number.isInteger(data.reserve)),
          "A escolha pertence ao jogador.",
        );
        advance(g, turn.submissions[turn.actors[0].id]);
      } else advance(g, data);
      break;
    }
    case "openVote":
      assert(
        g.phase === "day" && !g.queue.length && !g.voted,
        "A votação não está disponível.",
      );
      g.phase = "vote";
      g.timerEnd = null;
      g.votes = {};
      break;
    case "closeVote":
      closeVote(g, data.target);
      break;
    case "nextNight":
      assert(
        g.phase === "day" && !g.queue.length && g.voted,
        "Conclui a votação e as ações pendentes.",
      );
      g.phase = "night";
      g.timerEnd = null;
      g.round++;
      g.morning = null;
      g.badgeTransfer = null;
      g.voted = false;
      g.deathContext = "night";
      g.pending = [];
      g.pendingCauses = {};
      resetPack(g);
      g.bites = [];
      clearFeedback(g);
      for (const p of g.players) {
        p.jailed = false;
        p.immune = false;
      }
      g.queue = [];
      g.deaths = [];
      for (const p of g.players.filter(
        (p) => p.infected === g.round && p.alive,
      ))
        dead(g, p.id, true, [
          cause(g, "ratazana", p.infectedBy ? [p.infectedBy] : []),
        ]);
      g.earlyDeaths = [...g.deaths];
      g.deferred = [...g.queue];
      g.queue = nightSteps(g);
      g.nightPlan = [...g.queue];
      log(g, "A aldeia adormeceu.");
      break;
    case "openBadgeElection":
      openBadgeElection(g);
      break;
    case "closeBadgeElection":
      closeBadgeElection(g);
      break;
    case "cancelBadgeElection":
      assert(electionOpen(g), "Não há eleição aberta.");
      g.badgeElection = null;
      break;
    case "manualBadgeVote":
      assert(
        find(g, data.id)?.offline,
        "Este jogador vota no próprio dispositivo.",
      );
      badgeVote(g, data.id, data.key, data.target);
      break;
    case "badge":
      throw Error("A Insígnia é eleita pelos jogadores. Abre a eleição.");
    case "seen":
      assert(
        g.phase === "night" &&
          ["alcateia", "lobo-vermelho", "lobo-judas"].includes(g.queue[0]),
        "A Menina só pode ser vista durante a caçada.",
      );
      assert(
        holder(g, "menina") && !wolf(holder(g, "menina")),
        "Não há Menina que possa ser apanhada.",
      );
      g.seen = true;
      break;
    case "reset": {
      const fresh = createGame(g.code, g.name);
      fresh.host = g.host;
      if (g.creationHash) fresh.creationHash = g.creationHash;
      if (g.removedJoins) fresh.removedJoins = g.removedJoins;
      fresh.players = g.players.map((p) => ({
        ...(p.joinHash ? { joinHash: p.joinHash } : {}),
        id: p.id,
        token: p.token,
        offline: p.offline,
        name: p.name,
        alive: true,
        notes: [],
      }));
      for (const key of Object.keys(g)) delete g[key];
      Object.assign(g, fresh);
      break;
    }
    default:
      throw new Error("Ação desconhecida.");
  }
  recordDecision(g, `host:${type}`, {
    targets:
      type === "start" ? g.players.map((p) => p.id) : data.id ? [data.id] : [],
    detail: type === "note" ? "Notas privadas atualizadas." : "",
    data: {
      before,
      ...(type === "configure"
        ? { mode: g.mode, specials: g.specials }
        : type === "powerScore"
          ? { points: data.points }
          : type === "timer"
            ? { minutes: data.minutes || null }
            : {}),
    },
  });
  g.revision++;
}
export function view(g, token) {
  const host = token === g.host,
    p = g.players.find((p) => p.token === token);
  assert(host || p, "Sessão inválida. Volta a entrar na aldeia.");
  const publicDead = (q) => !q.alive && q.revealed;
  const result = {
    code: g.code,
    name: g.name,
    phase: g.phase,
    mode: g.mode,
    specials: g.specials,
    deckCounts: g.deckCounts,
    round: g.round,
    revision: g.revision,
    isHost: host,
    players: g.players.map((q) => ({
      id: q.id,
      name: q.name,
      offline: q.offline,
      alive: publicDead(q) ? false : true,
      jailed: (host || g.phase !== "night") && q.jailed,
      immune: (host || g.phase !== "night") && q.immune,
      ...(host || publicDead(q) || g.phase === "ended"
        ? {
            role: q.role,
            team: q.team,
            alive: q.alive,
            ...(g.phase === "ended" ? { lover: q.lover } : {}),
          }
        : {}),
      ...(host
        ? {
            used: q.used,
            lover: q.lover,
            model: q.model,
            death: q.death,
            powers: powerStatus(g, q),
            pending: g.pending.includes(q.id),
            pendingCauses: g.pendingCauses?.[q.id] || [],
            infected: q.infected,
            infectedBy: q.infectedBy,
            cursed: q.cursed,
            notes: q.notes,
          }
        : {}),
    })),
    badge: g.badge,
    ...(g.badgeTransfer ? { badgeTransfer: g.badgeTransfer } : {}),
    badgeElection: electionView(g, p?.id, host),
    pendingTieBreak: g.tieBreak || null,
    log: g.log,
    ...(g.morning ? { morning: g.morning } : {}),
    winner: g.phase === "ended" ? g.winner : null,
    voted: g.voted,
    tally: g.phase === "vote" ? tally(g) : {},
    voteCount: Object.keys(g.votes).length,
    tie: g.tie,
    runoff: g.runoff,
    timerEnd: g.timerEnd,
  };
  if (host)
    Object.assign(result, {
      step: stepDetails(g),
      events: g.events || [],
      decisionHistory: g.decisions || [],
      historyComplete: g.historyComplete === true,
      historyStartedAt: g.historyStartedAt || null,
      nightPlan: (g.nightPlan || g.queue).map((id) => ({
        id,
        title: STEP_INFO[id]?.[0],
      })),
      feedback: g.feedback,
      feedbackFor: g.feedbackFor,
      feedbackOffline: !!g.feedbackOffline,
      ...(g.seerFeedback ? { seerFeedback: g.seerFeedback } : {}),
      seen: g.seen,
      votes: g.votes,
      verdict: g.verdict,
      hostNote: g.hostNote || "",
      privatePlayers: g.players.map((q) => ({
        id: q.id,
        notes: q.notes,
        infected: q.infected,
        cursed: q.cursed,
        used: q.used,
      })),
    });
  if (
    g.phase === "night" &&
    g.queue[0] === "alcateia" &&
    (host || (p?.alive && p.team === "lobos"))
  )
    result.pack = packState(g);
  // An heir may now hold the same role as an eliminated player. Never expose
  // the new holder's inventory to the former witch.
  const witch = host
    ? (holder(g, "bruxa") ?? g.players.find((q) => q.role === "bruxa"))
    : p;
  if (witch?.role === "bruxa")
    result.potions = {
      cura: !!witch.used.cura,
      veneno: !!witch.used.veneno,
    };
  const turn = powerTurn(g);
  if (host && turn) {
    result.powerTurn = {
      key: turn.key,
      ready: turn.ready,
      actors: turn.actors.map((a) => ({
        id: a.id,
        name: a.name,
        offline: !!a.offline,
        submitted: !!turn.submissions[a.id],
        choice: turn.submissions[a.id] || null,
        action: a.offline ? personalTurn(g, turn, a) : null,
      })),
    };
    result.step.canAdvance = turn.ready;
  }
  if (p) result.myAction = personalTurn(g, turn, p);
  if (g.phase === "ended") result.scores = g.players.map((q) => score(g, q));
  if (p)
    result.me = {
      id: p.id,
      role: p.role,
      team: p.team,
      alive: p.alive,
      notes: p.notes,
      ...(p.notices?.length ? { notices: p.notices } : {}),
      ...(p.visions?.length ? { visions: p.visions } : {}),
      lover: p.lover ? find(g, p.lover)?.name : null,
      model: p.model ? find(g, p.model)?.name : null,
      ...(p.alive && p.role === "medium" && turn?.step.id === "medium"
        ? { awaitingLetter: true }
        : {}),
      jailed: g.phase !== "night" && p.jailed,
      immune: g.phase !== "night" && p.immune,
      vote: g.votes[p.id],
    };
  return result;
}

export function score(g, p) {
  const survives = {
    lobeco: 5,
    "lobo-alfa": 10,
    "lobo-vermelho": 8,
    "lobo-judas": 30,
    vidente: 3,
    javali: 2,
    medium: 2,
    policia: 2,
    ratazana: 2,
    "menino-selvagem": wolf(p) ? 5 : 1,
  };
  const won = g.winner?.ids.includes(p.id);
  if (g.winner?.team === "bebado" && won)
    return { id: p.id, team: 0, survival: 0, power: 20, couple: 0, total: 20 };
  const couple = p.lover && g.winner?.team === "casal" && won ? 10 : 0;
  const team =
    !p.lover && p.role !== "lobo-judas" && g.winner?.team === p.team ? 2 : 0;
  const survival = p.alive && !p.lover ? survives[p.role] || 1 : 0;
  const power = p.power || 0;
  return {
    id: p.id,
    team,
    survival,
    power,
    couple,
    total: team + survival + power + couple,
  };
}

// A private, authenticated turn. Only its owner receives targets and controls.
export function powerTurn(g) {
  const step = stepDetails(g);
  if (!step || step.id === "alcateia" || !step.enabled || g.phase === "ended")
    return null;
  const s = step.id;
  let actors;
  if (s === "cacador")
    actors = g.players.filter(
      (p) => p.role === "cacador" && !p.alive && !p.shot,
    );
  else if (s === "desempate")
    actors = g.players.filter((p) => p.id === g.tieBreak.actor);
  else if (s === "sucessor") actors = g.players.filter((p) => p.id === g.badge);
  else if (s === "apaixonados") actors = alive(g).filter((p) => p.lover);
  else if (s === "medium") actors = letterSenders(g);
  else actors = [holder(g, actorRole(s))].filter(Boolean);
  if (!actors.length) return null;
  const key = `${g.interactionId || "legacy"}:${g.round}:${g.phase}:${s}`;
  const submissions = g.choices?.key === key ? g.choices.submissions : {};
  return {
    key,
    step,
    actors,
    submissions,
    ready: actors.every((p) => submissions[p.id]),
  };
}
function personalTurn(g, turn, p) {
  if (!turn?.actors.some((a) => a.id === p.id)) return null;
  const s = turn.step.id;
  return {
    key: turn.key,
    ...(s === "veneno"
      ? { healedName: healedTonight(g)?.name, cureUsed: !!p.used.cura }
      : {}),
    id: s,
    title: turn.step.title,
    ...(turn.step.victimName ? { victimName: turn.step.victimName } : {}),
    kind:
      s === "medium"
        ? "letter"
        : s === "ladrao"
          ? "reserve"
          : ["alfa", "herdeira"].includes(s)
            ? "use"
            : turn.step.count === 0
              ? "ack"
              : "targets",
    count: turn.step.count,
    mandatory: turn.step.mandatory,
    targets: turn.step.targets.map((id) => ({ id, name: find(g, id).name })),
    reserve: s === "ladrao" ? g.reserve : undefined,
    forceReserve:
      s === "ladrao" && g.reserve.every((id) => role(id).team === "lobos"),
    partner: s === "apaixonados" ? find(g, p.lover)?.name : undefined,
    submitted: !!turn.submissions[p.id],
    choice: turn.submissions[p.id] || null,
  };
}
export function submitPower(g, playerId, data = {}) {
  const turn = powerTurn(g);
  assert(
    turn && data.key === turn.key,
    "Esta escolha já não pertence à etapa atual.",
  );
  assert(
    turn.actors.some((p) => p.id === playerId),
    "Esta ação pertence a outra personagem.",
  );
  assert(!turn.submissions[playerId], "A tua escolha já foi confirmada.");
  const choice = {
    targets: Array.isArray(data.targets) ? data.targets : [],
    use: data.use === true,
  };
  // The engine deduplicates targets. Never store a longer list in the receipt.
  if (turn.step.id === "cupido")
    assert(
      choice.targets.length === 2,
      "O Cupido tem de escolher duas pessoas diferentes.",
    );
  if (Number.isInteger(data.reserve)) choice.reserve = data.reserve;
  if (turn.step.id === "medium") {
    const letter = String(data.letter || "")
      .trim()
      .normalize("NFC")
      .toLocaleUpperCase("pt-PT");
    assert(/^\p{L}$/u.test(letter), "Envia apenas uma letra.");
    choice.letter = letter;
  }
  // Reuse every rule of the engine, but do not apply effects before narration advances.
  const preview = structuredClone(g);
  advance(preview, choice);
  if (!g.choices || g.choices.key !== turn.key)
    g.choices = { key: turn.key, submissions: {} };
  g.choices.submissions[playerId] = choice;
  recordDecision(g, "powerChoice", {
    actor: playerId,
    targets: choice.targets,
    detail: turn.step.id,
    data: {
      ...choice,
      key: turn.key,
      skipped:
        !turn.step.mandatory &&
        !choice.targets.length &&
        !choice.use &&
        !Number.isInteger(choice.reserve) &&
        !choice.letter &&
        (turn.step.count > 0 ||
          ["alfa", "herdeira", "ladrao"].includes(turn.step.id)),
    },
  });
  g.revision++;
}
