// Verify the seeded pairs and emit aggregate data only. Run after both arms.
import assert from "node:assert/strict";
import fs from "node:fs";
import { decisionSeed, publicMemory } from "./memory.mjs";
const read = (path) => fs.readFileSync(path, "utf8");
const jsonLines = (path) =>
  read(path)
    .split("\n")
    .filter((l) => l.startsWith("{"))
    .map((l) => JSON.parse(l));
const seat = (p) => Number(p.name.slice(1, 3));
const order = JSON.parse(read(new URL("./order.json", import.meta.url)));
const clean = ({ time, ...fields }) => fields;
function check(series, table) {
  const base = "output/" + series + "/25-" + table + "/";
  const rows = (name) => jsonLines(base + name + ".jsonl");
  const h = JSON.parse(read(base + "history.json"));
  assert(h.complete);
  const first = series === "fifthControl";
  const w = new Set(h.players.filter((p) => p.role === "lobeco").map(seat));
  const id = new Map(h.players.map((p) => [p.id, seat(p)]));
  const votes = h.decisions.filter((a) => a.kind === "voteResult");
  const memory = rows("memory"),
    debate = rows("debate").map(clean);
  assert.equal(memory.length, debate.length);
  assert.equal(memory.length, votes.length);
  const personal = new Map();
  for (let n = 1; n <= 25; n++) {
    const file = base + "live" + n + ".txt";
    if (!fs.existsSync(file)) continue;
    for (const entry of jsonLines(file))
      if (["vote", "runoff"].includes(entry.kind))
        personal.set(entry.kind + entry.round + "-" + n, entry);
  }
  const past = [];
  const stats = {
    voters: 0,
    claims: 0,
    movedClaims: 0,
    revisions: 0,
    packRevisions: 0,
    packAlibi: 0,
    pack: 0,
    townAlibi: 0,
    town: 0,
    late: 0,
    lateW: 0,
    after: 0,
    afterW: 0,
  };
  for (const [j, d] of debate.entries()) {
    const v = votes[j],
      living = Object.keys(v.data.votes).map((key) => id.get(key));
    const previous = order[table - 1][d.key] || [],
      speakers = d.proposals.map((a) => a.by);
    assert.deepEqual(
      speakers.filter((x) => previous.includes(x)),
      previous.filter((x) => living.includes(x)),
    );
    assert.deepEqual(new Set(speakers), new Set(living));
    assert.deepEqual(
      new Set(
        Object.keys(d.revealed)
          .filter((n) => d.revealed[n] === "Lobeco")
          .map(Number),
      ),
      new Set([...w].filter((n) => !living.includes(n))),
    );
    const remembered = first
      ? d.proposals
      : publicMemory(d.proposals, d.revised);
    assert.equal(memory[j].series, series);
    assert.equal(memory[j].key, d.key);
    assert.deepEqual(memory[j].remembered, remembered);
    const target = v.targets.length === 1 ? seat(v.targets[0]) : null;
    if (v.round >= 3 && target) {
      stats.late++;
      stats.lateW += Number(w.has(target));
    }
    if (Object.values(d.revealed).includes("Lobeco") && target) {
      stats.after++;
      stats.afterW += Number(w.has(target));
    }
    for (const a of d.proposals) {
      const m = personal.get(d.key + "-" + a.by);
      assert.deepEqual(m.past, past);
      assert.deepEqual(m.revealed, d.revealed);
      assert.deepEqual(
        new Set(Object.keys(m.revealed).map(Number)),
        new Set([...id.values()].filter((n) => !living.includes(n))),
      );
      const revised = d.revised.find((b) => b.by === a.by);
      if (a.claim) {
        stats.claims++;
        stats.movedClaims += Number(revised.target !== a.target);
      }
      if (a.target !== revised.target) {
        stats.revisions++;
        if (w.has(a.by) && w.has(revised.target)) stats.packRevisions++;
      }
      stats.voters++;
      if (v.round >= 3 && !v.data.runoff) {
        const team = w.has(a.by) ? "pack" : "town";
        stats[team]++;
        if (
          past.some((day) =>
            day.some((p) => p.by === a.by && d.revealed[p.target] === "Lobeco"),
          )
        )
          stats[team + "Alibi"]++;
      }
    }
    past.push(remembered);
  }
  assert.equal(stats.voters, personal.size);
  const choices = rows("choices").map(clean);
  let current = -1,
    remaining = 0;
  const seeds = [];
  for (const a of choices) {
    if (a.kind === "compromise") continue;
    if (a.kind === "propose") {
      if (!remaining) remaining = debate[++current].proposals.length;
      const speakers = debate[current].proposals;
      assert.equal(a.me, speakers[speakers.length - remaining].by);
      remaining--;
    }
    const stage = ["propose", "reconsider"].includes(a.kind)
      ? debate[current].key
      : a.kind;
    assert.equal(a.seed, decisionSeed(table, a.round, stage, a.me, a.kind));
    seeds.push(a.seed);
  }
  assert.equal(remaining, 0);
  assert.equal(current + 1, debate.length);
  assert.equal(seeds.length, new Set(seeds).size);
  const deaths = h.players
    .filter((p) => w.has(seat(p)) && p.death)
    .map((p) => p.death.round);
  const firstDeath = deaths.length ? Math.min(...deaths) : null;
  const survivors = (round) => 5 - deaths.filter((r) => r <= round).length;
  return {
    stats,
    firstDeath,
    following:
      firstDeath && firstDeath < h.decisions.at(-1).round
        ? survivors(firstDeath + 1)
        : null,
    end: 5 - deaths.length,
    seeds: seeds.length,
    choices,
    debate,
    firstVotes: Object.fromEntries(
      Object.entries(votes[0].data.votes).map(([a, b]) => [
        id.get(a),
        id.get(b),
      ]),
    ),
    potions: rows("potions").map(clean),
  };
}
const result = [];
for (const table of process.argv.length > 2
  ? process.argv.slice(2).map(Number)
  : [1, 2, 3, 4, 5]) {
  const a = check("fifthControl", table),
    b = check("fifth", table);
  assert.deepEqual(a.debate[0], b.debate[0]);
  assert.deepEqual(a.firstVotes, b.firstVotes);
  assert.deepEqual(
    a.potions.filter((x) => x.round === 1),
    b.potions.filter((x) => x.round === 1),
  );
  const prefix = (arm) =>
    arm.choices.slice(
      0,
      arm.choices.findIndex((c) => c.kind === "vote") +
        arm.debate[0].proposals.length,
    );
  assert.deepEqual(prefix(a), prefix(b));
  const summary = ({ stats, firstDeath, following, end, seeds }) => ({
    stats,
    firstDeath,
    following,
    end,
    seeds,
  });
  const divergence = b.choices.find(
    (c, j) =>
      a.choices[j]?.target !== c.target || a.choices[j]?.seed !== c.seed,
  );
  result.push({
    table,
    control: summary(a),
    revised: summary(b),
    firstDifferentTarget: divergence
      ? { round: divergence.round, kind: divergence.kind }
      : null,
  });
}
console.log(JSON.stringify(result, null, 2));
