// Replay the public debate from each recorded private input. Read-only and offline.
import fs from "node:fs";
import assert from "node:assert/strict";
import { choose, defend, rebut } from "./strategy.mjs";
import { decisionSeed, seededDecision } from "./memory.mjs";
const profiles = await Promise.all(
  Array.from(
    { length: 25 },
    async (_, i) => (await import("./profiles/p" + (i + 1) + ".mjs")).default,
  ),
);
for (const s of ["fifth", "fifthControl"])
  for (let i = 1; i <= 5; i++) {
    const base = "output/" + s + "/25-" + i + "/";

    const lines = (f) =>
      fs
        .readFileSync(base + f, "utf8")
        .trim()
        .split("\n")
        .filter((l) => l.startsWith("{"))
        .map((l) => JSON.parse(l));
    const all = lines("debate.jsonl"),
      live = new Map();
    for (let n = 1; n <= 25; n++) {
      if (!fs.existsSync(base + "live" + n + ".txt")) continue;
      for (const row of lines("live" + n + ".txt"))
        if (["runoff", "vote"].includes(row.kind))
          live.set(row.kind + row.round + "-" + n, row);
    }
    const h = JSON.parse(fs.readFileSync(base + "history.json"));
    const ids = new Map(
      h.players.map((p) => [p.id, Number(p.name.slice(1, 3))]),
    );
    const decisions = h.decisions.filter((a) => a.kind === "voteResult");
    for (const [k, d] of all.entries()) {
      const m = new Map(),
        seq = d.proposals.map((p) => p.by);
      for (const n of seq) {
        const x = live.get(d.key + "-" + n);
        m.set(n, {
          ...x,
          history: x.history.slice(0, -2),
          replies: all[k - 1]?.replies ?? [],
          pack: [],
          options: x.options.length ? x.options : [n],
        });
      }
      const decide = (me, kind, debate, defences = []) => {
        const x = m.get(me),
          round = x.round;
        const seed = decisionSeed(
          i,
          round,
          ["propose", "reconsider"].includes(kind) ? d.key : kind,
          me,
          kind,
        );
        const a = seededDecision(seed, () =>
          choose({ ...x, kind, debate, defences }, profiles[x.profile - 1]),
        );
        x.history.push({ kind, target: a.target, reason: a.reason, round });
        return { by: me, ...a };
      };
      const proposals = [];
      for (const n of seq) proposals.push(decide(n, "propose", proposals));
      assert.deepEqual(proposals, d.proposals);
      const defs = seq
        .filter((n) => proposals.some((p) => p.target === n))
        .map((n) => defend(m.get(n), proposals));
      assert.deepEqual(defs, d.defences);
      const replies = seq
        .map((n) => rebut(m.get(n), proposals, defs))
        .filter(Boolean);
      assert.deepEqual(replies, d.replies);
      for (const x of m.values()) x.replies = replies;
      const revised = seq.map((n, j) => {
        const a = decide(n, "reconsider", proposals, defs);
        return {
          ...a,
          reason:
            a.target === proposals[j].target
              ? "Mantenho a suspeita."
              : "Mudei de opinião depois da defesa.",
        };
      });
      assert.deepEqual(revised, d.revised);
      const debate = revised.map((a, j) =>
        proposals[j].claim && proposals[j].target === a.target
          ? proposals[j]
          : a,
      );
      for (const [a, t] of Object.entries(decisions[k].data.votes)) {
        const n = ids.get(a);
        assert.equal(decide(n, m.get(n).kind, debate, defs).target, ids.get(t));
      }
    }
    console.log(s, i, all.length, live.size);
  }
