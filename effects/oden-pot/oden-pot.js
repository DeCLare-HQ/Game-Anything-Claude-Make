// A Japanese oden hot pot simmering on a portable gas stove. The steam puffs reuse the soft-disc recipe of the
// fire effects and the bubble pops follow the potion's; the pot, broth and ingredients are drawn here.
import { fit, hex, mix, clamp, rand, TAU, WHITE } from "../../core/index.js";
import { noiseFor, looped, soft, floorLight } from "./_lib.js";
import { Layer } from "../pickups/_lib.js";

export const meta = {
  name: "Oden pot",
  desc: "A clay pot of oden simmers on a gas stove: daikon, eggs, chikuwa, konnyaku, tofu and kombu bob in amber dashi, bubbles pop, blue flames lick the pot, steam curls up.",
  tags: ["fire", "food", "oden", "pot", "hotpot", "steam", "boil", "prop", "ambient", "loop"],
  size: [136, 136],
  origin: [68, 126],
  duration: 3,
  loop: true,
  fps: 30,
  bg: "ground",
  options: {
    // the broth, dark to bright
    palette: ["#2a1004", "#4e2208", "#7a3c10", "#a65e1a", "#c9842e", "#e2ab52", "#f4d28a", "#fff0c8"],
    flame: ["#0c1450", "#1d3cc8", "#3f7cff", "#8fc8ff", "#e6f6ff"],
    pot: ["#100809", "#1e110e", "#331d15", "#4c2c1d", "#6a4029", "#8e5a37", "#b88250"],
    seed: 2,
  },
};

const D = meta.duration;
const NL = noiseFor(D);

// the pot: a rim ellipse, an inner lip, the broth inside, and a foot below
const RIM = { y: -40, rx: 38, ry: 13 }, LIP = { rx: 35, ry: 11.2 }, BROTH = { y: -38.5, rx: 34, ry: 10.6 };
const FOOT = { y: -22, rx: 29, ry: 7.5 };
const GLAZE = ["#4a3c30", "#7a6852", "#a8977a", "#d4c6a6", "#f0e8d2"].map(hex);
const CLAY = ["#5a3e2a", "#7e5a3c", "#a07a52"].map(hex);
const METAL = ["#121218", "#24262e", "#3c3f4a", "#5a5e6a", "#828896", "#b4bac6"].map(hex);
const INKB = hex("#170a06"), STEAM = hex("#f2eee8"), RED = hex("#b8322a"), REDL = hex("#e05a40");

// ingredients
const DAIKON = ["#8a5a22", "#b88440", "#d8b06a", "#f0dca4", "#fff6da"].map(hex);
const EGG = ["#4a2408", "#7e4416", "#a86426", "#cc8c44", "#f0c888"].map(hex);
const CHIKU = ["#3e1a06", "#7a3a10", "#a85a22", "#f0e0bc", "#fffaec"].map(hex);
const KONNYAKU = ["#231c26", "#3a3040", "#55485a", "#76687a", "#9a8c9c"].map(hex);
const AGE = ["#7a4210", "#b0701e", "#dc9c3c", "#f4c86a", "#fbefd2"].map(hex);
const KOMBU = ["#0a140e", "#172a1c", "#264030", "#3c5c44", "#5c806a"].map(hex);
const BALL = ["#3a2820", "#5a4232", "#7c604a", "#a08266"].map(hex);
const STICK = ["#6a5030", "#b8955a", "#e2c68a"].map(hex);

const POT_L = new Layer(96, 46), L = new Layer(40, 40);
const ell = (x, y, cy, rx, ry) => ((x / rx) ** 2 + ((y - cy) / ry) ** 2);
const inBroth = (x, y) => ell(x, y, BROTH.y, BROTH.rx, BROTH.ry) <= 1 && ell(x, y, RIM.y, LIP.rx, LIP.ry) <= 1;

// --- the stove ------------------------------------------------------------------------------------------------

// The stove is seen from the same height as the pot: its top plate lies on the floor plane, foreshortened by the
// same ratio as the pot's ellipses (ry / rx = TILT), with the front face below it.
const TILT = RIM.ry / RIM.rx, ST = { x: 48, front: -9, back: -9 - Math.round(48 * TILT) }, BURN = { y: -16, rx: 16, ry: 16 * TILT };

