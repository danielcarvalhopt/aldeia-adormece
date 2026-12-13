import { test } from "node:test";
import assert from "node:assert/strict";
import { newCreationKey, openRoomConnection } from "../src/room-connection.js";

import { readPending, savePending } from "../src/pending.js";

function setup(t, initialPending = null) {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: 1000 });
  const session = { code: "111111", token: "old" };
  const ui = { session, busy: false, state: null };
  const browser = Object.assign(new EventTarget(), {
    document: new EventTarget(),
  });
  let active;
  const connection = openRoomConnection({
    browser,
    initialSession: session,
    initialPending,
    socketFactory() {
      active = {
        readyState: WebSocket.OPEN,
        sent: [],
        send(data) {
          this.sent.push(JSON.parse(data));
        },
        receive(data) {
          this.onmessage({ data: JSON.stringify(data) });
        },
        close() {
          this.readyState = WebSocket.CLOSED;
          this.onclose();
        },
      };
      return active;
    },
    setSession(value) {
      ui.session = value;
    },
    setState(value) {
      ui.state = value;
    },
    setBusy(value) {
      ui.busy = value;
    },
    setConnected(value) {
      ui.connected = value;
    },
    setError(value) {
      ui.error = value;
    },
    onEntry() {
      ui.entered = true;
    },
  });
  t.after(() => connection.close());
  active.onopen();
  const first = active;
  function reconnect() {
    t.mock.timers.tick(2000);
    active.onopen();
    return active;
  }
  assert.deepEqual(first.sent.shift(), { type: "resume", ...session });
  const create = { type: "create", name: "Teste", createKey: newCreationKey() };
  return {
    browser,
    connection,
    create,
    ui,
    first,
    reconnect,
    current: () => active,
  };
}

test("a sessão antiga, um duplo toque e uma resposta tardia não interrompem a criação", (t) => {
  const { connection, create, first, ui, reconnect } = setup(t);
  connection.pause();
  connection.send(create);
  connection.send({ ...create, createKey: newCreationKey() });
  first.receive({ type: "state", state: { code: "111111" } });
  first.receive({
    type: "error",
    invalidSession: true,
    message: "Sessão expirada",
  });
  assert.equal(ui.error, "");
  assert.equal(ui.busy, true);
  assert.equal(ui.state, null);
  assert.deepEqual(first.sent, [create]);
  first.close();
  const next = reconnect();
  first.receive({ type: "session", code: "111111", token: "old" });
  assert.equal(ui.session, null);
  assert.deepEqual(next.sent, [create]);
  next.receive({ type: "session", code: "222222", token: "new" });
  assert.equal(ui.session.token, "new");
  assert.equal(ui.busy, false);
});

test("cancelar durante a reconexão interrompe o reenvio e não retoma a sala anterior", (t) => {
  const { connection, create, first, ui, reconnect } = setup(t);
  connection.pause();
  connection.send(create);
  first.close();
  connection.cancelEntry();
  assert.deepEqual(reconnect().sent, []);
  t.mock.timers.tick(30000);
  assert.equal(ui.busy, false);
  assert.equal(ui.entered, undefined);
});

test("pedido sem resposta e duas falhas de ligação devolvem o controlo ao narrador", (t) => {
  const { connection, create, ui, current, reconnect } = setup(t);
  connection.send(create);
  t.mock.timers.tick(10000);
  for (let i = 0; i < 2; i++) {
    t.mock.timers.tick(2000);
    current().close();
  }
  assert.equal(ui.busy, false);
  assert.match(ui.error, /Tenta novamente/);
  const retry = reconnect();
  assert.deepEqual(retry.sent, []);
  connection.send(create);
  assert.deepEqual(retry.sent, [create]);
});

test("o tempo de espera da criação não interrompe uma entrada lenta nem repete um voto", (t) => {
  const { connection, first, ui, reconnect } = setup(t);
  const join = { type: "join", code: "222222", name: "Rita" };
  connection.send(join);
  t.mock.timers.tick(15000);
  assert.equal(ui.connected, true);
  first.receive({ type: "session", code: join.code, token: "player" });
  connection.send({ type: "vote", target: "Marta" });
  first.close();
  assert.deepEqual(reconnect().sent, [
    { type: "resume", code: join.code, token: "player" },
  ]);
});

const snapshot = (turn, last = null, extra = {}) => ({
  type: "state",
  state: { code: "111111", ...extra },
  sync: { turn, last },
});

