import { test } from "node:test";
import assert from "node:assert/strict";
import { newCreationKey, openRoomConnection } from "../src/room-connection.js";

function setup(t) {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const session = { code: "111111", token: "old" };
  const ui = { session, busy: false, state: null };
  let active;
  const connection = openRoomConnection({
    initialSession: session,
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
  return { connection, create, ui, first, reconnect, current: () => active };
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
