// The stock character standing side-on, as in a side-scrolling platformer, breathing in an idle loop. The stock body is
// a grey mannequin; this effect dresses it (hair, skin, jacket, belt, trousers, boots) by recoloring its pixels by region,
// and the act carries the costume through every pose.
import { TAU, INK, hex, luma } from "../../core/index.js";

export const meta = {
  name: "Stock idle (side view)",
  desc: "The stock character stands side-on facing right, platformer style, breathing: chest rises, shoulders lift, arms sway, a slow nod.",
  tags: ["character", "idle", "platformer", "side", "loop"],
  size: [48, 56],
  origin: [24, 50],
  duration: 2,
  loop: true,
  fps: 12,
  bg: "ground",
  actor: 2,
  options: {
    hair: ["#2a1712", "#5a3220", "#8a5232"],
    skin: ["#a8604a", "#e09a74", "#f6c8a0"],
    jacket: ["#1c2a5a", "#2f4fa0", "#4f7fd8", "#8fb8ff"],
    pants: ["#1e1a28", "#3a3448", "#585068"],
    boots: ["#2a160e", "#5a3018", "#8a5028"],
    belt: ["#3a2412", "#e8c060"],
    seed: 1,
  },
};

// side-on: the chest square to the camera's side (turn 0), arms hanging loose either side of the hips, feet a step apart
const SIDE = { turn: 0, fx: 2, fy: -16, bx: -2, by: -16, ffx: 3, ffy: 0, fbx: -3, fby: 0 };
const IN = { ...SIDE, crouch: 0, fy: -17, by: -17, hy: -0.5 };
const OUT = { ...SIDE, crouch: 1, fx: 3, fy: -15, bx: -1, by: -15, hy: 0.5 };

export const act = {
  onBody: true,
  target: false,
  poses: [[0, SIDE, "in"], [0.5, IN, "in"], [1, SIDE, "in"], [1.5, OUT, "in"], [2, SIDE, "in"]],
};

// which part of the standing 24 x 38 body a pixel belongs to (the mannequin faces right, its near arm on the left)
function part(c, r) {
  if (r <= 1 || (r <= 5 && c <= 10)) return "hair";
  if (r <= 6) return "skin";
  if (r >= 35) return "boots";
  if (c <= 9 && r >= 8 && r <= 24) return r >= 22 ? "skin" : "jacket"; // the near arm: sleeve, then the hand
  if (r === 21 || r === 22) return "belt";
  if (r >= 23) return "pants";
  return "jacket";
}
const ramps = new WeakMap();
const rampOf = (o) => {
  let R = ramps.get(o);
  if (!R) ramps.set(o, (R = Object.fromEntries(["hair", "skin", "jacket", "pants", "boots", "belt"].map((k) => [k, o[k].map(hex)]))));
  return R;
};

export function draw(p, t, o) {
  // the costume, painted over the standing body: each grey keeps its shade, mapped onto the part's own ramp
  const A = o.actor, R = rampOf(o), OUTL = hex("#120c16");
  for (let r = 0; r < A.h; r++)
    for (let c = 0; c < A.w; c++) {
      const px = A.pixels[r * A.w + c];
      if (!px) continue;
      const l = luma(px);
      if (l < 0.1) { p.px(A.x + c, A.y + r, OUTL); continue; }
      const k = part(c, r), ramp = R[k];
      let i = Math.min(ramp.length - 1, Math.floor(((l - 0.15) / 0.8) * ramp.length));
      if (k === "belt") i = c === 13 ? 1 : 0; // a brass buckle
      p.px(A.x + c, A.y + r, ramp[Math.max(0, i)]);
    }
  // the eye
  p.px(A.x + 15, A.y + 3, OUTL);

  // a soft contact shadow that breathes with him
  const w = 7 + 0.5 * Math.sin((t / meta.duration) * TAU);
  for (let x = -Math.ceil(w); x <= Math.ceil(w); x++) p.dot(x, 0, INK, 0.5 * (1 - (x / w) ** 2));
}