function stove(p, t) {
  const { x: W, front: F0, back: B0 } = ST;
  // the top plate: a rounded rectangle on the floor plane, brushed metal catching the light from the upper left
  p.shade(-W, B0, W, F0, (x, y) => {
    const yy = Math.floor(y), ax = Math.abs(x);
    const cr = 4, ex = W - cr, eyB = B0 + cr * TILT * 1.6, eyF = F0 - cr * TILT * 1.6;
    if (ax > ex && (y < eyB || y > eyF)) {
      const cy = y < eyB ? eyB : eyF;
      if (((ax - ex) / cr) ** 2 + ((y - cy) / (cr * TILT * 1.6)) ** 2 > 1) return;
    }
    if (ax > W - 1 || yy === B0) return x < 0 && yy !== B0 ? METAL[3] : METAL[1];
    if (yy === F0 - 1) return METAL[5];
    // a pressed groove running round the plate, inset from the edge
    const gx = W - 5, gyB = B0 + 2, gyF = F0 - 3;
    if ((Math.abs(ax - gx) < 0.5 && y > gyB && y < gyF) || ((yy === gyB || yy === gyF) && ax < gx)) return METAL[2];
    // brushed streaks, and the light sliding across the plate from the back left
    const lit = x < -W * 0.45 + (y - B0) * 1.2 ? 1 : 0;
    if (rand(Math.floor(x / 7), yy, 51) < 0.1) return METAL[3 + lit + 1 > 5 ? 5 : 3 + lit + 1];
    return METAL[3 + lit];
  });
  // the front face below the plate, in shadow
  p.shade(-W, F0, W, 0, (x, y) => {
    const yy = Math.floor(y), ax = Math.abs(x);
    if (yy < F0 || yy > -1 || ax > W - (yy === -1 ? 1 : 0)) return;
    if (ax > W - 1 || yy === -1) return METAL[0];
    if (yy === F0) return METAL[1];
    return yy === -2 ? METAL[1] : x < -W + 4 ? METAL[3] : METAL[2];
  });
  // the label panel and the knob on the front face
  p.rect(-40, -7, 16, 5, METAL[1]);
  p.rect(-39, -6, 14, 1, RED);
  p.rect(-39, -4, 9, 1, METAL[3]);
  p.px(-28, -4, REDL);
  p.ellipse(36, -4.5, 3.2, 3.2, (x, y) => ((x - 36) ** 2 + (y + 4.5) ** 2 > 7 ? METAL[0] : x < 36 && y < -4.5 ? METAL[5] : METAL[3]));
  p.px(36, -7, METAL[0]);
  p.px(36, -6, METAL[0]);
  p.rect(-45, 0, 5, 1, METAL[0]);
  p.rect(40, 0, 5, 1, METAL[0]);
  // the burner well, a dark dish sunk in the plate, with the burner cap in its middle
  p.ellipse(0, BURN.y, BURN.rx + 7, BURN.ry + 2.4, (x, y) => {
    const d = ell(x, y, BURN.y, BURN.rx + 7, BURN.ry + 2.4);
    return d > 0.82 ? (y < BURN.y ? METAL[1] : METAL[5]) : y < BURN.y ? METAL[0] : METAL[1];
  });
  p.ellipse(0, BURN.y, BURN.rx, BURN.ry, (x, y) => (ell(x, y, BURN.y, BURN.rx, BURN.ry) > 0.7 ? METAL[2] : METAL[0]));
  p.ellipse(0, BURN.y - 0.5, 6, 6 * TILT, (x, y) => (y < BURN.y - 1 ? METAL[4] : METAL[3]));
  // the grate: four arms on the plate, each rising to a tooth the pot rests on
  for (const a of [0.55, Math.PI - 0.55, Math.PI + 0.55, -0.55]) {
    const c = Math.cos(a), sn = Math.sin(a);
    const x0 = c * (BURN.rx + 2), y0 = BURN.y + sn * (BURN.ry + 2) * 1.05, x1 = c * (BURN.rx + 8), y1 = BURN.y + sn * (BURN.ry + 4.5);
    p.line(x0, y0 - 3, x1, y1, METAL[0]);
    p.line(x0, y0 - 4, x1, y1 - 1, METAL[3]);
    p.px(x0, y0 - 4, METAL[5]);
  }
}

