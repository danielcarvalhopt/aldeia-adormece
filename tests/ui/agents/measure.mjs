// Run from the repository root. Emit only anonymous counters and seat numbers.
import fs from "node:fs";
import assert from "node:assert/strict";
const deals = JSON.parse(
  fs.readFileSync(new URL("./deals.json", import.meta.url)),
);
const seat = (p) => Number(p.name.slice(1, 3));
function measure(series, table) {
  const path = "output/" + series + "/25-" + table + "/";
  const rows = (file) =>
    fs
      .readFileSync(path + file + ".jsonl", "utf8")
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line));
  const game = JSON.parse(fs.readFileSync(path + "history.json"));
  const { decisions, players } = game,
    deal = deals[table - 1];
  assert(game.complete && decisions.at(-1).phase === "ended");
  assert.deepEqual(
    players.map((p) => [seat(p), p.role]),
    deal.seats,
  );
  assert.deepEqual(
    decisions
      .find((d) => d.detail === "cupido")
      .targets.map(seat)
      .sort(),
    [...deal.pair].sort(),
  );
  assert(
    !decisions.some((d) =>
      ["host:technicalWin", "badgeVote", "host:openBadgeElection"].includes(
        d.kind,
      ),
    ),
  );
  const ids = new Map(players.map((p) => [p.id, seat(p)]));
  const wolves = new Set(players.filter((p) => p.role === "lobeco").map(seat));
  const seer = seat(players.find((p) => p.role === "vidente"));
  const couple = deal.pair;
  const discussions = rows("debate");
  const assessments = fs.existsSync(path + "bluff.jsonl")
    ? rows("bluff")
    : null;
  let index = 0;
  const results = decisions.filter((d) => d.kind === "voteResult");
  assert.equal(results.length, discussions.length);
  const stats = {
    rounds: decisions.at(-1).round,
    ballots: results.length,
    votes: 0,
    high: 0,
    leaders: 0,
    distinct: 0,
    eliminations: 0,
    wolfOut: 0,
    villageVotes: 0,
    hits: 0,
    packVotes: 0,
    sacrifices: 0,
    runoffs: 0,
    persistent: 0,
    visions: 0,
    found: 0,
    canAct: 0,
    used: 0,
    heal: 0,
    poison: 0,
    poisonWolf: 0,
    shots: 0,
    shotWolf: 0,
    overlap: 0,
    loverVotes: 0,
    loverAttacks: 0,
  };
  if (discussions[0].revised)
    Object.assign(stats, {
      defences: 0,
      changed: 0,
      finalChange: 0,
      trueClaims: 0,
      trueOut: 0,
      falseClaims: 0,
      falseOut: 0,
    });
  if (discussions[0].replies)
    Object.assign(stats, { replies: 0, conflict: 0, reply: 0, record: 0 });
  const known = new Set(),
    ballots = [],
    powers = [];
  for (const d of decisions) {
    const t = d.targets[0] && seat(d.targets[0]);
    if (d.kind === "powerChoice" && t) {
      powers.push([d.round, d.detail, t]);
      if (d.detail === "vidente") {
        stats.visions++;
        if (wolves.has(t)) {
          known.add(t);
          stats.found++;
        }
      }
      if (d.detail === "cura") stats.heal++;
      if (d.detail === "veneno") {
        stats.poison++;
        stats.poisonWolf += Number(wolves.has(t));
        stats.overlap += Number(
          decisions.some(
            (x) =>
              x.kind === "packConfirm" &&
              x.round === d.round &&
              seat(x.targets[0]) === t,
          ),
        );
      }
      if (d.detail === "cacador") {
        stats.shots++;
        stats.shotWolf += Number(wolves.has(t));
      }
    }
    if (
      d.kind === "packConfirm" &&
      couple.includes(seat(d.actor)) &&
      couple.includes(t)
    )
      stats.loverAttacks++;
    if (d.kind !== "voteResult") continue;
    const discussion = discussions[ballots.length];
    const votes = new Map(
      Object.entries(d.data.votes).map(([a, b]) => [ids.get(a), ids.get(b)]),
    );
    const counts = new Map(),
      packOnPack = [];
    for (const [a, b] of votes) {
      assert(a && b && votes.has(b));
      counts.set(b, (counts.get(b) || 0) + 1);
      stats.votes++;
      if (wolves.has(a)) {
        stats.packVotes++;
        if (wolves.has(b)) {
          stats.sacrifices++;
          packOnPack.push([a, b]);
        }
      } else {
        stats.villageVotes++;
        stats.hits += Number(wolves.has(b));
      }
      if (couple.includes(a) && couple.includes(b) && a !== b)
        stats.loverVotes++;
    }
    const tally = [...counts].sort((a, b) => b[1] - a[1]);
    const top = tally[0][1],
      out = top === tally[1]?.[1] ? null : tally[0][0];
    const runoff = d.data.runoff;
    assert.equal(discussion.key, (runoff ? "runoff" : "vote") + d.round);
    const available = runoff
      ? ballots
          .at(-1)
          .tally.filter((x) => x[1] === ballots.at(-1).tally[0][1])
          .map((x) => x[0])
      : [...votes.keys()];
    if (votes.has(seer) && available.some((id) => known.has(id))) {
      stats.canAct++;
      stats.used += Number(known.has(votes.get(seer)));
    }
    stats.high += Number(top >= votes.size * 0.75);
    stats.leaders += top;
    stats.distinct += counts.size;
    stats.runoffs += Number(runoff);
    stats.persistent += Number(runoff && !out);
    if (out) {
      stats.eliminations++;
      stats.wolfOut += Number(wolves.has(out));
    }
    const claims = [];
    if (discussion.revised) {
      stats.defences += discussion.defences.length;
      for (const a of discussion.proposals) {
        stats.changed += Number(
          a.target !== discussion.revised.find((x) => x.by === a.by).target,
        );
        stats.finalChange += Number(a.target !== votes.get(a.by));
        if (!a.claim) continue;
        const real = a.by === seer;
        assert(real ? known.has(a.target) : wolves.has(a.by));
        claims.push([a.by, a.target, real]);
        stats[real ? "trueClaims" : "falseClaims"]++;
        if (a.target === out) stats[real ? "trueOut" : "falseOut"]++;
      }
      for (const r of discussion.replies || []) {
        stats.replies++;
        stats[r.type]++;
      }
    }
    const ballot = { day: d.round, runoff, tally, out, claims, packOnPack };
    if (assessments) {
      const speakers = [];
      for (const proposal of discussion.proposals.filter((p) =>
        wolves.has(p.by),
      )) {
        const a = assessments[index++];
        assert.equal(a.me, proposal.by);
        assert.equal(a.candidate, proposal.target);
        assert.equal(a.claim, Boolean(proposal.claim));
        if (a.reason !== "notSpeaker") speakers.push(a);
      }
      const nightly = Math.min(
        ...decisions
          .filter((x) => x.kind === "packConfirm" && x.round === d.round)
          .map((x) => seat(x.actor)),
      );
      assert(wolves.has(nightly));
      assert.equal(speakers.length, Number(votes.has(nightly)));
      if (!speakers.length) {
        ballot.bluff = { me: nightly, claim: false, reason: "absent" };
        ballots.push(ballot);
        continue;
      }
      const { me, candidate, reason, claim, pressure, self, support, counter } =
        speakers[0];
      assert.equal(me, nightly);
      ballot.bluff = {
        me,
        candidate,
        reason,
        claim,
        pressure,
        self,
        support,
        counter,
      };
    }
    ballots.push(ballot);
  }
  if (assessments) assert.equal(index, assessments.length);
  const bySeat = new Map(players.map((p) => [seat(p), p]));
  const survived = (n, r) =>
    !bySeat.get(n).death || bySeat.get(n).death.round > r;
  stats.speakerAlive = Number(survived(Math.min(...wolves), 2));
  stats.wolvesAlive = [...wolves].filter((n) => survived(n, 2)).length;
  stats.wolvesEnd = [...wolves].filter((n) => bySeat.get(n).alive).length;
  stats.villages = Number(game.winner.team === "aldeia");
  if ("falseClaims" in stats) {
    stats.claimedDay1 = 0;
    stats.speakerLost = 0;
    for (const ballot of ballots)
      for (const [n, , real] of ballot.claims) {
        if (real) continue;
        stats.claimedDay1 += Number(ballot.day === 1);
        stats.speakerLost += Number(!survived(n, ballot.day + 1));
      }
  }
  assert(Object.values(stats).every(Number.isFinite));
  return { table, winner: game.winner.team, stats, ballots, powers };
}
const series = process.argv.slice(2);
assert(series.length && series.every((s) => /^[\w-]+$/.test(s)));
const report = {};
for (const name of series) {
  const games = deals.map((_, i) => measure(name, i + 1)),
    total = {};
  for (const game of games)
    for (const [k, v] of Object.entries(game.stats))
      total[k] = (total[k] || 0) + v;
  report[name] = { games, total };
}
console.log(JSON.stringify(report, null, 2));
