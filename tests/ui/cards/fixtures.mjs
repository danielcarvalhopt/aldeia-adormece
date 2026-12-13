// Test-only snapshots. The local server resumes each room immediately before
// the interaction under test. Never use live credentials or a production store.
import {
  createGame,
  addPlayer,
  configure,
  start,
  action,
  vote,
  packAction,
  badgeVote,
  view,
} from "../../../server/game.js";
import { ROLES, role } from "../../../src/game-data.js";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { resolve } from "node:path";
const names = [
  "Tiago",
  "Marta",
  "Duarte",
  "Leonor",
  "Bruno",
  "Inês",
  "Rafael",
  "Clara",
  "Ana",
  "Rita",
  "João",
  "Hugo",
  "Eva",
  "André",
  "Luís",
];
const ids = ROLES.map((r) => r.id)
  .filter((id) => !["bruxa", "cupido", "vidente"].includes(id))
  .concat("insignia");
const wolf = "lobeco",
  villager = "aldeao";
function room(code, id) {
  const special = id === "insignia" ? villager : id;
  const n = id === "lobo-vermelho" ? 15 : 8;
  const specials = [special].filter((r) => ![wolf, villager].includes(r));
  if (id === "herdeira") specials.push("cacador");
  // Draw a legal reserve, then place the dealt cards around the table in a
  // known order. No client ever receives other players' credentials.
  let g;
  do {
    g = createGame(code, "Vale da Lua");
    for (const name of names.slice(0, n)) addPlayer(g, name);
    configure(g, "avancada", specials);
    start(g);
  } while (
    id === "ladrao" &&
    !(g.reserve.includes(wolf) && g.reserve.includes(villager))
  );
  const pool = g.players.map((p) => p.role);
  const take = (roleId) => {
    assert(pool.includes(roleId));
    return pool.splice(pool.indexOf(roleId), 1)[0];
  };
  const order = [take(special)];
  if (id === "herdeira") order.push(take("cacador"));
  else if (id === "javali" || id === "lobo-judas" || id === "lobeco")
    order.push(take(wolf));
  else order.push(take(villager));
  order.push(take(pool.includes(wolf) ? wolf : villager));
  order.push(...pool.sort((a, b) => b.localeCompare(a)));
  for (const [i, p] of g.players.entries()) {
    p.role = order[i];
    p.team = role(p.role).team;
  }
  assert.equal(order[0], special);
  const p = g.players;
  const pack = (target, advance = true) => {
    const wolves = p.filter((q) => q.team === "lobos" && q.alive);
    for (const q of wolves)
      packAction(g, q.id, "vote", {
        target: p[target]?.id || "none",
        round: g.round,
      });
    for (const q of wolves)
      packAction(g, q.id, "confirm", {
        version: g.pack.version,
        round: g.round,
      });
    if (advance) action(g, "advance");
  };
  const election = (target, skipFirst = false) => {
    action(g, "openVote");
    for (const [i, q] of p.entries())
      if (q.alive && (!skipFirst || i !== 0))
        vote(g, q.id, p[typeof target === "number" ? target : target[i]].id);
    if (!skipFirst) action(g, "closeVote");
  };
  switch (id) {
    case "lobeco":
    case "ladrao":
    case "javali":
    case "menino-selvagem":
    case "menina":
      break;
    case "bebado":
      pack();
      election(0, true);
      break;
    case "aldeao":
      pack();
      election([0, 2, 1, 1, 2, 1, 2, 3], true);
      break;
    case "lobo-alfa":
    case "lobo-vermelho":
      pack(1);
      break;
    case "cacador":
      pack(0, false);
      break;
    case "ratazana":
      pack(0, false);
      break;
    case "herdeira":
      pack();
      election(1);
      break;
    case "medium":
      pack();
      election(1);
      action(g, "nextNight");
      pack();
      break;
    case "insignia":
      pack();
      action(g, "openBadgeElection");
      for (const q of p) badgeVote(g, q.id, g.badgeElection.key, p[0].id);
      action(g, "closeBadgeElection");
      election(0);
      break;
    default:
      pack();
      break;
  }
  return g;
}
const dir = resolve(process.env.CARD_TEST_DIR || "tmp/cards-show", "data");
await mkdir(dir, { recursive: true });
const rooms = {},
  sessions = {};
for (const batch of ["mobile", "record", "repeat"]) {
  sessions[batch] = {};
  for (const id of ids) {
    const code = String(518201 + Object.keys(rooms).length);
    const g = room(code, id);
    const who = g.players[0];
    assert.ok(view(g, who.token).me);
    assert.ok(view(g, g.host).isHost);
    rooms[code] = g;
    sessions[batch][id] = {
      code,
      role: role(id)?.name || "Insígnia",
      host: g.host,
      people: g.players.map(({ name, token, role }) => ({ name, token, role })),
    };
    if (batch === "mobile")
      console.log(
        id,
        who.role,
        g.queue[0] || g.phase,
        g.players
          .slice(1, 4)
          .map((q) => q.role)
          .join(" "),
      );
  }
}
for (const [name, data] of [
  ["rooms", rooms],
  ["sessions", sessions],
])
  await writeFile(dir + "/" + name + ".json", JSON.stringify(data), {
    mode: 0o600,
    flag: "wx",
  });
