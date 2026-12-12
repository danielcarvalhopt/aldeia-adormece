import { createHash } from "node:crypto";

// Keep a public allegation attached to the person actually investigated.
// When the target stayed the same, count the statement only once.
export function publicMemory(proposals, revised) {
  const positions = new Map(revised.map((a) => [a.by, a]));
  if (
    positions.size !== proposals.length ||
    revised.length !== proposals.length
  )
    throw Error("Incomplete revisions");
  return proposals.flatMap((first) => {
    const last = positions.get(first.by);
    if (!last || !positions.delete(first.by))
      throw Error("Unknown or repeated speaker");
    const position = { by: first.by, target: last.target, reason: last.reason };
    if (!first.claim) return [position];
    const allegation = {
      by: first.by,
      target: first.target,
      reason: first.reason,
      claim: true,
    };
    return first.target === last.target ? [allegation] : [position, allegation];
  });
}

// Key each synchronous decision independently of browser scheduling and of
// the number of draws made in earlier turns. Never seed the server or browser.
export function decisionSeed(table, round, stage, player, kind) {
  return createHash("sha256")
    .update(
      JSON.stringify(["aldeia-20261212", table, round, stage, player, kind]),
    )
    .digest()
    .readUInt32LE();
}
export function seededDecision(seed, decide) {
  const previous = Math.random;
  try {
    Math.random = () => {
      seed = (seed + 0x6d2b79f5) >>> 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    return decide();
  } finally {
    Math.random = previous;
  }
}
