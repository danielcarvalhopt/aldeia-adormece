import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, readFile, writeFile, mkdir } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { openStore } from "../server/storage.js";
import { createGame } from "../server/game.js";

test("persistent state survives reopening; corruption never becomes an empty game", async (t) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "aldeia-storage-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const store = await openStore(dir);
  assert.equal(store.rooms.size, 0);
  const game = createGame("123456", "Mesa");
  await store.save(new Map([[game.code, game]]));
  assert.deepEqual((await openStore(dir)).rooms.get(game.code), game);
  for (const bad of ["{", "null", "[]", '{"123456":{}}']) {
    await writeFile(path.join(dir, "rooms.json"), bad);
    await assert.rejects(openStore(dir));
    assert.equal(await readFile(path.join(dir, "rooms.json"), "utf8"), bad);
  }
});

test("failed write preserves the last snapshot and a later save recovers", async (t) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "aldeia-storage-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const store = await openStore(dir);
  const game = createGame("123456", "Mesa");
  const snapshot = new Map([[game.code, game]]);
  await store.save(snapshot);
  const original = await readFile(path.join(dir, "rooms.json"), "utf8");
  await mkdir(path.join(dir, "rooms.tmp"));
  await assert.rejects(store.save(new Map()));
  assert.equal(await readFile(path.join(dir, "rooms.json"), "utf8"), original);
  await rm(path.join(dir, "rooms.tmp"), { recursive: true });
  await store.save(new Map());
  assert.equal((await openStore(dir)).rooms.size, 0);
});