// a ring of little blue tongues round the burner, the near ones showing under the pot, the side ones licking up it
function flames(p, t, F, S, front) {
  const n = 18;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + 0.1, sn = Math.sin(a);
    if (front !== sn > 0) continue;
    const x = Math.round(BURN.rx * Math.cos(a)), by = Math.round(BURN.y + BURN.ry * sn);
    const fl = 0.75 + 0.25 * NL(t, 9, S + i) + 0.15 * NL(t, 21, S + 40 + i);
    const side = Math.abs(Math.cos(a));
    const h = Math.max(2, Math.round((3 + 3 * side) * fl));
    const lean = Math.cos(a) * 0.35;
    for (let j = 0; j < h; j++) {
      const u = j / h, xx = x + Math.round(lean * j);
      p.px(xx, by - j, u > 0.75 ? F[4] : u > 0.45 ? F[3] : F[2]);
      if (u < 0.55) p.px(xx + (Math.cos(a) > 0 ? 1 : -1), by - j, F[1]);
    }
    p.glow(x, by - h * 0.5, 7, F[2], 0.22 * fl);
  }
}

// --- the pot --------------------------------------------------------------------------------------------------

// the body as a stack of ellipses from the foot up to the rim; each pixel takes its shading from the highest one
// it falls in, so the front of the belly curves and the light falls from the upper left
function potBody(P, S) {
  POT_L.begin(-48, -56);
  POT_L.fill(-48, -56, 47, -11, (x, y) => {
    for (let k = 0; k <= 24; k++) {
      const v = k / 24, bulge = Math.sin(v * Math.PI) * 2.2;
      const cy = RIM.y + (FOOT.y - RIM.y) * v, rx = RIM.rx + (FOOT.rx - RIM.rx) * v + bulge, ry = RIM.ry + (FOOT.ry - RIM.ry) * v;
      if (ell(x, y, cy, rx, ry) > 1) continue;
      if (k === 0) {
        // the rim: a cream glazed ring, lit from the upper left, the inside left for later
        if (ell(x, y, RIM.y, LIP.rx, LIP.ry) <= 1) return 0;
        const ang = Math.atan2((y - RIM.y) / RIM.ry, x / RIM.rx), lit = -Math.cos(ang - 0.6 + Math.PI);
        const top = ell(x, y, RIM.y, RIM.rx - 1.4, RIM.ry - 1.1) <= 1;
        return GLAZE[clamp(Math.round(2 + lit * 1.6 + (top ? 0.4 : -0.6)), 0, 4)];
      }
      const nx = x / rx, h = rand(Math.floor(x), Math.floor(y), S);
      // unglazed clay at the foot
      if (v > 0.86) return CLAY[nx < -0.4 ? 2 : nx > 0.5 ? 0 : 1];
      // a lip of glaze dripping just under the rim
      if (v < 0.16 + 0.05 * Math.sin(x * 0.9) && nx > -0.95) return v < 0.08 ? P[1] : P[2];
      let s = 3.4 - nx * 2.2 - v * 1.6;
      if (nx < -0.52 && nx > -0.64 && v > 0.22 && v < 0.62) s += 2; // the long highlight down the belly
      if (h < 0.06) s -= 1; // speckles in the glaze
      return P[clamp(Math.round(s), 0, 6)];
    }
    return 0;
  });
  return POT_L.outline(INKB);
}

