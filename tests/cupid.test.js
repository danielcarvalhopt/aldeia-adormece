import { test } from "node:test";
import assert from "node:assert/strict";
import {
  action,
  addPlayer,
  configure,
  createGame,
  start,
  submitPower,
  view,
} from "../server/game.js";

function room() {
  const g = createGame("342715", "O par secreto");
  for (let i = 1; i <= 8; i++) addPlayer(g, "Pessoa " + i);
  configure(g, "normal", ["cupido"]);
  start(g);
  const cupid = g.players.find((p) => p.role === "cupido");
  const [a, b, other] = g.players.filter((p) => p !== cupid);
  const key = view(g, cupid.token).myAction.key;
  return { g, cupid, a, b, other, key };
}

const restore = (g) => JSON.parse(JSON.stringify(g));
const mine = (g, player) => view(g, player.token).myAction;

test("Cupido rejeita alvos inválidos sem registar uma escolha parcial", () => {
  const { g, cupid, a, b, other, key } = room();
  const before = structuredClone(g);
  for (const targets of [
    [],
    [a.id],
    [a.id, a.id],
    [a.id, "inexistente"],
    [a.id, b.id, a.id],
    [a.id, b.id, other.id],
  ]) {
    assert.throws(() => submitPower(g, cupid.id, { key, targets }));
    assert.deepEqual(g, before);
  }
});

test("só o Cupido e o narrador recebem o par antes de concluir o chamamento", () => {
  const { g, cupid, a, b, key } = room();
  const targets = [b.id, a.id];
  submitPower(g, cupid.id, { key, targets });
  const resumed = restore(g);
  const host = view(resumed, resumed.host);
  assert.equal(host.step.canAdvance, true);
  assert.deepEqual(host.powerTurn.actors[0].choice.targets, targets);
  assert.deepEqual(mine(resumed, cupid).choice.targets, targets);
  assert.equal(mine(resumed, cupid).submitted, true);
  for (const p of resumed.players) {
    const state = view(resumed, p.token);
    if (p.id !== cupid.id) assert.equal(state.myAction, null);
    assert.equal(state.me.lover, null);
    assert.equal(state.powerTurn, undefined);
    assert.equal(state.decisionHistory, undefined);
    assert.ok(state.players.every((q) => !("lover" in q)));
  }
});

test("a primeira confirmação é privada e sobrevive à reconexão sem confirmar pelo par", () => {
  const { g, cupid, a, b, other, key } = room();
  submitPower(g, cupid.id, { key, targets: [a.id, b.id] });
  action(g, "advance");
  const ack = mine(g, a).key;
  assert.equal(mine(g, a).partner, b.name);
  assert.equal(mine(g, b).partner, a.name);
  assert.equal(mine(g, cupid), null);
  assert.throws(
    () => submitPower(g, other.id, { key: ack }),
    /outra personagem/,
  );
  const pending = mine(g, b);
  submitPower(g, a.id, { key: ack });
  const resumed = restore(g);
  const host = view(resumed, resumed.host);
  assert.equal(host.step.canAdvance, false);
  assert.deepEqual(
    host.powerTurn.actors.filter((p) => p.submitted).map((p) => p.id),
    [a.id],
  );
  assert.equal(mine(resumed, a).submitted, true);
  assert.deepEqual(mine(resumed, b), pending);
  assert.throws(() => submitPower(resumed, a.id, { key: ack }), /confirmada/);
  assert.throws(() => action(resumed, "advance"), /Aguarda/);
  submitPower(resumed, b.id, { key: ack });
  assert.equal(view(resumed, resumed.host).step.canAdvance, true);
  for (const p of resumed.players) {
    const state = view(resumed, p.token);
    assert.equal(state.powerTurn, undefined);
    assert.ok(state.players.every((q) => !("lover" in q)));
    if (![a.id, b.id].includes(p.id)) {
      assert.equal(state.me.lover, null);
      assert.equal(state.myAction, null);
    }
  }
  action(resumed, "advance");
  assert.equal(view(resumed, resumed.host).step.id, "alcateia");
  assert.throws(() => submitPower(resumed, a.id, { key: ack }), /etapa atual/);
});

test("o Cupido pode escolher-se e confirmar com um par sem telemóvel", () => {
  const { g, cupid, a, key } = room();
  a.offline = true;
  submitPower(g, cupid.id, { key, targets: [cupid.id, a.id] });
  action(g, "advance");
  const turn = view(g, g.host).powerTurn;
  const self = mine(g, cupid);
  assert.equal(self.id, "apaixonados");
  assert.notEqual(self.key, key);
  assert.equal(self.submitted, false);
  assert.equal(self.partner, a.name);
  assert.equal(
    turn.actors.find((p) => p.id === a.id).action.partner,
    cupid.name,
  );
  assert.throws(
    () => action(g, "manualPower", { key: turn.key, id: cupid.id }),
    /próprio dispositivo/,
  );
  action(g, "manualPower", { key: turn.key, id: a.id });
  assert.equal(view(g, g.host).powerTurn.ready, false);
  submitPower(g, cupid.id, { key: self.key });
  assert.equal(view(g, g.host).powerTurn.ready, true);
  action(g, "advance");
  assert.equal(view(g, cupid.token).me.lover, a.name);
});
