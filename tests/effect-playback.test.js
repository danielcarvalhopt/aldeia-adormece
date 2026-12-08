import test from "node:test";
import assert from "node:assert/strict";
import { playEffect } from "../src/effect-playback.js";
function setup({ reduced = false, hidden = false, speed = 1 } = {}) {
  const motion = Object.assign(new EventTarget(), { matches: reduced });
  const page = Object.assign(new EventTarget(), { hidden });
  const frames = new Map(),
    draws = [];
  let id = 0;
  const stop = playEffect({
    draw: (t) => draws.push(t),
    duration: 2.5,
    speed,
    motion,
    page,
    now: () => 0,
    requestFrame: (fn) => {
      frames.set(++id, fn);
      return id;
    },
    cancelFrame: (id) => frames.delete(id),
  });
  const tick = (t) => {
    const queued = [...frames.values()];
    frames.clear();
    queued.forEach((fn) => fn(t));
  };
  return { motion, page, frames, draws, stop, tick };
}
test("motion reduction renders final marks without scheduling animation", () => {
  const s = setup({ reduced: true });
  assert.deepEqual(s.draws, [2.5]);
  assert.equal(s.frames.size, 0);
  s.stop();
});
test("hidden at mount renders final marks", () => {
  const s = setup({ hidden: true });
  assert.deepEqual(s.draws, [2.5]);
  assert.equal(s.frames.size, 0);
  s.stop();
});
test("hiding completes once and returning does not restart", () => {
  const s = setup();
  s.tick(80);
  s.page.hidden = true;
  s.page.dispatchEvent(new Event("visibilitychange"));
  s.page.hidden = false;
  s.page.dispatchEvent(new Event("visibilitychange"));
  s.tick(1000);
  assert.deepEqual(s.draws, [0.08, 2.5]);
  assert.equal(s.frames.size, 0);
  s.stop();
});
test("enabling reduced motion finishes immediately and stays stopped", () => {
  const s = setup();
  s.motion.matches = true;
  s.motion.dispatchEvent(new Event("change"));
  s.motion.matches = false;
  s.motion.dispatchEvent(new Event("change"));
  s.tick(100);
  assert.deepEqual(s.draws, [2.5]);
  s.stop();
});
test("unmount cancels frames and removes event listeners", () => {
  const s = setup();
  s.stop();
  s.tick(100);
  s.page.hidden = true;
  s.page.dispatchEvent(new Event("visibilitychange"));
  assert.deepEqual(s.draws, []);
  assert.equal(s.frames.size, 0);
});
test("slow replay has independent timing and finite completion", () => {
  const s = setup({ speed: 0.25 });
  s.tick(1000);
  assert.deepEqual(s.draws, [0.25]);
  s.tick(10000);
  assert.equal(s.draws.at(-1), 2.5);
  assert.equal(s.frames.size, 0);
  s.stop();
  const replay = setup();
  replay.tick(100);
  assert.deepEqual(replay.draws, [0.1]);
  replay.stop();
});