// the broth inside the lip: the glazed wall at the back, then amber dashi with ripples rolling out from the boil
function broth(p, t, C, S) {
  const ph = t / D;
  p.shade(-LIP.rx, RIM.y - LIP.ry, LIP.rx, RIM.y + LIP.ry, (x, y, out) => {
    if (ell(x, y, RIM.y, LIP.rx, LIP.ry) > 1) return;
    if (!inBroth(x, y)) {
      // the back wall of the pot, darker down towards the broth
      const d = (y - (RIM.y - LIP.ry)) / 3;
      return d < 0.7 ? GLAZE[1] : GLAZE[0];
    }
    const ex = x / BROTH.rx, ey = (y - BROTH.y) / BROTH.ry, e = Math.hypot(ex, ey);
    // the boil heaves in the middle: rings travel out from it
    const dc = Math.hypot(x * 0.33, (y - BROTH.y));
    const ring = Math.sin(dc * 1.15 - ph * TAU * 3);
    const wob = NL(t, 2, S + 7, x * 0.12) * 0.6;
    let k = 3.6 - e * 2.2 - (ey < -0.55 ? 1 : 0);
    if (ring + wob > 1.35 && rand(Math.floor(x / 3), Math.floor(y), S + 3) < 0.6) k += 1;
    if (ring + wob < -1.25) k -= 1;
    // the light's reflection, broken by the ripples, upper left
    const rx = x + 12, ry = (y - BROTH.y + 4.5) * 2.2;
    if (rx * rx + ry * ry < 40 && ring + wob > 0.15) k = 7;
    out.k = 0.04 * clamp(1 - e);
    return C[clamp(Math.round(k), 0, 7)];
  });
  // the back of the lip casts a dark line on the broth
  for (let x = -32; x <= 32; x++) {
    const y = BROTH.y - BROTH.ry * Math.sqrt(Math.max(0, 1 - (x / BROTH.rx) ** 2));
    if (inBroth(x + 0.5, y + 1.5)) p.px(x, y + 1, C[1]);
  }
}

// the front half of the rim again, over the ingredients
function rimFront(p, S) {
  p.shade(-RIM.rx, RIM.y - 2, RIM.rx, RIM.y + RIM.ry + 1, (x, y) => {
    if (ell(x, y, RIM.y, RIM.rx, RIM.ry) > 1 || ell(x, y, RIM.y, LIP.rx, LIP.ry) <= 1 || y < RIM.y) return;
    if (ell(x, y, RIM.y, RIM.rx - 0.9, RIM.ry - 0.9) > 1) return INKB;
    const ang = Math.atan2((y - RIM.y) / RIM.ry, x / RIM.rx), lit = -Math.cos(ang - 0.6 + Math.PI);
    const inner = ell(x, y, RIM.y, LIP.rx + 1, LIP.ry + 1) <= 1;
    return GLAZE[clamp(Math.round(2 + lit * 1.6 + (inner ? 0.8 : -0.4)), 0, 4)];
  });
}

// --- ingredients ----------------------------------------------------------------------------------------------

// Stamp one ingredient: shape(dx, dy) gives its color; below its waterline it sinks into the broth's color, and at
// the waterline a bright meniscus rings it.
function piece(p, C, x, y, wl, shape) {
  const ox = Math.round(x), oy = Math.round(y);
  L.begin(ox - 20, oy - 20);
  L.fill(ox - 20, oy - 20, ox + 19, oy + 19, (px, py) => {
    const dx = px - ox - 0.5, dy = py - oy - 0.5, c = shape(dx, dy);
    if (!c) return 0;
    if (dy > wl + 0.5) return inBroth(px, py) ? mix(c, C[2], 0.75) : 0;
    if (dy > wl - 0.5) return inBroth(px, py) ? mix(c, C[5], 0.5) : c;
    return c;
  });
  L.outline((ix, iy) => (iy - oy > wl ? (inBroth(ix + 0.5, iy + 0.5) ? C[1] : 0) : INKB)).draw(p);
}

