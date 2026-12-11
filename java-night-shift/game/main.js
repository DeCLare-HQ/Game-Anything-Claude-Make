// View for Night Shift Line: a depot drawn from state, the robot replaying each run statement by
// statement, and the control terminal where the program is built from blocks or typed Java.
(async function () {
  const t = await window.GAI18n;
  const R = window.GAME_RULES;
  const K = window.GAKernel(R);
  const params = new URLSearchParams(location.search);
  const FAST = params.has('fast');
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (id) => document.getElementById(id);
  const canvas = $('stage');
  const g = canvas.getContext('2d');
  const css = getComputedStyle(document.documentElement);
  const role = (name) => css.getPropertyValue(`--ga-${name}`).trim();
  const terminal = $('terminal'), code = $('code'), editor = $('editor'), note = $('note');
  const palette = $('palette'), controls = $('controls'), modeSwitch = $('mode-switch');
  const briefToggle = $('brief-toggle'), briefBody = $('brief-body'), help = $('help'), hintBox = $('hint');
  const hotspots = $('hotspots'), bubbles = $('bubbles'), hudActions = $('hud-actions'), ceremony = $('ceremony');
  document.documentElement.dataset.gaFlow = 'off';
  $('pause').remove();

  // ------------------------------------------------------------ camera
  const WORLD = { w: 1000, h: 640 };
  const cam = { s: 1, ox: 0, oy: 0, W: 0, H: 0 };
  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cam.W = innerWidth; cam.H = innerHeight;
    canvas.width = Math.round(cam.W * dpr); canvas.height = Math.round(cam.H * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const tr = terminal.getBoundingClientRect();
    const docked = tr.top > cam.H * 0.3;
    const area = docked ? { x: 0, y: 56, w: cam.W, h: tr.top - 56 } : { x: 0, y: 56, w: tr.left, h: cam.H - 56 - 60 };
    cam.s = Math.min(area.w / WORLD.w, area.h / WORLD.h);
    cam.ox = area.x + (area.w - WORLD.w * cam.s) / 2;
    cam.oy = area.y + (area.h - WORLD.h * cam.s) / 2;
  }
  const toScreen = (x, y) => ({ x: cam.ox + x * cam.s, y: cam.oy + y * cam.s });

  // ------------------------------------------------------------ cast: R-1 (player) and the foreman (npc)
  // Each actor holds a pose that every action changes visibly; the canvas draws from it and the
  // life witness reports the same painted frame.
  const cast = {
    robot: { id: 'r1', role: 'player', state: 'idle', revision: 0, clip: null, until: 0, at: null },
    foreman: { id: 'foreman', role: 'npc', state: 'idle', revision: 0, clip: null, until: 0, at: null },
  };
  function pose(actor, state, action, ms) {
    actor.state = state; actor.revision += 1; actor.clip = { action, start: performance.now() };
    actor.until = ms ? performance.now() + ms : Infinity;
  }
  function settle(now) {
    for (const a of Object.values(cast)) if (a.state !== 'idle' && now > a.until) { a.state = 'idle'; a.revision += 1; }
  }
  let witness = null;
  window.__GA_LIFE__ = () => witness;

  // ------------------------------------------------------------ replay of the last run
  let replay = null;   // { last, start, per, steps }
  let pendingCeremony = false;
  function startReplay(last) {
    const steps = last.case ? last.case.trace.length : 0;
    const per = FAST || REDUCED ? 0 : Math.max(35, Math.min(150, 3600 / Math.max(1, steps)));
    replay = { last, start: performance.now(), per, steps, done: per === 0 };
  }
  function replayStep(now) {
    if (!replay) return Infinity;
    if (replay.done) return replay.steps;
    const k = Math.floor((now - replay.start) / replay.per);
    if (k >= replay.steps + 3) { replay.done = true; layout(); return replay.steps; }
    return Math.min(k, replay.steps);
  }

  // What the depot shows: the replayed case while a replay runs, otherwise the current bay's practice.
  function scene(now) {
    const S = K.S;
    if (replay && replay.last && replay.last.case) {
      const c = replay.last.case, bay = R.BAYS[replay.last.bay];
      return { bay, c, k: replayStep(now), replaying: true };
    }
    const bi = Math.min(S.bay, R.BAYS.length - 1), bay = R.BAYS[bi];
    const spec = bay.practice();
    const built = bay.build(spec, null);
    return { bay, c: { kind: 'practice', spec, crates: built.crates || null, events: [], trace: [], thrown: null }, k: 0, replaying: false };
  }

  // ------------------------------------------------------------ drawing
  const ease = new Map();
  const tween = (key, target, rate = 0.2) => {
    const v = ease.has(key) ? ease.get(key) : target;
    const n = FAST || REDUCED ? target : v + (target - v) * rate;
    ease.set(key, n); return n;
  };
  function frame(now) {
    settle(now);
    draw(now);
    publishLife();
    requestAnimationFrame(frame);
  }
  function draw(now) {
    g.fillStyle = role('sky'); g.fillRect(0, 0, cam.W, cam.H);
    g.save(); g.translate(cam.ox, cam.oy); g.scale(cam.s, cam.s);
    // back wall, floor and guide lines
    g.fillStyle = role('night'); g.fillRect(-600, 0, WORLD.w + 1200, 300);
    g.fillStyle = '#0e1822'; g.fillRect(-600, 300, WORLD.w + 1200, 600);
    g.strokeStyle = role('ground'); g.globalAlpha = 0.45; g.lineWidth = 1;
    for (let x = -600; x < WORLD.w + 600; x += 48) { g.beginPath(); g.moveTo(x, 300); g.lineTo(x - 90, 900); g.stroke(); }
    g.globalAlpha = 1;
    g.fillStyle = role('ground'); g.fillRect(-600, 299, WORLD.w + 1200, 2);
    const sc = scene(now);
    if (sc.bay.id === 'ship') drawShip(sc, now); else drawSplit(sc, now);
    drawForeman(now);
    g.restore();
    drawEnding(now);
  }
  function publishLife() {
    const world = document.getElementById('world').getBoundingClientRect();
    const actors = [];
    for (const a of Object.values(cast)) {
      if (!a.at) continue;
      const p = toScreen(a.at.x, a.at.y), h = a.at.h * cam.s;
      if (h < 8) continue;
      actors.push({ id: a.id, role: a.role, state: a.state, revision: a.revision,
        action: a.clip ? a.clip.action : null, x: p.x - world.left, y: p.y - world.top, height: h });
    }
    witness = { actors, depth: null };
  }
  function slotGeom(n) {
    const count = Math.max(n, 4), x0 = 70, w = Math.min(110, 620 / count);
    return { x0, w, y: 470, count };
  }
  function crateBox(x, y, done, ghost) {
    g.globalAlpha = ghost ? 0.35 : 1;
    g.fillStyle = role('surface'); g.strokeStyle = done ? role('success') : role('accent'); g.lineWidth = 3;
    g.beginPath(); g.roundRect(x - 26, y - 50, 52, 50, 4); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(x - 26, y - 33); g.lineTo(x + 26, y - 33); g.lineWidth = 1.5; g.stroke();
    if (done) { g.strokeStyle = role('success'); g.lineWidth = 4; g.beginPath(); g.moveTo(x - 10, y - 18); g.lineTo(x - 3, y - 11); g.lineTo(x + 12, y - 27); g.stroke(); }
    g.globalAlpha = 1;
  }
  function belt(x0, x1, y, now) {
    g.fillStyle = role('ground'); g.beginPath(); g.roundRect(x0, y, x1 - x0, 24, 12); g.fill();
    g.strokeStyle = role('sky'); g.globalAlpha = 0.5; g.lineWidth = 2;
    const off = REDUCED ? 0 : (now / 40) % 20;
    for (let x = x0 + 8 + off; x < x1 - 8; x += 20) { g.beginPath(); g.moveTo(x, y + 5); g.lineTo(x + 8, y + 19); g.stroke(); }
    g.globalAlpha = 1;
  }
  function label(text, x, y, color, size = 16, align = 'center') {
    g.fillStyle = color; g.font = `600 ${size}px "IBM Plex Mono", monospace`; g.textAlign = align; g.fillText(text, x, y);
  }
  function truck(x, y, loaded, leaving, now) {
    const dx = leaving ? Math.min(400, ((now % 4000) / 4000) * 0) : 0;
    g.fillStyle = role('surface'); g.strokeStyle = role('mid'); g.lineWidth = 2;
    g.beginPath(); g.roundRect(x + dx, y - 150, 190, 170, 6); g.fill(); g.stroke();
    g.strokeStyle = role('accent'); g.setLineDash([6, 5]); g.strokeRect(x + 12 + dx, y - 132, 166, 100); g.setLineDash([]);
    for (let i = 0; i < loaded; i++) { g.fillStyle = role('surface'); g.strokeStyle = role('success'); g.lineWidth = 2.5; g.beginPath(); g.roundRect(x + 20 + dx + (i % 5) * 31, y - 70 - Math.floor(i / 5) * 30, 26, 26, 3); g.fill(); g.stroke(); }
    g.fillStyle = role('mid'); g.beginPath(); g.arc(x + 40 + dx, y + 26, 13, 0, 7); g.arc(x + 150 + dx, y + 26, 13, 0, 7); g.fill();
  }
  function arm(x, y, gripY, bad, now) {
    const st = cast.robot.state, since = cast.robot.clip ? now - cast.robot.clip.start : 0;
    cast.robot.at = { x, y: y - 22, h: gripY + 22 - (y - 22) };
    if (st === 'work') gripY += 14 * Math.sin(Math.min(1, since / 260) * Math.PI);
    if (st === 'celebrate') gripY -= 16;
    g.save();
    if (st === 'react' && !REDUCED) { g.translate(x, y); g.rotate(Math.sin(since / 40) * 0.06); g.translate(-x, -y); }
    if (st === 'fail') bad = true;
    g.shadowColor = bad ? role('danger') : role('accent'); g.shadowBlur = REDUCED ? 0 : (st === 'idle' ? 12 : 22);
    g.strokeStyle = role('accent'); g.lineWidth = 3; g.fillStyle = role('surface');
    g.beginPath(); g.roundRect(x - 30, y - 22, 60, 44, 6); g.fill(); g.stroke();
    g.fillStyle = bad ? role('danger') : st === 'work' ? role('accent') : role('success'); g.beginPath(); g.arc(x, y, st === 'celebrate' ? 10 : 7, 0, 7); g.fill();
    g.strokeStyle = role('accent'); g.lineWidth = 8; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, y + 22); g.lineTo(x, gripY); g.stroke();
    g.lineWidth = 5; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(x - 20, gripY + 22); g.lineTo(x - 20, gripY); g.lineTo(x + 20, gripY); g.lineTo(x + 20, gripY + 22); g.stroke();
    g.restore();
    void now;
  }
  function drawShip(sc, now) {
    const c = sc.c, crates = c.crates || [], geom = slotGeom(crates.length);
    const endX = geom.x0 + geom.w * crates.length + 16;
    const shippedIds = new Set(c.events.filter((e) => e.step <= sc.k).map((e) => e.crate));
    const finished = !sc.replaying || replay.done || sc.k >= replay.steps;
    belt(geom.x0 - 24, endX + 10, geom.y, now);
    // line end stop
    const stopX = endX + 20;
    const hit = finished && c.thrown && c.thrown.kind === 'aioobe';
    g.fillStyle = role('danger'); g.save(); if (hit && !REDUCED) { g.shadowColor = role('danger'); g.shadowBlur = 16; }
    g.beginPath(); g.roundRect(stopX, geom.y - 70, 12, 94, 3); g.fill(); g.restore();
    crates.forEach((cr, n) => {
      const x = geom.x0 + geom.w * n + geom.w / 2;
      label(`[${n}]`, x, geom.y + 52, role('mid'), 16);
      if (cr) {
        const gone = shippedIds.has(cr.id);
        crateBox(x, geom.y, gone, gone && finished);
      } else {
        g.strokeStyle = role('mid'); g.setLineDash([5, 5]); g.lineWidth = 1.5; g.strokeRect(x - 26, geom.y - 50, 52, 50); g.setLineDash([]);
        label('null', x, geom.y - 20, role('mid'), 14);
      }
    });
    // arm position: slot of the latest shipped crate, the failing index, or home.
    let slot = -0.8;
    const done = c.events.filter((e) => e.step <= sc.k);
    if (done.length) slot = crates.findIndex((cr) => cr && cr.id === done[done.length - 1].crate);
    const next = c.events.find((e) => e.step > sc.k);
    if (next && sc.replaying) slot = crates.findIndex((cr) => cr && cr.id === next.crate);
    if (finished && c.thrown) {
      if (c.thrown.kind === 'aioobe') slot = Math.min(c.thrown.vars.index, crates.length + 0.1);
      if (c.thrown.kind === 'npeShip') { const after = done.length ? crates.findIndex((cr) => cr && cr.id === done[done.length - 1].crate) : -1; slot = crates.findIndex((cr, n) => n > after && !cr); }
    }
    const tx = slot < 0 ? geom.x0 - 4 : Math.min(geom.x0 + geom.w * slot + geom.w / 2, stopX - 18);
    const ax = tween('arm.x', tx, 0.25);
    const bad = finished && !!c.thrown;
    g.fillStyle = role('ground'); g.strokeStyle = role('mid'); g.lineWidth = 1;
    g.beginPath(); g.roundRect(geom.x0 - 60, 190, endX - geom.x0 + 100, 12, 6); g.fill(); g.stroke();
    const grip = tween('arm.grip', sc.replaying && !finished ? geom.y - 96 : geom.y - 120, 0.3);
    arm(ax, 196, grip, bad, now);
    label(`R-1${sc.replaying ? ` · ${replay.last.case.kind === 'truck' ? 'TRUCK' : 'TEST'}` : ''}`, ax, 160, role('accent'), 15);
    if (hit) {
      g.strokeStyle = role('danger'); g.lineWidth = 3; g.lineCap = 'round';
      for (const [a, l] of [[-50, 20], [-20, 26], [10, 22], [35, 16]]) { const r = (a * Math.PI) / 180; g.beginPath(); g.moveTo(stopX - 2, geom.y - 56); g.lineTo(stopX - 2 - Math.cos(r) * l, geom.y - 56 + Math.sin(r) * l); g.stroke(); }
    }
    truck(770, geom.y, shippedIds.size, false, now);
  }
  function drawSplit(sc, now) {
    const c = sc.c, spec = c.spec || { load: 40, cap: 10 };
    const finished = !sc.replaying || replay.done || sc.k >= replay.steps;
    const order = c.events.find((e) => e.kind === 'order' && e.step <= sc.k);
    const boxes = finished && order ? order.boxes : 0;
    const need = Math.ceil(spec.load / spec.cap);
    const y = 470;
    belt(46, 720, y, now);
    // the load: one bar per kg block of the crate size
    const left = Math.max(0, spec.load - boxes * spec.cap);
    const unit = 600 / Math.max(spec.load, 1);
    g.fillStyle = role('danger'); g.globalAlpha = 0.85;
    g.beginPath(); g.roundRect(70, y - 46, Math.max(6, left * unit), 40, 4); g.fill(); g.globalAlpha = 1;
    for (let kg = spec.cap; kg < spec.load; kg += spec.cap) { g.strokeStyle = role('sky'); g.lineWidth = 2; g.beginPath(); g.moveTo(70 + kg * unit, y - 46); g.lineTo(70 + kg * unit, y - 6); g.stroke(); }
    label(t('split.load', spec), 70, y + 56, role('mid'), 17, 'left');
    if (finished && left > 0 && sc.replaying) label(`${left} kg`, 70 + left * unit + 10, y - 18, role('danger'), 18, 'left');
    g.fillStyle = role('ground'); g.beginPath(); g.roundRect(30, 190, 720, 12, 6); g.fill();
    arm(tween('arm.x', finished && boxes ? 690 : 120, 0.2), 196, y - 120, finished && sc.replaying && !(order && order.boxes === need), now);
    truck(770, y, Math.min(boxes, 10), false, now);
    if (finished && boxes > need) label(`+${boxes - need} ∅`, 865, y - 160, role('danger'), 20);
  }
  function drawForeman(now) {
    const x = FOREMAN.x, y = FOREMAN.y, st = cast.foreman.state;
    cast.foreman.at = { x: x + 42, y, h: 84 };
    g.fillStyle = role('surface'); g.strokeStyle = st === 'fail' ? role('danger') : st === 'celebrate' ? role('success') : role('accent');
    g.lineWidth = st === 'idle' ? 2 : 4;
    g.beginPath(); g.roundRect(x, y, 84, 84, 6); g.fill(); g.stroke();
    const bob = REDUCED ? 0 : Math.sin(now / (st === 'idle' ? 900 : 120)) * (st === 'idle' ? 2 : 4);
    g.fillStyle = role('mid'); g.beginPath(); g.arc(x + 42, y + 36 + bob, 17, 0, 7); g.fill();
    g.beginPath(); g.roundRect(x + 18, y + 60 + bob, 48, 30, 12); g.fill();
    g.fillStyle = role('danger'); g.beginPath(); g.roundRect(x + 24, y + 20 + bob, 36, 8, 3); g.fill();
    g.fillStyle = role('night'); g.beginPath(); g.arc(x + 36, y + 38 + bob, 2.4, 0, 7); g.arc(x + 48, y + 38 + bob, 2.4, 0, 7); g.fill();
    if (st === 'celebrate' || st === 'fail') {
      g.strokeStyle = role('night'); g.lineWidth = 2; g.beginPath();
      if (st === 'celebrate') g.arc(x + 42, y + 44 + bob, 6, 0.15 * Math.PI, 0.85 * Math.PI); else { g.moveTo(x + 36, y + 49 + bob); g.lineTo(x + 48, y + 49 + bob); }
      g.stroke();
    }
  }
  const FOREMAN = { x: 856, y: 70 };
  function drawFace(cv) {
    const c = cv.getContext('2d'), s = cv.width / 30;
    c.scale(s, s); c.fillStyle = role('surface'); c.fillRect(0, 0, 30, 30);
    c.fillStyle = role('mid'); c.beginPath(); c.arc(15, 13, 7, 0, 7); c.fill(); c.beginPath(); c.roundRect(5, 22, 20, 12, 5); c.fill();
    c.fillStyle = role('danger'); c.fillRect(8, 5, 14, 3);
  }
  function drawEnding() {
    const st = K.api.status();
    if (st === 'playing' || (replay && !replay.done)) return;
    if (st === 'won') {
      const grd = g.createRadialGradient(cam.W * 0.3, cam.H * 0.45, 10, cam.W * 0.3, cam.H * 0.45, cam.W * 0.6);
      grd.addColorStop(0, 'rgba(179,232,166,0.30)'); grd.addColorStop(1, 'rgba(179,232,166,0)');
      g.fillStyle = grd; g.fillRect(0, 0, cam.W, cam.H);
      g.strokeStyle = role('success'); g.lineWidth = 10; g.lineCap = 'round';
      const c = toScreen(500, 300);
      g.beginPath(); g.moveTo(c.x - 70, c.y); g.lineTo(c.x - 15, c.y + 55); g.lineTo(c.x + 85, c.y - 60); g.stroke();
    } else {
      g.fillStyle = 'rgba(11,20,29,0.62)'; g.fillRect(0, 0, cam.W, cam.H);
      g.strokeStyle = role('danger'); g.lineWidth = 10; g.lineCap = 'round';
      const c = toScreen(500, 300);
      g.beginPath(); g.moveTo(c.x - 60, c.y - 60); g.lineTo(c.x + 60, c.y + 60); g.moveTo(c.x + 60, c.y - 60); g.lineTo(c.x - 60, c.y + 60); g.stroke();
    }
  }

  // ------------------------------------------------------------ terminal
  const KW = new Set(['int', 'for', 'if', 'else', 'while', 'null', 'true', 'false', 'continue', 'break', 'void']);
  function hl(text) {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/\b([A-Za-z_]\w*|\d+)\b/g, (m) => (KW.has(m) ? `<span class="k">${m}</span>` : /^\d+$/.test(m) ? `<span class="nu">${m}</span>` : m === 'Crate' ? `<span class="ty">${m}</span>` : m));
  }
  function codeLines(bay, tokens) {
    const lines = R.format(tokens);
    return { header: bay.header, lines };
  }
  function renderCode(now) {
    const S = K.S;
    const showing = replay && replay.last;
    const bi = showing ? replay.last.bay : Math.min(S.bay, R.BAYS.length - 1);
    const bay = R.BAYS[bi];
    const tokens = showing ? replay.last.tokens : S.tokens;
    const { header, lines } = codeLines(bay, tokens);
    let cur = -1, bad = -1;
    if (showing) {
      const last = replay.last;
      if (last.compile) bad = R.lineOf(tokens, last.compile.tok);
      else if (last.case) {
        const k = replayStep(now);
        const tr = last.case.trace;
        if (!replay.done && k < tr.length) cur = R.lineOf(tokens, tr[k]);
        else if (last.case.thrown) bad = R.lineOf(tokens, last.case.thrown.tok);
      }
    }
    const rows = header.map((h) => `<div class="ln fixed"><span class="n">1</span><span class="src">${hl(h)}</span></div>`);
    if (!lines.length) rows.push(`<div class="ln empty"><span class="n"></span><span class="src">${t('code.empty')}</span></div>`);
    lines.forEach((l, n) => {
      const cls = n + 1 === cur ? ' cur' : n + 1 === bad ? ' bad' : '';
      rows.push(`<div class="ln${cls}"><span class="n">${n + 2}</span><span class="src">${'    '.repeat(l.indent + 1)}${hl(l.text)}</span></div>`);
    });
    rows.push(`<div class="ln fixed"><span class="n">${lines.length + 2}</span><span class="src">}</span></div>`);
    const html = rows.join('');
    if (code.dataset.html !== html) { code.innerHTML = html; code.dataset.html = html; code.querySelector('.cur, .bad')?.scrollIntoView({ block: 'nearest' }); }
  }
  function textOf(tokens) { return R.format(tokens).map((l) => '    '.repeat(l.indent) + l.text).join('\n'); }

  let dirty = false;
  editor.addEventListener('input', () => {
    dirty = true;
    const run = controls.querySelector('[data-primary]');
    if (run && !run.hasAttribute('data-ga-action')) { run.disabled = !editor.value.trim(); run.setAttribute('data-ga-text-run', ''); }
  });
  // Typed text reaches the rules as token actions, so the browser and headless runs stay identical.
  function syncText() {
    if (!dirty) return true;
    const r = R.tokenize(editor.value);
    if (r.error) { showNote(t('note.compile'), t(r.error.key, r.error.vars)); return false; }
    dirty = false;
    const same = r.tokens.length === K.S.tokens.length && r.tokens.every((x, n) => x === K.S.tokens[n]);
    if (same) return true;
    if (K.S.tokens.length) K.api.step('clear');
    for (const id of r.tokens) K.api.step(`t-${id}`);
    return true;
  }
  function showNote(h, body, ok) {
    note.hidden = false; note.className = `note${ok ? ' ok' : ''}`;
    note.innerHTML = `<div class="h"></div><div class="b"></div>`;
    note.querySelector('.h').textContent = h; note.querySelector('.b').textContent = body;
  }
  function noteFor(last) {
    if (!last) { note.hidden = true; return; }
    if (last.compile) {
      const line = R.lineOf(last.tokens, last.compile.tok) + 1;
      showNote(`${t('note.compile')} · ${t('note.line', { line })}`, t(last.compile.key, last.compile.vars));
      return;
    }
    if (last.ok) { note.hidden = true; return; }
    const c = last.case;
    const where = c.kind === 'truck' ? t('case.truck', { n: c.n + 1 }) : t('case.practice');
    const vars = { ...last.vars, ...(c.thrown ? c.thrown.vars : {}), limit: 300 };
    if (c.thrown && c.thrown.kind === 'aioobe') vars.last = c.thrown.vars.length - 1;
    let head = t('note.stop', { case: where });
    if (c.thrown) head += ` · ${t('note.line', { line: R.lineOf(last.tokens, c.thrown.tok) + 1 })}`;
    showNote(head, t(`why.${last.why}`, vars));
  }

  function button(parent, action, text, cls = 'ga-button') {
    const b = document.createElement('button');
    b.type = 'button'; b.className = cls; b.textContent = text;
    if (action) b.setAttribute('data-ga-action', action);
    parent.appendChild(b); return b;
  }
  // Text with `code` spans: backtick segments become <code>, everything else stays plain text.
  function rich(el, text) {
    el.textContent = '';
    text.split('`').forEach((part, n) => {
      if (!part) return;
      if (n % 2) { const c = document.createElement('code'); c.textContent = part; el.appendChild(c); } else el.appendChild(document.createTextNode(part));
    });
    return el;
  }
  // The work order is open while the bay's program is empty, unless the player chose otherwise.
  const briefChoice = new Map();
  let passArmed = false, passTimer = 0;
  function renderBrief(S, bay, legal) {
    const bi = Math.min(S.bay, R.BAYS.length - 1);
    const over = K.api.status() !== 'playing';
    const open = !over && (briefChoice.has(bi) ? briefChoice.get(bi) : S.tokens.length === 0);
    $('brief-title').textContent = t('brief.title', { n: bi + 1 });
    $('brief-state').textContent = open ? t('brief.hide') : t('brief.show');
    briefToggle.setAttribute('aria-expanded', String(open));
    briefBody.hidden = !open;
    briefBody.innerHTML = '';
    for (const [label, key] of [['brief.goal', `brief.${bay.id}.goal`], ['brief.rule', `brief.${bay.id}.rule`],
      ['brief.example', `brief.${bay.id}.example`]]) {
      const row = document.createElement('div'); row.className = 'brief-row';
      const b = document.createElement('b'); b.textContent = t(label);
      row.append(b, rich(document.createElement('span'), t(key)));
      briefBody.appendChild(row);
    }
    help.innerHTML = '';
    const used = S.hints[bi] || 0;
    if (legal.has('hint')) button(help, 'hint', t('action.hint', { n: used + 1, max: R.MAX_HINTS, cost: R.HINT_COST }), 'ga-button help-btn');
    else if (S.bay < R.BAYS.length) { const out = button(help, null, t('action.hintOut'), 'ga-button help-btn'); out.disabled = true; }
    if (legal.has('pass')) {
      const pass = button(help, 'pass', passArmed ? t('action.passConfirm') : t('action.pass', { cost: R.CLEAR_POINTS }), 'ga-button help-btn pass');
      if (passArmed) pass.setAttribute('data-armed', '');
    }
    // unlocked hints, newest last
    hintBox.hidden = !used || over;
    hintBox.innerHTML = '';
    if (!hintBox.hidden) {
      const h = document.createElement('div'); h.className = 'h'; h.textContent = t('hint.label', { n: used, max: R.MAX_HINTS });
      hintBox.appendChild(h);
      for (let n = 1; n <= used; n++) hintBox.appendChild(rich(document.createElement('p'), t(`hint.${bay.id}.${n}`)));
    }
  }
  function layout() {
    const S = K.S;
    const status = K.api.status();
    const legal = new Set(K.api.legalActions().map((a) => a.id));
    const bay = R.BAYS[Math.min(S.bay, R.BAYS.length - 1)];
    // HUD
    $('hud-title').textContent = t('hud.title');
    const clock = $('hud-clock');
    clock.textContent = t('hud.clock', { min: Math.max(0, S.minutes) });
    clock.classList.toggle('warn', S.minutes <= 30);
    clock.setAttribute('data-ga-meter', 'minutes');
    $('hud-bay').textContent = t('hud.bay', { n: Math.min(S.bay + 1, S.bays), total: S.bays });
    $('hud-size').textContent = t('hud.size', { size: S.tokens.length, target: bay.targetTokens });
    const lang = $('lang');
    const other = t.lang === 'ko' ? 'en' : 'ko';
    const url = new URL(location.href); url.searchParams.set('lang', other);
    lang.href = url.toString(); lang.textContent = t('lang');
    lang.onclick = (e) => {
      e.preventDefault();
      try { sessionStorage.setItem('jns-snap', JSON.stringify(K.api.snapshot())); } catch { /* the shift restarts */ }
      if (location.search) { location.href = url.toString(); return; }
      location.hash = other; location.reload();
    };
    // terminal
    $('term-title').textContent = t('term.title', { n: Math.min(S.bay + 1, S.bays) });
    $('term-meta').textContent = t('term.meta', { size: S.tokens.length });
    modeSwitch.innerHTML = '';
    const toBlocks = button(modeSwitch, legal.has('mode-blocks') ? 'mode-blocks' : null, t('mode.blocks'));
    const toText = button(modeSwitch, legal.has('mode-text') ? 'mode-text' : null, t('mode.text'));
    toBlocks.setAttribute('aria-current', String(S.mode === 'blocks'));
    toText.setAttribute('aria-current', String(S.mode === 'text'));
    editor.hidden = S.mode !== 'text';
    code.hidden = S.mode === 'text' && !(replay && !replay.done);
    if (S.mode === 'text' && !dirty) editor.value = textOf(S.tokens);
    editor.placeholder = t('editor.hint');
    palette.innerHTML = '';
    const lab = document.createElement('div'); lab.className = 'label';
    rich(lab, t(S.mode === 'blocks' ? 'brief.how.blocks' : 'brief.how.text'));
    palette.appendChild(lab);
    renderBrief(S, bay, legal);
    const suggest = S.bay < R.BAYS.length && (S.hints[S.bay] || 0) >= R.MAX_HINTS ? bay.answer : [];
    const mark = (btn, id) => { const k = suggest.indexOf(id); if (k >= 0) { btn.classList.add('suggest'); btn.dataset.step = String(k + 1); } };
    if (S.mode === 'blocks') {
      for (const b of bay.blocks) if (legal.has(`b-${b.id}`)) mark(button(palette, `b-${b.id}`, b.text, 'ga-button blk'), b.id);
      if (legal.has('b-close')) mark(button(palette, 'b-close', '}', 'ga-button blk close'), 'close');
    } else {
      for (const [id, text] of R.TOKENS) if (legal.has(`t-${id}`)) button(palette, `t-${id}`, text, 'ga-button tok');
    }
    controls.innerHTML = '';
    const run = button(controls, legal.has('run') ? 'run' : null, t('action.run'));
    run.setAttribute('data-primary', ''); run.disabled = !legal.has('run') && !(S.mode === 'text' && editor.value.trim());
    if (S.mode === 'text' && !legal.has('run')) run.setAttribute('data-ga-text-run', '');
    const undo = button(controls, legal.has('undo') ? 'undo' : null, t('action.undo')); undo.disabled = !legal.has('undo');
    const clear = button(controls, legal.has('clear') ? 'clear' : null, t('action.clear')); clear.disabled = !legal.has('clear');
    // world hotspot on the robot runs too
    hotspots.innerHTML = '';
    if (legal.has('run')) {
      const p = toScreen(80, 140), q = toScreen(700, 330);
      const h = button(hotspots, 'run', '', 'hotspot'); h.setAttribute('aria-label', t('label.robot'));
      h.setAttribute('data-ga-world-object', 'robot');
      Object.assign(h.style, { left: `${p.x + 100 * cam.s}px`, top: `${p.y}px`, width: `${q.x - p.x - 100 * cam.s}px`, height: `${(q.y - p.y) * 0.45}px` });
    }
    // idle action and ending
    hudActions.innerHTML = '';
    if (legal.has('wait')) button(hudActions, 'wait', t('action.wait'));
    // foreman bubble
    const head = toScreen(FOREMAN.x + 42, FOREMAN.y);
    bubbles.innerHTML = '';
    const bub = document.createElement('div'); bub.className = 'bubble bark ga-dialogue';
    const key = status === 'won' && S.passed.length ? 'foreman.won.passed' : status !== 'playing' ? `foreman.${status}`
      : S.bay === 1 && !S.tokens.length && S.foreman === 'foreman.cleared' ? 'foreman.split' : S.foreman;
    if (key !== barkKey) { barkKey = key; barkSerial += 1; }
    bub.innerHTML = '<canvas width="60" height="60" aria-hidden="true"></canvas><b></b><span data-ga-life-line></span>';
    drawFace(bub.querySelector('canvas'));
    bub.querySelector('b').textContent = t('foreman.name'); bub.querySelector('span').textContent = t(key);
    Object.assign(bub.dataset, { gaLifeSpeech: `bark-${barkSerial}`, speaker: 'foreman', recipient: 'r1', kind: 'bark' });
    const tr = terminal.getBoundingClientRect();
    const docked = tr.top > cam.H * 0.3;
    const right = Math.min(head.x + 70, (docked ? cam.W : tr.left) - 16);
    bub.style.maxWidth = `${Math.min(460, right - 16)}px`;
    bubbles.appendChild(bub);
    let box = bub.getBoundingClientRect();
    if (head.y - 10 - box.height >= 60) {
      const left = Math.max(16, right - box.width);
      bub.style.left = `${left}px`;
      bub.style.top = `${head.y - 10 - box.height}px`;
      bub.style.setProperty('--tail', `${head.x - (left + box.width / 2)}px`);
    } else {
      // No room above the foreman (portrait): speak from the side of the monitor instead.
      const edge = toScreen(FOREMAN.x - 6, 0).x;
      bub.classList.add('side');
      bub.style.maxWidth = `${Math.min(460, edge - 28)}px`;
      box = bub.getBoundingClientRect();
      bub.style.left = `${edge - 12 - box.width}px`;
      bub.style.top = `${Math.max(60, head.y + 84 * cam.s - box.height)}px`;   // level with the monitor's foot, above R-1's rail
    }
    noteFor(replay && !replay.done ? null : S.last);
    document.querySelector('.result')?.remove();
    if (status !== 'playing' && (!replay || replay.done)) {
      ceremony.classList.remove('go');
      const box = document.createElement('div'); box.className = 'result ga-panel';
      const size = S.cleared.reduce((n, c) => n + c.tokens, 0);
      box.innerHTML = '<h2></h2><p></p>';
      box.querySelector('h2').textContent = status === 'won' && S.passed.length ? t('ending.passed', { n: S.passed.length }) : t(`ending.${status}`);
      box.querySelector('p').textContent = t('ending.summary', { size, runs: S.runs, min: Math.max(0, S.minutes) });
      const sc = R.scoreOf(S);
      const score = document.createElement('p'); score.className = 'score';
      score.textContent = t('ending.score', { ...sc, cost: R.HINT_COST });
      box.querySelector('p').after(score);
      if (status === 'lost') box.setAttribute('data-ga-cause', 'minutes');
      const retry = button(box, null, t('action.retry'));
      retry.setAttribute('data-ga-restart', ''); retry.setAttribute('data-ga-ui', 'restart'); retry.setAttribute('data-primary', '');
      // Over the depot, never over the terminal: the code stays readable beside the result.
      const tr = terminal.getBoundingClientRect();
      if (tr.top > cam.H * 0.3) Object.assign(box.style, { top: `${(56 + tr.top) / 2}px` });
      else Object.assign(box.style, { left: `${tr.left / 2}px`, width: `min(560px, ${tr.left - 32}px)` });
      document.body.appendChild(box);
    }
    renderCode(performance.now());
  }

  // ------------------------------------------------------------ input
  document.body.addEventListener('pointerdown', (e) => e.target.closest('[data-ga-action]')?.setAttribute('aria-pressed', 'true'));
  document.body.addEventListener('click', (e) => {
    if (e.target.closest('[data-ga-restart]')) { replay = null; dirty = false; K.api.reset(Number(params.get('seed')) || 1); return; }
    if (e.target.closest('#brief-toggle')) {
      const bi = Math.min(K.S.bay, R.BAYS.length - 1);
      briefChoice.set(bi, briefBody.hidden); layout(); return;
    }
    const el = e.target.closest('[data-ga-action], [data-ga-text-run]');
    if (!el) return;
    const id = el.getAttribute('data-ga-action');
    if (id === 'pass' && !passArmed) {
      passArmed = true; clearTimeout(passTimer);
      passTimer = setTimeout(() => { passArmed = false; layout(); }, 3500);
      layout(); return;
    }
    if (id === 'pass') { passArmed = false; clearTimeout(passTimer); dirty = false; }
    if (id === 'hint') briefChoice.set(Math.min(K.S.bay, R.BAYS.length - 1), false);   // the hint card takes the work order's room
    if (id === 'hint' || id === 'pass') { K.api.step(id); return; }
    if (K.S.mode === 'text' && id !== 'clear' && id !== 'mode-blocks' && !syncText()) return;
    if (id === 'clear') dirty = false;
    if (K.S.mode === 'text' && id === 'mode-blocks' && dirty) syncText();
    const go = id || (K.api.legalActions().some((a) => a.id === 'run') ? 'run' : null);
    if (go) K.api.step(go);
  });
  editor.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') { e.preventDefault(); const s = editor.selectionStart; editor.setRangeText('    ', s, editor.selectionEnd, 'end'); dirty = true; }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); if (syncText() && K.api.legalActions().some((a) => a.id === 'run')) K.api.step('run'); }
  });

  K.on((ev, a) => {
    if (ev === 'reset' || ev === 'restore') { replay = null; ease.clear(); for (const c of Object.values(cast)) { c.state = 'idle'; c.revision += 1; c.clip = null; } }
    if (ev === 'step' && a && a.id === 'run' && K.S.last) {
      startReplay(K.S.last);
      pendingCeremony = K.S.last.ok;
      const outcome = K.S.last.ok ? 'celebrate' : 'fail';
      const ms = replay.per * (replay.steps + 3);
      pose(cast.robot, 'work', 'run', ms);
      pose(cast.foreman, 'react', 'run', ms);
      const rev = cast.robot.revision;
      setTimeout(() => { if (cast.robot.revision !== rev) return; pose(cast.robot, outcome, 'run', 1400); pose(cast.foreman, outcome, 'run', 1400); }, ms);
    } else if (ev === 'step' && a) {
      const st = a.id === 'undo' || a.id === 'clear' || a.id === 'wait' ? 'react' : a.id === 'pass' ? 'fail' : 'work';
      pose(cast.robot, st, a.id, a.id === 'pass' ? 900 : 380);
      if (a.id === 'hint' || a.id === 'pass') pose(cast.foreman, 'react', a.id, 900);
    }
    if (ev === 'step' && a && a.id !== 'run') { replay = null; pendingCeremony = false; }
    if (ev === 'step' && a && a.id === 'clear') dirty = false;
    scheduleLayout();
  });
  let layoutQueued = false, barkKey = null, barkSerial = 0;
  function scheduleLayout() { if (layoutQueued) return; layoutQueued = true; queueMicrotask(() => { layoutQueued = false; layout(); }); }
  setInterval(() => {
    if (replay && !replay.done) renderCode(performance.now());
    if (replay && replay.done && pendingCeremony) {
      pendingCeremony = false;
      if (K.api.status() !== 'playing') { replay = null; layout(); return; }   // the ending panel is the ceremony
      ceremony.textContent = t('ceremony.cleared');
      ceremony.classList.remove('go'); void ceremony.offsetWidth; ceremony.classList.add('go');
      replay = null; layout();
    }
  }, 50);

  addEventListener('resize', () => { resize(); layout(); });
  const seed = Number(params.get('seed')) || 1;
  K.api.reset(seed);
  let saved = null;
  try { saved = sessionStorage.getItem('jns-snap'); sessionStorage.removeItem('jns-snap'); } catch { /* storage unavailable */ }
  if (saved) { try { K.api.restore(JSON.parse(saved)); } catch { /* fresh run */ } }
  window.__GA__ = K.api;
  resize();
  layout();
  requestAnimationFrame(frame);
})();
