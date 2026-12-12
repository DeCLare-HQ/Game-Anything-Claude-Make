// An original platformer hero, drawn in code from scratch rather than from the stock body: a young wanderer standing
// side-on, facing right, in a green tunic with a long orange scarf. Idle loop: the chest rises and falls, the scarf
// tail drifts and curls, the hair tuft bounces a beat behind, and once a loop the eye blinks.
import { TAU, hex, clamp } from "../../core/index.js";
import { Layer } from "../pickups/_lib.js";

export const meta = {
  name: "Wanderer idle (side view)",
  desc: "An original side-scroller hero standing side-on: green tunic, long orange scarf drifting behind, hair tuft bobbing, breathing and a blink.",
  tags: ["character", "idle", "platformer", "side", "hero", "loop"],
  size: [48, 56],
  origin: [26, 50],
  duration: 2,
  loop: true,
  fps: 12,
  bg: "ground",
  options: {
    outline: "#140e18",
    hair: ["#2a1626", "#4a2a3a", "#6e4252"],
    skin: ["#b8705a", "#e8a582", "#fbd2b0"],
    tunic: ["#1d3a2c", "#2f6a46", "#4a9a5a", "#7cc878"],
    scarf: ["#8a2a1a", "#d2502a", "#f68a3a", "#ffc070"],
    belt: ["#3a2214", "#6a4024", "#e8c060"],
    pants: ["#262434", "#3e3a52", "#5a5674"],
    boots: ["#2a1810", "#5a3420", "#8a5a34"],
    seed: 1,
  },
};

const L = new Layer(48, 56);
const D = meta.duration;

// the parts in standing coordinates, feet at (0, 0), facing right. Each returns a ramp index (0 dark .. top light)
// or -1 when the point is not in it. `up` lifts the upper body for the breath.
function body(x, y, ph, up) {
  const Y = y + up; // upper-body coordinates
  // ---- the scarf: a band round the neck and a tail streaming back and down, rippling
  const neck = Y >= -24 && Y < -21 && x >= -4 && x <= 3.5;
  if (neck) return ["scarf", Y < -23 ? 3 : x > 2 ? 1 : 2];
  for (let k = 0; k < 12; k++) {
    // it hangs down the back under its own weight and swings out at the end
    const u = k / 11, sw = Math.sin(ph * TAU - u * 3.6) * (0.3 + u * 1.1);
    const sx = -4 - u * 5.5 - u * u * 1.5 + sw, sy = -23 + u * 10 + Math.abs(sw) * 0.3;
    const w = 1.5 - u * 0.4;
    if (Math.abs(x - sx) <= w && Math.abs(Y - sy) <= 0.75) return ["scarf", x < sx - w * 0.3 ? 2 : u > 0.75 ? 0 : 1];
  }
  // ---- the head: a round skull, hair at the back and on top, the face to the right with a nose
  const hx = 0.5, hy = -29.5, d = Math.hypot((x - hx) / 5.4, (Y - hy) / 5.2);
  // a tuft of hair sticking up at the crown, bouncing a beat behind the breath
  const tuftLift = Math.round(Math.sin(ph * TAU - 1.2));
  if (x >= -2 && x <= 0 && Y >= -36.5 - tuftLift && Y < -34) return ["hair", 2];
  if (x > 0 && x <= 1 && Y >= -35.5 - tuftLift && Y < -34) return ["hair", 1];
  if (x >= 5.5 && x < 6.6 && Y >= -29 && Y < -27) return ["skin", 1]; // the nose
  if (d <= 1) {
    const face = x > 0.2 && Y > -31.5;
    if (!face) return ["hair", Y < -32 && x < 2 ? 2 : x < -2.5 ? 0 : 1];
    if (x < 1.4 && Y > -29 && Y < -27) return ["skin", 0]; // the ear
    return ["skin", x > 4.5 || Y > -26.5 ? 1 : 2];
  }
  // the fringe sweeping over the brow
  if (Y >= -33 && Y < -31 && x > 2 && x <= 5.2) return ["hair", 1];
  // ---- the near arm hanging in front of the tunic, a sleeve and a fist
  if (x >= -1.6 && x <= 2 && Y >= -21 && Y < -14) return ["tunic", x < -0.8 ? 0 : x > 1.2 ? 1 : 3];
  if (x >= -0.6 && x <= 2.2 && Y >= -14 && Y < -11.5) return ["skin", x > 1.2 ? 1 : 2];
  // ---- the tunic: shoulders to mid-thigh, flaring a little, a belt
  const flare = clamp((Y + 15) / 5) * 1.5;
  if (Y >= -21 && Y < -10 && x >= -4.5 - flare && x <= 3.5 + flare) {
    if (Y >= -16 && Y < -14.5) return ["belt", x >= 1.4 && x < 3 ? 2 : 1];
    if (Y >= -11) return ["tunic", 0];
    return ["tunic", x < -3 ? 3 : x > 2.5 ? 1 : 2];
  }
  // ---- the legs: the far one a step back and darker, the near one in front
  if (y >= -10 && y < -3) {
    if (x >= 0 && x <= 3.2) return ["pants", x > 2.2 ? 1 : 2];
    if (x >= -4 && x < 0) return ["pants", 0];
  }
  // ---- the boots: a cuff, a toe pointing forward
  if (y >= -3 && y < 0) {
    if (x >= -0.5 && x <= 5.5) return ["boots", y < -2 ? 2 : x > 4.5 ? 0 : 1];
    if (x >= -5 && x < -0.5) return ["boots", y < -2 ? 1 : 0];
  }
  return null;
}

export function draw(p, t, o) {
  const R = {};
  for (const k of ["hair", "skin", "tunic", "scarf", "belt", "pants", "boots"]) R[k] = o[k].map(hex);
  const ph = t / D, up = Math.sin(ph * TAU) > 0.2 ? 1 : 0; // the breath: the upper body lifts a pixel
  const blink = ph > 0.78 && ph < 0.83;

  // contact shadow
  for (let x = -7; x <= 7; x++) p.dot(x, 0, hex(o.outline), 0.5 * (1 - (x / 7.5) ** 2));

  L.begin(-24, -48);
  L.fill(-24, -48, 23, -1, (px, py) => {
    const q = body(px, py, ph, py < -10 ? up : 0);
    if (!q) return 0;
    const [k, i] = q;
    return R[k][Math.max(0, Math.min(R[k].length - 1, i))];
  });
  // the eye: a dark pixel with a glint above it, or a closed lid
  const ey = -30 - up;
  if (blink) L.set(3, ey + 1, hex(o.outline)), L.set(4, ey + 1, hex(o.outline));
  else L.set(3, ey, hex(o.outline)), L.set(3, ey + 1, hex(o.outline)), L.set(4, ey, R.skin[2]);
  L.outline(hex(o.outline)).draw(p);
}