const shapes = {
  // a thick round of daikon, its top a translucent ivory, the cross scored in it gone darker
  daikon: (r = 6.5) => (dx, dy) => {
    const top = (dx / r) ** 2 + ((dy + 0.5) / 2.8) ** 2;
    if (top <= 1) {
      if ((Math.abs(dx) < 0.6 && Math.abs(dy + 0.5) < 2) || (Math.abs(dy + 0.5) < 0.6 && Math.abs(dx) < 4)) return DAIKON[2];
      if (top > 0.7) return dx < 0 && dy < 0 ? DAIKON[4] : DAIKON[2];
      return dx < -1.5 ? DAIKON[4] : DAIKON[3];
    }
    if (Math.abs(dx) <= r && dy > -0.5 && dy < 2.3 + 2.8 * Math.sqrt(Math.max(0, 1 - (dx / r) ** 2)))
      return dx < -r * 0.45 ? DAIKON[2] : dx > r * 0.5 ? DAIKON[0] : DAIKON[1];
    return 0;
  },
  // a boiled egg stained brown by the dashi, one shine on its crown
  egg: (dx, dy) => {
    const d = (dx / 4.6) ** 2 + (dy / 3.6) ** 2;
    if (d > 1) return 0;
    if (dx > -2.6 && dx < -1 && dy > -2.6 && dy < -1.4) return EGG[4];
    const s = 2.6 - dx * 0.35 - dy * 0.3 - d * 0.8;
    return EGG[clamp(Math.round(s), 0, 4)];
  },
  // chikuwa: a grilled tube lying on its side, toasted on top, pale under, its open end towards us
  chikuwa: (dx, dy) => {
    const ax = dx, ay = dy + dx * 0.12;
    if (Math.abs(ax) > 8 || Math.abs(ay) > 2.9) {
      const ex = (dx - 8.2) / 1.6, ey = (dy + 1 * 0.12 * 8 * -1) / 2.9;
      if (ex * ex + ey * ey <= 1) return ex * ex + ey * ey < 0.3 ? INKB : CHIKU[4];
      return 0;
    }
    const s = ay / 2.9;
    if (s < 0.15) {
      const m = rand(Math.floor(ax / 2), Math.floor(ay), 17);
      if (s < -0.6) return m < 0.35 ? CHIKU[2] : CHIKU[1];
      return m < 0.5 ? CHIKU[0] : CHIKU[1];
    }
    return s < 0.6 ? CHIKU[3] : CHIKU[2];
  },
  // a triangle of konnyaku, grey and freckled, its cut face lit along the top edge
  konnyaku: (dx, dy) => {
    const A = [-6, 3], B = [6, 3.5], Cc = [0.5, -5.5];
    const sgn = (P, Q) => (Q[0] - P[0]) * (dy - P[1]) - (Q[1] - P[1]) * (dx - P[0]);
    const s1 = sgn(A, B), s2 = sgn(B, Cc), s3 = sgn(Cc, A);
    if (!((s1 >= 0 && s2 >= 0 && s3 >= 0) || (s1 <= 0 && s2 <= 0 && s3 <= 0))) return 0;
    const fleck = rand(Math.floor(dx), Math.floor(dy), 23);
    if (fleck < 0.16) return KONNYAKU[0];
    const edge = Math.abs(s3) / Math.hypot(Cc[0] - A[0], Cc[1] - A[1]);
    if (edge < 1) return KONNYAKU[4];
    // the scored diagonals across it
    if (Math.abs(((dx + dy * 0.6) % 3.4 + 3.4) % 3.4 - 1.7) < 0.4) return KONNYAKU[1];
    return dx > 2 ? KONNYAKU[2] : KONNYAKU[3];
  },
  // a block of atsuage: golden fried skin, one end cut to show the white tofu
  atsuage: (dx, dy) => {
    const sk = dx + dy * 0.6;
    if (dy >= -3.5 && dy < 0 && sk >= -6 && sk <= 6) {
      const m = rand(Math.floor(dx), Math.floor(dy), 31);
      return dy < -2.5 ? AGE[3] : m < 0.3 ? AGE[1] : AGE[2];
    }
    if (dy >= 0 && dy <= 4.5 && dx >= -6 && dx <= 6) {
      if (dx > 3.6) return AGE[4];
      const m = rand(Math.floor(dx), Math.floor(dy), 37);
      return m < 0.35 ? AGE[0] : AGE[1];
    }
    return 0;
  },
  // a tied knot of kombu: a glossy dark loop with its two tails
  kombu: (dx, dy) => {
    const d = Math.hypot(dx / 4.4, dy / 2.4);
    const tail = Math.abs(dy - 1.2 - dx * 0.25) < 1 && dx > -1 && dx < 6.5;
    const tail2 = Math.abs(dy - 1.6 + dx * 0.3) < 1 && dx < 0 && dx > -6;
    if (!((d <= 1 && d >= 0.42) || tail || tail2)) return 0;
    if (dy < -1.4 && dx < 1) return KOMBU[4];
    return dy < 0 ? KOMBU[3] : tail || tail2 ? KOMBU[1] : KOMBU[2];
  },
};

