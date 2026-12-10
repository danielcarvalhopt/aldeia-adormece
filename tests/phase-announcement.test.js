import { test } from "node:test";
import assert from "node:assert/strict";
import { dayAnnouncement } from "../src/phase-announcement.js";

test("o regresso ao dia depois de votar não anuncia um novo amanhecer", () => {
  assert.equal(
    dayAnnouncement({ round: 4, voted: true }).title,
    "A votação terminou.",
  );
  assert.match(
    dayAnnouncement({ round: 4, voted: true }).detail,
    /resultado do narrador/,
  );
  assert.equal(
    dayAnnouncement({ round: 5, voted: false }).title,
    "A aldeia acorda.",
  );
  assert.match(dayAnnouncement({ round: 5, voted: false }).detail, /Dia 5/);
});
