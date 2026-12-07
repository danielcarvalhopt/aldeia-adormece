import { test } from "node:test";
import assert from "node:assert/strict";
import { readSession, saveSession } from "../src/session.js";
const storage = () => {
  const data = new Map();
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, v),
    removeItem: (k) => data.delete(k),
  };
};
test("narrador e jogador mantêm identidades separadas após recarregar e sair", () => {
  const device = storage(),
    narrator = storage(),
    player = storage();
  const host = { code: "123456", token: "host" },
    person = { code: "123456", token: "player" };
  saveSession(narrator, device, host);
  saveSession(player, device, person);
  assert.deepEqual(readSession(narrator, device), host);
  assert.deepEqual(readSession(player, device), person);
  saveSession(narrator, device, null);
  assert.equal(readSession(narrator, device), null);
  assert.deepEqual(readSession(player, device), person);
  assert.deepEqual(readSession(storage(), device), person);
});
test("convite de outra aldeia não recupera uma sessão da sala anterior", () => {
  const device = storage(),
    tab = storage();
  saveSession(tab, device, { code: "123456", token: "host" });
  assert.equal(readSession(storage(), device, "654321"), null);
  assert.equal(readSession(storage(), device, "123456").code, "123456");
});