// a skewer: a bamboo stick from (x0, y0) up to (x1, y1), with balls of fish paste threaded on it
function skewer(p, C, x0, y0, x1, y1, balls) {
  const len = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / len, uy = (y1 - y0) / len;
  for (let s = 0; s <= len; s += 0.5) {
    const x = x0 + ux * s, y = y0 + uy * s;
    if (inBroth(x, y) && s < 3) continue;
    p.px(x - 1, y, INKB);
    p.px(x + 1, y, INKB);
    p.px(x, y, s > len - 1 ? STICK[0] : STICK[2]);
  }
  p.px(x1, y1 - 1, INKB);
  for (const [s, r] of balls) {
    const bx = x0 + ux * s, by = y0 + uy * s;
    piece(p, C, bx, by, inBroth(bx, by + r) ? r * 0.4 : 99, (dx, dy) => {
      const d = Math.hypot(dx, dy) / r;
      if (d > 1) return 0;
      if (dx < -0.4 && dy < -0.4 && d < 0.75 && d > 0.3) return BALL[3];
      const m = rand(Math.floor(dx + bx), Math.floor(dy + by), 41);
      return m < 0.2 ? BALL[0] : dx > 0.8 || dy > 1 ? BALL[1] : BALL[2];
    });
  }
}

// back to front: [x, y, waterline, shape, bob phase]
const ITEMS = [
  [-19, -45.5, 1.2, shapes.kombu, 0.1],
  [-2, -46, 3.4, shapes.daikon(), 0.5],
  [17, -45, 2.6, shapes.atsuage, 0.3],
  [-25, -39, 1.6, shapes.egg, 0.8],
  [5, -42, 2.6, shapes.chikuwa, 0.2],
  [22, -38.5, 2.2, shapes.konnyaku, 0.65],
  [-10, -34.5, 3.2, shapes.daikon(6), 0.4],
  [10, -33.5, 1.6, shapes.egg, 0.9],
];

// --- bubbles and steam ----------------------------------------------------------------------------------------

function bubbles(p, t, C, S) {
  looped(t, D, 34, S + 100, (r) => {
    const a = r.range(0, TAU), rr = Math.sqrt(r.next()) * 0.92;
    return { x: Math.cos(a) * rr * BROTH.rx, y: BROTH.y + Math.sin(a) * rr * BROTH.ry, life: r.range(0.35, 0.75), s: r.range(0.8, 2.1), pop: r.range(0.2, 0.3) };
  }, (q, age) => {
    if (!inBroth(q.x, q.y)) return;
    const grow = q.life - q.pop, x = Math.round(q.x), y = Math.round(q.y);
    if (age < grow) {
      // a dome swelling up out of the broth: a dark rim under it, light on its crown
      const r = q.s * (0.4 + 0.6 * (age / grow));
      if (r < 1) return p.px(x, y, C[6]);
      p.px(x - 1, y, C[2]), p.px(x + 1, y, C[2]), p.px(x, y, C[5]), p.px(x, y - 1, WHITE);
      if (r > 1.6) p.px(x - 1, y - 1, C[6]), p.px(x + 1, y - 1, C[5]), p.px(x - 2, y, C[1]), p.px(x + 2, y, C[1]), p.px(x, y + 1, C[3]);
      p.glow(x, y - 1, 3, C[6], 0.12);
    } else {
      // the pop: a ring of light thrown out flat on the broth and two flecks thrown up
      const k = (age - grow) / q.pop, rr = 1 + k * (2 + q.s);
      for (let a = 0; a < TAU; a += 0.5) {
        const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * 0.45;
        if (inBroth(px, py)) p.dot(px, py, k < 0.4 ? WHITE : C[6], 1.1 - k);
      }
      if (q.s > 1.5) p.dot(x - 1, y - 1 - k * 2, C[7], 1 - k), p.dot(x + 1, y - 1 - k * 3, WHITE, 1 - k);
    }
  });
}

