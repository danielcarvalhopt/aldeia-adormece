// Public elimination effect: adapted from the approved crossed-attack preview.
// Logical card bounds are (174, 87, 432, 640) within a 780 x 850 canvas.
export const EFFECT_DURATION = 2.5;
const STROKE_DURATION = 0.16;
const clamp = (x) => Math.min(1, Math.max(0, x));
// Preserve the approved four scratch paths for each crossed stroke.
const TIPS = [
  [0.36, 0.06],
  [0.497, 0.013],
  [0.648, 0.025],
  [0.778, 0.11],
];
const SPRITE_SIZE = 440;
const SPRITE_ORIGIN = { x: 0.5, y: 0.06 };

export function clawPose(group, progress) {
  const p = clamp(progress);
  return {
    x: group ? 480 - p * 185 : 300 + p * 185,
    y: 235 + p * 325,
    angle: group ? 0.22 : -0.22,
  };
}
export function clawTip(group, finger, progress) {
  const pose = clawPose(group, progress);
  const x = (TIPS[finger][0] - SPRITE_ORIGIN.x) * SPRITE_SIZE;
  const y = (TIPS[finger][1] - SPRITE_ORIGIN.y) * SPRITE_SIZE;
  return {
    x: pose.x + x * Math.cos(pose.angle) - y * Math.sin(pose.angle),
    y: pose.y + x * Math.sin(pose.angle) + y * Math.cos(pose.angle),
  };
}
export function createClawRenderer(canvas) {
  const c = canvas.getContext("2d");
  if (!c) return () => {};
  const clamp = (x) => Math.min(1, Math.max(0, x));
  const ease = (x) => 1 - (1 - clamp(x)) ** 3;
  let seed = 81473;
  function rand() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const settings = { blood: 1.35 };
  const cuts = [];
  for (let group = 0; group < 2; group++)
    for (let finger = 0; finger < 4; finger++) {
      const a = clawTip(group, finger, 0);
      const b = clawTip(group, finger, 1);
      const dx = b.x - a.x,
        dy = b.y - a.y,
        len = Math.hypot(dx, dy),
        normal = { x: -dy / len, y: dx / len };
      const rough = Array.from({ length: 45 }, () => 0.55 + rand() * 0.75);
      cuts.push({
        group,
        finger,
        a,
        b,
        dx,
        dy,
        len,
        normal,
        rough,
        begin: group ? 0.26 : 0.07,
        width: 15 + rand() * 8,
      });
    }
  const splashes = Array.from({ length: 185 }, () => {
    const cut = cuts[Math.floor(rand() * cuts.length)],
      along = 0.12 + rand() * 0.8,
      angle = rand() * Math.PI * 2,
      speed = 30 + rand() * 230;
    return {
      cut,
      along,
      x: cut.a.x + cut.dx * along,
      y: cut.a.y + cut.dy * along,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 35,
      r: rand() < 0.15 ? 5 + rand() * 12 : 1.1 + rand() * 4.4,
      lag: rand() * 0.1,
      shape: Array.from({ length: 12 }, () => 0.45 + rand() * 0.7),
      shade: Math.floor(rand() * 4),
    };
  });
  const drips = Array.from({ length: 26 }, (_, i) => {
    const cut = cuts[i % cuts.length],
      along = 0.15 + rand() * 0.76;
    return {
      x: cut.a.x + cut.dx * along,
      y: cut.a.y + cut.dy * along,
      length: 65 + rand() * 225,
      width: 2 + rand() * 5,
      delay: cut.begin + along * STROKE_DURATION + 0.2 + rand() * 0.7,
      bend: (rand() - 0.5) * 17,
    };
  });
  function streak(cut, p, color, mult = 1) {
    if (p <= 0) return;
    const steps = 44;
    const end = Math.min(steps, Math.max(1, Math.ceil(p * steps)));
    c.beginPath();
    for (let side = 0; side < 2; side++)
      for (let j = 0; j <= end; j++) {
        const i = side ? end - j : j,
          u = Math.min(p, i / steps),
          taper = Math.pow(Math.sin(Math.PI * u), 0.7);
        const width = cut.width * mult * taper * cut.rough[i] * (side ? -1 : 1);
        const warp = 0;
        const x = cut.a.x + cut.dx * u + cut.normal.x * (width + warp),
          y = cut.a.y + cut.dy * u + cut.normal.y * (width + warp);
        if (side === 0 && j === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }
  function splat(p, t) {
    const dt = t - p.cut.begin - p.along * STROKE_DURATION - p.lag;
    if (dt < 0) return;
    const travel = ease(dt / 0.24),
      x = p.x + p.vx * travel,
      y = p.y + p.vy * travel + Math.max(0, dt - 0.22) * 6;
    const r = p.r * settings.blood * Math.min(1, dt * 30);
    const shades = ["#860421", "#a80a2c", "#67091e", "#bd1236"];
    c.save();
    c.translate(x, y);
    c.rotate(Math.atan2(p.vy, p.vx));
    c.scale(1 + Math.max(0, 1 - dt / 0.35) * 1.8, 1);
    c.fillStyle = shades[p.shade];
    c.beginPath();
    p.shape.forEach((v, i) => {
      const a = (i / 12) * Math.PI * 2,
        px = Math.cos(a) * r * v,
        py = Math.sin(a) * r * v;
      i ? c.lineTo(px, py) : c.moveTo(px, py);
    });
    c.closePath();
    c.fill();
    if (r > 4) {
      c.fillStyle = "#ed536440";
      c.beginPath();
      c.ellipse(-r * 0.15, -r * 0.26, r * 0.28, r * 0.12, -0.6, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }
  function draw(t) {
    c.clearRect(0, 0, 780, 850);
    c.save();
    c.beginPath();
    c.roundRect(174, 87, 432, 640, 17);
    c.clip();
    cuts.forEach((cut) => {
      const p = clamp((t - cut.begin) / STROKE_DURATION);
      streak(cut, p, "#520519", 1.8);
      streak(cut, p, "#c0183d", 1.13);
      streak(cut, p, "#030309", 0.72);
    });
    c.restore();
    splashes.forEach((p) => splat(p, t));
    drips.forEach((p) => {
      const d = clamp((t - p.delay) / 1.1);
      if (!d) return;
      const length = p.length * ease(d),
        y = Math.min(785, p.y + length);
      const g = c.createLinearGradient(p.x, p.y, p.x, y);
      g.addColorStop(0, "#5c081c");
      g.addColorStop(0.5, "#a80b2c");
      g.addColorStop(1, "#d42343");
      c.strokeStyle = g;
      c.lineWidth = p.width * settings.blood;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(p.x, p.y);
      c.bezierCurveTo(
        p.x + p.bend,
        p.y + length * 0.3,
        p.x - p.bend,
        p.y + length * 0.7,
        p.x + p.bend * 0.2,
        y,
      );
      c.stroke();
      c.fillStyle = "#980a2a";
      c.beginPath();
      c.ellipse(
        p.x + p.bend * 0.2,
        y,
        p.width * 0.7 * settings.blood,
        p.width * 1.3,
        0,
        0,
        Math.PI * 2,
      );
      c.fill();
      c.strokeStyle = "#f4727928";
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(p.x - 1, p.y + 8);
      c.lineTo(p.x - 1, y - 8);
      c.stroke();
    });
  }
  return draw;
}
