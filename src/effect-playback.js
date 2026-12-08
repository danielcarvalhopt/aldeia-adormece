// A single animation run. Visibility/motion changes finish it; only an explicit
// new mount (e.g. Replay) starts another. Dependencies allow deterministic tests.
export function playEffect({
  draw,
  duration,
  speed = 1,
  motion,
  page,
  requestFrame = requestAnimationFrame,
  cancelFrame = cancelAnimationFrame,
  now = () => performance.now(),
}) {
  let frame = 0;
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    cancelFrame(frame);
    draw(duration);
  };
  const onMotion = () => {
    if (motion.matches) finish();
  };
  const onVisibility = () => {
    if (page.hidden) finish();
  };
  motion.addEventListener("change", onMotion);
  page.addEventListener("visibilitychange", onVisibility);
  if (motion.matches || page.hidden) finish();
  else {
    const start = now();
    const tick = (timestamp) => {
      if (done) return;
      const t = Math.min(
        duration,
        Math.max(0, (timestamp - start) / 1000) * speed,
      );
      draw(t);
      if (t < duration) frame = requestFrame(tick);
      else done = true;
    };
    frame = requestFrame(tick);
  }
  return () => {
    done = true;
    cancelFrame(frame);
    motion.removeEventListener("change", onMotion);
    page.removeEventListener("visibilitychange", onVisibility);
  };
}