test("um estado alheio não confirma a ação e a retoma só repete o pedido em falta", (t) => {
  const { connection, first, ui, reconnect } = setup(t);
  first.receive(snapshot("dia"));
  connection.send({ type: "vote", target: "Ana" });
  const [vote] = first.sent;
  assert.match(vote.delivery.id, /^[0-9a-f]{64}$/);
  first.receive(snapshot("dia", null, { voteCount: 3 }));
  assert.equal(ui.busy, true);
  connection.send({ type: "vote", target: "Rita" });
  assert.equal(first.sent.length, 1);
  first.close();
  const next = reconnect();
  assert.equal(ui.connected, false);
  assert.deepEqual(next.sent, [{ type: "resume", ...ui.session }]);
  next.receive(snapshot("dia"));
  next.receive(snapshot("dia"));
  assert.deepEqual(next.sent.slice(1), [vote]);
  assert.equal(ui.busy, true);
  next.close();
  const final = reconnect();
  final.receive(snapshot("noite", vote.delivery.id));
  assert.equal(ui.connected, true);
  assert.equal(ui.busy, false);
  assert.equal(ui.error, "");
  assert.equal(final.sent.length, 1);
});

for (const [reason, stale] of [
  ["outra fase", snapshot("noite")],
  ["voto mais recente", snapshot("dia", "novo")],
  ["consenso alterado", snapshot("dia", null, { pack: { version: 6 } })],
]) {
  test("interrompe a repetição se houver " + reason, (t) => {
    const { connection, first, ui, reconnect } = setup(t);
    first.receive(snapshot("dia"));
    connection.send({ type: "packConfirm", round: 1, version: 4 });
    first.close();
    const next = reconnect();
    next.receive(stale);
    assert.equal(next.sent.length, 1);
    assert.equal(ui.busy, false);
    assert.match(ui.error, /mesa mudou/);
  });
}

test("o silêncio do servidor não deixa o guião bloqueado nem avança duas vezes", (t) => {
  const { connection, first, ui, reconnect } = setup(t);
  first.receive(snapshot("s1"));
  connection.send({ type: "action", action: "advance" });
  t.mock.timers.tick(10000);
  assert.equal(ui.busy, true);
  const next = reconnect();
  const id = first.sent[0].delivery.id;
  next.receive(snapshot("s2", id));
  first.receive(snapshot("s1"));
  assert.equal(next.sent.length, 1);
  assert.equal(ui.busy, false);
  assert.equal(ui.connected, true);
});

test("após 60 segundos a ação expira e uma resposta tardia não a pode reabrir", (t) => {
  const { connection, first, ui, reconnect } = setup(t);
  first.receive(snapshot("noite"));
  connection.send({ type: "powerChoice", key: "k", targets: ["P"] });
  first.close();
  t.mock.timers.tick(60000);
  assert.equal(ui.busy, false);
  assert.match(ui.error, /confirmar/);
  const next = reconnect();
  next.receive(snapshot("noite"));
  assert.equal(next.sent.length, 1);
});

test("a escolha só sobrevive ao recarregamento no mesmo separador, sala e sessão", (t) => {
  const storage = new Map();
  const prior = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    value: {
      setItem: (k, v) => storage.set(k, v),
      getItem: (k) => storage.get(k),
      removeItem: (k) => storage.delete(k),
    },
  });
  t.after(() => {
    if (prior) Object.defineProperty(globalThis, "sessionStorage", prior);
    else delete globalThis.sessionStorage;
  });
  const owner = { code: "111111", token: "old" };
  const request = {
    expires: 61000,
    owner,
    data: {
      type: "powerChoice",
      key: "k",
      targets: ["P"],
      delivery: { id: "i", last: null, turn: "s1" },
    },
  };
  for (const [session, invite, time] of [
    [owner, "222222", 1100],
    [{ ...owner, token: "other" }, null, 1100],
    [owner, null, 61001],
  ]) {
    savePending(request);
    assert.equal(readPending(session, invite, time), null);
    assert.equal(storage.size, 0);
  }
  savePending(request);
  const { first, ui } = setup(t, readPending(owner, null, 1100));
  assert.equal(ui.busy, true);
  first.receive(snapshot("s1"));
  assert.deepEqual(first.sent, [request.data]);
  first.receive(snapshot("s1", "i"));
  assert.equal(storage.size, 0);
  assert.equal(ui.busy, false);
});

test("uma sessão revogada durante um corte não pode voltar a votar", (t) => {
  const { connection, first, ui, reconnect } = setup(t);
  first.receive(snapshot("dia"));
  connection.send({ type: "vote", target: "A" });
  first.close();
  const next = reconnect();
  next.receive({
    type: "error",
    invalidSession: true,
    message: "Sessão inválida",
  });
  assert.equal(ui.state, null);
  assert.equal(ui.session, null);
  assert.equal(ui.busy, false);
  next.close();
  assert.deepEqual(reconnect().sent, []);
});

