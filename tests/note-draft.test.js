import { test } from "node:test";
import assert from "node:assert/strict";
import { readNoteDraft, writeNoteDraft } from "../src/note-draft.js";

test("private note draft survives leaving the screen, is isolated by room, and clears after save", () => {
  const entries = new Map();
  const storage = {
    getItem: (key) => entries.get(key),
    setItem: (key, value) => entries.set(key, value),
    removeItem: (key) => entries.delete(key),
  };
  writeNoteDraft(storage, "room-a", "Suspeita nova", "Nota guardada");
  assert.equal(
    readNoteDraft(storage, "room-a", "Nota guardada"),
    "Suspeita nova",
  );
  assert.equal(readNoteDraft(storage, "room-b", ""), "");
  assert.equal(
    readNoteDraft(storage, "room-a", "Nova partida"),
    "Nova partida",
  );
  writeNoteDraft(storage, "room-a", "Suspeita nova", "Suspeita nova");
  assert.equal(entries.has("room-a"), false);
});
