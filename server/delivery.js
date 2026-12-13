import { createHash, randomBytes } from "node:crypto";

const key = (s) => typeof s === "string" && /^[0-9a-f]{64}$/.test(s);
const hash = (s) => createHash("sha256").update(s).digest("hex");

export function joinHash(joinKey) {
  if (joinKey === undefined) return null;
  if (!key(joinKey)) throw Error("Pedido de entrada inválido.");
  return hash(joinKey);
}

function seat(g, token) {
  if (token === g.host) return "host";
  const player = g.players.find((p) => p.token === token);
  if (!player) throw Error("Sessão inválida. Volta a entrar na aldeia.");
  return player.id;
}

// Keep the ballot stable for concurrent voters. A narrator closing a ballot
// must see any changed votes first. Never send the inputs of this hash.
export function syncFor(g, token) {
  const who = seat(g, token);
  const scope = [
    g.interactionId || g.historyStartedAt,
    g.phase,
    g.round,
    !!g.runoff,
    !!g.voted,
    g.badgeElection?.key,
  ];
  const sync = {
    turn: hash(JSON.stringify(scope)),
    last: g.receipts?.[who] ?? null,
  };
  // Only irreversible transitions depend on the exact roster or votes.
  // Concurrent voters must not interrupt manual votes or a note being saved.
  if (who === "host") {
    if (g.phase === "vote") sync.review = hash(JSON.stringify(g.votes));
    if (g.badgeElection)
      sync.review = hash(JSON.stringify(g.badgeElection.votes));
    if (g.phase === "lobby")
      sync.review = hash(JSON.stringify(g.players.map((p) => p.id)));
  }
  return sync;
}

// Run inside the server's serial queue. A duplicate may already have moved
// the game to a different step, so check the receipt BEFORE the turn.
export function alreadyApplied(g, token, { delivery, action }) {
  if (delivery === undefined) return false; // Older clients.
  if (
    !key(delivery?.id) ||
    !key(delivery.turn) ||
    !(delivery.last === null || key(delivery.last))
  )
    throw Error("Confirmação de jogada inválida.");
  const { turn, last, review } = syncFor(g, token);
  if (delivery.id === last) return true;
  const mustReview = ["start", "closeVote", "closeBadgeElection"].includes(
    action,
  );
  if (
    turn !== delivery.turn ||
    last !== delivery.last ||
    (mustReview && review !== delivery.review)
  )
    throw Error("A mesa mudou. Revê a jogada antes de voltar a confirmar.");
  return false;
}

// Only the most recent receipt per seat is needed. A newer command changes
// the predecessor, including when a second tab uses an older client.
export function recordReceipt(draft, token, delivery) {
  draft.receipts ??= {};
  draft.receipts[seat(draft, token)] =
    delivery?.id ?? randomBytes(32).toString("hex");
}