test("uma ligação silenciosa recupera mesmo sem receber close ou um evento de rede", (t) => {
  const { first, current, ui } = setup(t);
  first.receive({ ...snapshot("noite"), canPing: true });
  t.mock.timers.tick(8000);
  assert.deepEqual(first.sent, [{ type: "ping" }]);
  first.receive({ type: "pong" });
  t.mock.timers.tick(8000);
  assert.equal(first.sent.length, 2);
  t.mock.timers.tick(4000);
  assert.equal(first.readyState, WebSocket.CLOSED);
  assert.equal(ui.connected, false);
  const next = current();
  next.onopen();
  assert.deepEqual(next.sent, [{ type: "resume", ...ui.session }]);
  next.receive({ ...snapshot("noite", null, { voteCount: 1 }), canPing: true });
  first.receive(snapshot("noite", null, { voteCount: 0 }));
  assert.equal(ui.state.voteCount, 1);
  assert.equal(ui.connected, true);
});

test("a abertura de uma ligação bloqueada tem prazo e ignora a resposta tardia", (t) => {
  const { first, current, ui } = setup(t);
  first.receive(snapshot("dia"));
  first.close();
  t.mock.timers.tick(2000);
  const stuck = current();
  stuck.readyState = WebSocket.CONNECTING;
  t.mock.timers.tick(10000);
  assert.equal(stuck.readyState, WebSocket.CLOSED);
  t.mock.timers.tick(2000);
  const next = current();
  assert.notEqual(stuck, next);
  stuck.onopen();
  assert.deepEqual(stuck.sent, []);
  next.onopen();
  next.receive(snapshot("desempate"));
  assert.equal(ui.connected, true);
});

test("trocar de rede cancela a ligação antiga e aguarda o recibo, sem repetir o voto", (t) => {
  const { first, browser, current, connection, ui } = setup(t);
  first.receive({ ...snapshot("dia"), canPing: true });
  connection.send({ type: "vote", target: "Marta" });
  const { id } = first.sent[0].delivery;
  browser.dispatchEvent(new Event("offline"));
  assert.equal(ui.connected, false);
  browser.dispatchEvent(new Event("online"));
  const next = current();
  next.onopen();
  assert.deepEqual(next.sent, [{ type: "resume", ...ui.session }]);
  next.receive({ ...snapshot("dia", id), canPing: true });
  t.mock.timers.tick(3000);
  assert.equal(current(), next);
  assert.equal(next.sent.length, 1);
  assert.equal(ui.busy, false);
});

test("a nova rede substitui uma abertura bloqueada e mantém o voto pendente", (t) => {
  const { first, browser, current, connection, ui } = setup(t);
  first.receive({ ...snapshot("dia"), canPing: true });
  connection.send({ type: "vote", target: "Marta" });
  const { id } = first.sent[0].delivery;
  browser.dispatchEvent(new Event("offline"));
  t.mock.timers.tick(2000);
  const stuck = current();
  stuck.readyState = WebSocket.CONNECTING;
  t.mock.timers.tick(7950);
  browser.dispatchEvent(new Event("online"));
  const next = current();
  assert.notEqual(next, stuck);
  assert.equal(stuck.readyState, WebSocket.CLOSED);
  next.readyState = WebSocket.CONNECTING;
  browser.document.dispatchEvent(new Event("visibilitychange"));
  // The old retry timer must not interrupt the new handshake 50 ms later.
  t.mock.timers.tick(100);
  assert.equal(current(), next);
  assert.equal(next.readyState, WebSocket.CONNECTING);
  assert.equal(ui.busy, true);
  stuck.onopen();
  assert.deepEqual(stuck.sent, []);
  next.readyState = WebSocket.OPEN;
  next.onopen();
  next.receive({ ...snapshot("dia", id), canPing: true });
  assert.deepEqual(next.sent, [{ type: "resume", ...ui.session }]);
  assert.equal(ui.busy, false);
  assert.equal(ui.connected, true);
});

test("o regresso ao Safari sincroniza a mesa sem despertar uma sessão abandonada", (t) => {
  const { first, current, connection, browser, ui } = setup(t);
  first.receive({ ...snapshot("noite"), canPing: true });
  browser.document.hidden = true;
  browser.document.dispatchEvent(new Event("visibilitychange"));
  t.mock.timers.tick(30000);
  assert.equal(first.sent.length, 0);
  browser.document.hidden = false;
  browser.document.dispatchEvent(new Event("visibilitychange"));
  const next = current();
  next.onopen();
  assert.deepEqual(next.sent, [{ type: "resume", ...ui.session }]);
  next.receive({ ...snapshot("dia"), canPing: true });
  browser.dispatchEvent(
    Object.assign(new Event("pageshow"), { persisted: true }),
  );
  const restored = current();
  restored.onopen();
  restored.receive({ ...snapshot("dia"), canPing: true });
  assert.deepEqual(restored.sent, [{ type: "resume", ...ui.session }]);
  connection.pause();
  browser.document.dispatchEvent(new Event("visibilitychange"));
  t.mock.timers.tick(12000);
  assert.equal(current(), restored);
  assert.equal(restored.sent.length, 1);
  connection.close();
  browser.dispatchEvent(new Event("online"));
  assert.equal(current(), restored);
});