// steam rising off the broth: big soft puffs, each three nested translucent discs so the edge feathers out,
// thickest just over the surface and thinning to nothing as they rise, sway and lean in the draught
function steam(p, t, C, S) {
  looped(t, D, 22, S + 300, (r) => ({ x: r.range(-24, 24), y: BROTH.y - r.range(1, 5), vy: r.range(11, 17), life: r.range(2.2, 3), s: r.range(3, 5), f: r.range(1.2, 2.2), w: r.range(0, TAU), drift: r.range(-2, 6) }), (q, age) => {
    const u = age / q.life, x = q.x * (1 - u * 0.4) + q.drift * u * 2.5 + Math.sin(age * q.f + q.w) * (1 + 4 * u), y = q.y - q.vy * age - 3 * age * age;
    const r = q.s * (0.7 + u * 1.5), a = Math.min(1, u * 5) * (1 - u) ** 1.6 * 0.5;
    soft(p, x, y, r, STEAM, a * 0.22);
    soft(p, x, y + r * 0.1, r * 0.72, STEAM, a * 0.25);
    soft(p, x - r * 0.15, y - r * 0.2, r * 0.42, WHITE, a * 0.3);
  });
  // thin wisps curling up out of it
  looped(t, D, 8, S + 400, (r) => ({ x: r.range(-20, 20), vy: r.range(16, 24), life: r.range(1.2, 1.8), f: r.range(3, 4.5), w: r.range(0, TAU), side: r.sign() }), (q, age) => {
    for (let i = 0; i < 12; i++) {
      const a = age - i * 0.045;
      if (a < 0) break;
      const x = q.x + Math.sin(a * q.f + q.w) * (1 + a * 4) * q.side, y = BROTH.y - 4 - q.vy * a;
      const k = (1 - a / q.life) * Math.min(1, a / 0.2) * (1 - i / 12);
      p.blend(x, y, i < 3 ? WHITE : STEAM, k * 0.55);
    }
  });
}

// --- the whole thing ------------------------------------------------------------------------------------------

export function draw(p, t, o) {
  const C = fit(o.palette, 8), F = fit(o.flame, 5), P = fit(o.pot, 7), S = o.seed, ph = t / D;
  const fl = 0.85 + 0.15 * NL(t, 6, S + 9);

  // a warm and a blue pool on the floor, the stove, the far flames
  floorLight(p, 0, 0.5, 60, 9, F[2], 0.16 * fl);
  stove(p, t);
  // the pot's shadow on the plate round the burner
  for (let y = -26; y <= -8; y++)
    for (let x = -36; x <= 36; x++) {
      const d = ell(x + 0.5, y + 0.5, BURN.y - 1, 33, 33 * TILT);
      if (d < 1 && d > ell(x + 0.5, y + 0.5, BURN.y, BURN.rx + 7, BURN.ry + 2.4) * 0 + 0.0) p.blend(x, y, INKB, 0.45 * (1 - d * d));
    }
  flames(p, t, F, S, false);
  flames(p, t, F, S, true);

  // the pot, its broth, the oden in it, the bubbles between them, the rim over their fronts
  potBody(P, S).draw(p);
  broth(p, t, C, S);
  bubbles(p, t, C, S);
  skewer(p, C, -27, -42, -36, -66, [[3, 2.6], [8, 2.6], [13, 2.6]]);
  ITEMS.forEach(([x, y, wl, shape, b], i) => {
    const bob = Math.round(0.6 * Math.sin((ph * 2 + b) * TAU));
    piece(p, C, x, y + bob, wl - bob, shape);
  });
  skewer(p, C, 21, -40, 32, -64, []);
  rimFront(p, S);

  // light: a warm glow off the broth, the blue flames under the pot, a gleam on the stove
  p.glow(0, -40, 44, C[5], 0.07);
  p.glow(-6, -42, 16, C[6], 0.05);
  p.glow(0, -13, 30, F[2], 0.28 * fl);
  p.glow(0, -16, 12, F[3], 0.2 * fl);

  steam(p, t, C, S);
}
