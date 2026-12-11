// Pure rules for Night Shift Line. No DOM, no Math.random, no Date: only S and the kernel tools.
// The player's program is a list of Java token ids. Block mode appends whole statements; text mode
// appends single tokens (the view tokenizes typed text into the same ids). Run parses and executes
// the program with a small Java SE 21 subset interpreter whose semantics decide every outcome.
(() => {
  // ---------------------------------------------------------------- tokens
  const TOKENS = [
    ['int', 'int'], ['Crate', 'Crate'], ['for', 'for'], ['if', 'if'], ['else', 'else'], ['while', 'while'],
    ['null', 'null'], ['true', 'true'], ['false', 'false'], ['continue', 'continue'], ['break', 'break'],
    ['lp', '('], ['rp', ')'], ['lb', '{'], ['rb', '}'], ['ls', '['], ['rs', ']'], ['semi', ';'], ['comma', ','],
    ['dot', '.'], ['colon', ':'], ['assign', '='], ['eq', '=='], ['ne', '!='], ['lt', '<'], ['le', '<='],
    ['gt', '>'], ['ge', '>='], ['plus', '+'], ['minus', '-'], ['mul', '*'], ['div', '/'], ['mod', '%'],
    ['inc', '++'], ['dec', '--'], ['pluseq', '+='], ['minuseq', '-='], ['and', '&&'], ['or', '||'], ['not', '!'],
    ['bays', 'bays'], ['length', 'length'], ['arm', 'arm'], ['ship', 'ship'], ['load', 'load'], ['cap', 'cap'],
    ['order', 'order'], ['i', 'i'], ['j', 'j'], ['c', 'c'], ['k', 'k'], ['boxes', 'boxes'], ['count', 'count'],
    ...Array.from({ length: 13 }, (_, n) => [`num${n}`, String(n)]),
  ];
  const TEXT = Object.fromEntries(TOKENS);
  const BY_TEXT = Object.fromEntries(TOKENS.map(([id, text]) => [text, id]));
  const KEYWORDS = new Set(['int', 'Crate', 'for', 'if', 'else', 'while', 'null', 'true', 'false', 'continue', 'break']);
  const NAMES = new Set(['bays', 'length', 'arm', 'ship', 'load', 'cap', 'order', 'i', 'j', 'c', 'k', 'boxes', 'count']);
  const isNum = (id) => /^num\d+$/.test(id);
  const isName = (id) => NAMES.has(id);

  // Typed text → token ids. Returns { tokens } or { error: { key, vars } }.
  function tokenize(src) {
    const out = [];
    let p = 0;
    const ops = ['++', '--', '+=', '-=', '==', '!=', '<=', '>=', '&&', '||', '(', ')', '{', '}', '[', ']', ';', ',', '.', ':', '=', '<', '>', '+', '-', '*', '/', '%', '!'];
    while (p < src.length) {
      const ch = src[p];
      if (/\s/.test(ch)) { p++; continue; }
      if (src.startsWith('//', p)) { while (p < src.length && src[p] !== '\n') p++; continue; }
      const word = /^[A-Za-z_][A-Za-z_0-9]*/.exec(src.slice(p));
      if (word) {
        const id = BY_TEXT[word[0]];
        if (!id || isNum(id)) return { error: { key: 'err.unknownName', vars: { name: word[0] } } };
        out.push(id); p += word[0].length; continue;
      }
      const num = /^\d+/.exec(src.slice(p));
      if (num) {
        const id = BY_TEXT[String(Number(num[0]))];
        if (!id || !isNum(id)) return { error: { key: 'err.bigNumber', vars: { num: num[0] } } };
        out.push(id); p += num[0].length; continue;
      }
      const op = ops.find((o) => src.startsWith(o, p));
      if (!op) return { error: { key: 'err.badChar', vars: { ch } } };
      out.push(BY_TEXT[op]); p += op.length;
    }
    return { tokens: out };
  }

  // Token ids → display lines, each with the index of its first token (shared by view and traces).
  function format(tokens) {
    const lines = [];
    let cur = [], start = 0, indent = 0, paren = 0;
    const flush = (next) => { if (cur.length) lines.push({ indent, start, text: join(cur) }); cur = []; start = next; };
    tokens.forEach((id, idx) => {
      if (id === 'rb') { flush(idx); indent = Math.max(0, indent - 1); cur.push(id); start = idx; flush(idx + 1); return; }
      if (!cur.length) start = idx;
      cur.push(id);
      if (id === 'lp') paren++;
      if (id === 'rp') paren = Math.max(0, paren - 1);
      if (id === 'lb') { flush(idx + 1); indent++; }
      else if (id === 'semi' && paren === 0) flush(idx + 1);
    });
    flush(tokens.length);
    return lines;
  }
  function join(ids) {
    let s = '';
    ids.forEach((id, n) => {
      const t = TEXT[id], prev = n ? ids[n - 1] : null;
      const tight = ['rp', 'rs', 'semi', 'comma', 'dot', 'ls', 'inc', 'dec'].includes(id) && !(id === 'inc' || id === 'dec' ? false : false);
      let space = n > 0;
      if (['rp', 'rs', 'semi', 'comma', 'dot', 'ls'].includes(id)) space = false;
      if ((id === 'inc' || id === 'dec') && prev && (isName(prev) || prev === 'rs')) space = false;
      if (prev === 'lp' || prev === 'ls' || prev === 'dot' || prev === 'not') space = false;
      if (id === 'lp' && prev && (isName(prev))) space = false;
      if ((prev === 'inc' || prev === 'dec') && id !== 'rp' && id !== 'semi' && n > 1 && !isName(ids[n - 2]) && ids[n - 2] !== 'rs') space = false;
      void tight;
      s += (space ? ' ' : '') + t;
    });
    return s;
  }
  function lineOf(tokens, tok) {
    const lines = format(tokens);
    let found = 0;
    lines.forEach((l, n) => { if (l.start <= tok) found = n; });
    return found + 1;
  }

  // ---------------------------------------------------------------- parser
  class CompileError { constructor(tok, key, vars) { this.tok = tok; this.key = key; this.vars = vars || {}; } }
  function parse(toks) {
    let p = 0;
    const peek = (o = 0) => toks[p + o];
    const at = (id) => toks[p] === id;
    const eat = (id) => { if (toks[p] !== id) throw new CompileError(Math.min(p, Math.max(0, toks.length - 1)), 'err.expected', { what: TEXT[id], got: toks[p] ? TEXT[toks[p]] : 'EOF' }); return p++; };
    const name = () => { if (!isName(toks[p])) throw new CompileError(Math.min(p, toks.length - 1), 'err.expectedName', { got: toks[p] ? TEXT[toks[p]] : 'EOF' }); return toks[p++]; };

    function statement() {
      const tok = p;
      if (at('lb')) { p++; const body = []; while (!at('rb')) { if (p >= toks.length) throw new CompileError(tok, 'err.unclosed'); body.push(statement()); } p++; return { k: 'block', tok, body }; }
      if (at('int') || at('Crate')) { const s = decl(); eat('semi'); return s; }
      if (at('if')) { p++; eat('lp'); const cond = expr(); eat('rp'); const then = statement(); let other = null; if (at('else')) { p++; other = statement(); } return { k: 'if', tok, cond, then, other }; }
      if (at('while')) { p++; eat('lp'); const cond = expr(); eat('rp'); return { k: 'while', tok, cond, body: statement() }; }
      if (at('for')) {
        p++; eat('lp');
        if ((at('Crate') || at('int')) && isName(peek(1)) && peek(2) === 'colon') {
          const type = toks[p++]; const v = name(); eat('colon'); const iter = expr(); eat('rp');
          return { k: 'foreach', tok, type, v, iter, body: statement() };
        }
        const init = at('semi') ? null : (at('int') || at('Crate') ? decl() : { k: 'expr', tok: p, e: expr() });
        eat('semi');
        const cond = at('semi') ? null : expr(); eat('semi');
        const update = at('rp') ? null : expr(); eat('rp');
        return { k: 'for', tok, init, cond, update, body: statement() };
      }
      if (at('continue')) { p++; eat('semi'); return { k: 'continue', tok }; }
      if (at('break')) { p++; eat('semi'); return { k: 'break', tok }; }
      if (at('semi')) { p++; return { k: 'empty', tok }; }
      const e = expr(); eat('semi');
      return { k: 'expr', tok, e };
    }
    function decl() {
      const tok = p; const type = toks[p++];
      let array = false;
      if (at('ls')) { p++; eat('rs'); array = true; }
      const v = name(); let init = null;
      if (at('assign')) { p++; init = expr(); }
      return { k: 'decl', tok, type, array, v, init };
    }
    function expr() { return assign(); }
    function assign() {
      const left = or();
      if (at('assign') || at('pluseq') || at('minuseq')) {
        const tok = p, op = toks[p++];
        if (left.k !== 'var' && left.k !== 'index') throw new CompileError(tok, 'err.notAssignable');
        return { k: 'assign', tok, op, left, right: assign() };
      }
      return left;
    }
    const binary = (next, ops) => () => {
      let left = next();
      while (ops.includes(toks[p])) { const tok = p, op = toks[p++]; left = { k: 'bin', tok, op, left, right: next() }; }
      return left;
    };
    const mul = binary(unary, ['mul', 'div', 'mod']);
    const add = binary(mul, ['plus', 'minus']);
    const rel = binary(add, ['lt', 'le', 'gt', 'ge']);
    const eq = binary(rel, ['eq', 'ne']);
    const and = binary(eq, ['and']);
    const or = binary(and, ['or']);
    function unary() {
      const tok = p;
      if (at('not')) { p++; return { k: 'not', tok, e: unary() }; }
      if (at('minus')) { p++; return { k: 'neg', tok, e: unary() }; }
      if (at('inc') || at('dec')) { const op = toks[p++]; const e = unary(); if (e.k !== 'var' && e.k !== 'index') throw new CompileError(tok, 'err.notAssignable'); return { k: 'pre', tok, op, e }; }
      return postfix();
    }
    function postfix() {
      let e = primary();
      for (;;) {
        const tok = p;
        if (at('ls')) { p++; const index = expr(); eat('rs'); e = { k: 'index', tok, arr: e, index }; continue; }
        if (at('dot')) {
          p++; const field = name();
          if (at('lp')) { p++; const args = []; if (!at('rp')) { args.push(expr()); while (at('comma')) { p++; args.push(expr()); } } eat('rp'); e = { k: 'call', tok, obj: e, method: field, args }; }
          else e = { k: 'field', tok, obj: e, field };
          continue;
        }
        if (at('inc') || at('dec')) { if (e.k !== 'var' && e.k !== 'index') throw new CompileError(tok, 'err.notAssignable'); e = { k: 'post', tok, op: toks[p++], e }; continue; }
        return e;
      }
    }
    function primary() {
      const tok = p, id = toks[p];
      if (id === undefined) throw new CompileError(Math.max(0, toks.length - 1), 'err.unexpectedEnd');
      if (isNum(id)) { p++; return { k: 'lit', tok, v: Number(TEXT[id]) }; }
      if (id === 'true' || id === 'false') { p++; return { k: 'lit', tok, v: id === 'true' }; }
      if (id === 'null') { p++; return { k: 'lit', tok, v: null }; }
      if (id === 'lp') { p++; const e = expr(); eat('rp'); return e; }
      if (isName(id)) { p++; return { k: 'var', tok, v: id }; }
      throw new CompileError(tok, 'err.unexpected', { got: TEXT[id] });
    }
    const body = [];
    while (p < toks.length) body.push(statement());
    return { k: 'block', tok: 0, body, top: true };
  }

  // Static pass: names must be declared before use, no redeclaration in an enclosing scope.
  function resolve(ast, globals) {
    const scopes = [new Map(Object.entries(globals))];
    const lookup = (v) => { for (let n = scopes.length - 1; n >= 0; n--) if (scopes[n].has(v)) return scopes[n].get(v); return null; };
    const declare = (v, type, tok) => {
      if (lookup(v) && !scopes[0].has(v)) throw new CompileError(tok, 'err.redeclared', { name: v });
      if (scopes[0].has(v)) throw new CompileError(tok, 'err.reserved', { name: v });
      scopes[scopes.length - 1].set(v, type);
    };
    const typeOf = (e) => {
      switch (e.k) {
        case 'lit': return e.v === null ? 'null' : typeof e.v === 'boolean' ? 'boolean' : 'int';
        case 'var': { const t = lookup(e.v); if (!t) throw new CompileError(e.tok, 'err.undeclared', { name: e.v }); return t; }
        case 'index': { const a = typeOf(e.arr); if (!a.endsWith('[]')) throw new CompileError(e.tok, 'err.notArray'); if (typeOf(e.index) !== 'int') throw new CompileError(e.index.tok, 'err.indexType'); return a.slice(0, -2); }
        case 'field': { const o = typeOf(e.obj); if (o.endsWith('[]') && e.field === 'length') return 'int'; throw new CompileError(e.tok, 'err.noField', { name: e.field }); }
        case 'call': {
          const o = typeOf(e.obj);
          const m = o === 'Arm' && globals['$methods'][e.method];
          if (!m) throw new CompileError(e.tok, 'err.noMethod', { name: e.method });
          if (e.args.length !== 1) throw new CompileError(e.tok, 'err.args', { name: e.method });
          const at = typeOf(e.args[0]);
          if (!(at === m || (at === 'null' && m !== 'int'))) throw new CompileError(e.args[0].tok, 'err.argType', { name: e.method, want: m });
          return 'void';
        }
        case 'assign': { const l = typeOf(e.left), r = typeOf(e.right); if (!(l === r || (r === 'null' && l !== 'int' && l !== 'boolean'))) throw new CompileError(e.tok, 'err.types', { a: l, b: r }); if (e.op !== 'assign' && l !== 'int') throw new CompileError(e.tok, 'err.types', { a: l, b: r }); return l; }
        case 'bin': {
          const l = typeOf(e.left), r = typeOf(e.right);
          if (['and', 'or'].includes(e.op)) { if (l !== 'boolean' || r !== 'boolean') throw new CompileError(e.tok, 'err.boolOp'); return 'boolean'; }
          if (['eq', 'ne'].includes(e.op)) { const ok = l === r || (l === 'null' && r !== 'int' && r !== 'boolean') || (r === 'null' && l !== 'int' && l !== 'boolean'); if (!ok) throw new CompileError(e.tok, 'err.types', { a: l, b: r }); return 'boolean'; }
          if (l !== 'int' || r !== 'int') throw new CompileError(e.tok, 'err.types', { a: l, b: r });
          return ['lt', 'le', 'gt', 'ge'].includes(e.op) ? 'boolean' : 'int';
        }
        case 'not': if (typeOf(e.e) !== 'boolean') throw new CompileError(e.tok, 'err.boolOp'); return 'boolean';
        case 'neg': case 'pre': case 'post': if (typeOf(e.e) !== 'int') throw new CompileError(e.tok, 'err.types', { a: typeOf(e.e), b: 'int' }); return 'int';
        default: return 'void';
      }
    };
    const cond = (e) => { if (typeOf(e) !== 'boolean') throw new CompileError(e.tok, 'err.condType'); };
    const stmt = (s, loop) => {
      switch (s.k) {
        case 'block': if (!s.top) scopes.push(new Map()); s.body.forEach((b) => stmt(b, loop)); if (!s.top) scopes.pop(); break;
        case 'decl': {
          const type = s.type + (s.array ? '[]' : '');
          if (s.init) { const r = typeOf(s.init); if (!(r === type || (r === 'null' && type !== 'int'))) throw new CompileError(s.init.tok, 'err.types', { a: type, b: r }); }
          declare(s.v, type, s.tok); break;
        }
        case 'if': cond(s.cond); stmt(s.then, loop); if (s.other) stmt(s.other, loop); break;
        case 'while': cond(s.cond); stmt(s.body, true); break;
        case 'for': scopes.push(new Map()); if (s.init) stmt(s.init, loop); if (s.cond) cond(s.cond); if (s.update) typeOf(s.update); stmt(s.body, true); scopes.pop(); break;
        case 'foreach': { const it = typeOf(s.iter); if (it !== `${s.type}[]`) throw new CompileError(s.tok, 'err.types', { a: `${s.type}[]`, b: it }); scopes.push(new Map()); declare(s.v, s.type, s.tok); stmt(s.body, true); scopes.pop(); break; }
        case 'continue': case 'break': if (!loop) throw new CompileError(s.tok, 'err.outsideLoop', { what: s.k }); break;
        case 'expr': {
          const e = s.e;
          if (!['assign', 'call', 'pre', 'post'].includes(e.k)) throw new CompileError(s.tok, 'err.notStatement');
          typeOf(e); break;
        }
        default: break;
      }
    };
    stmt(ast, false);
  }

  // ---------------------------------------------------------------- interpreter
  class Thrown { constructor(tok, kind, vars) { this.tok = tok; this.kind = kind; this.vars = vars || {}; } }
  const STOP = { brk: 1, cont: 2 };
  const wrap = (n) => n | 0;
  function execute(ast, env, limit) {
    const scopes = [new Map(Object.entries(env.vars))];
    const events = [];
    const trace = [];
    let steps = 0;
    const tick = (tok) => { steps++; trace.push(tok); if (steps > limit) throw new Thrown(tok, 'stall'); };
    const find = (v) => { for (let n = scopes.length - 1; n >= 0; n--) if (scopes[n].has(v)) return scopes[n]; return null; };
    const get = (v) => find(v).get(v);
    const set = (v, x) => find(v).set(v, x);
    const store = (target, value) => {
      if (target.k === 'var') set(target.v, value);
      else { const a = ev(target.arr), i = ev(target.index); bounds(a, i, target.tok); a.items[i] = value; }
    };
    const bounds = (a, i, tok) => {
      if (a === null) throw new Thrown(tok, 'npe');
      if (i < 0 || i >= a.items.length) throw new Thrown(tok, 'aioobe', { index: i, length: a.items.length });
    };
    function ev(e) {
      switch (e.k) {
        case 'lit': return e.v;
        case 'var': return get(e.v);
        case 'index': { const a = ev(e.arr), i = ev(e.index); bounds(a, i, e.tok); return a.items[i]; }
        case 'field': { const o = ev(e.obj); if (o === null) throw new Thrown(e.tok, 'npe'); return o.items.length; }
        case 'call': {
          const arg = ev(e.args[0]);
          if (e.method === 'ship') {
            if (arg === null) throw new Thrown(e.tok, 'npeShip');
            events.push({ kind: 'ship', crate: arg.id, tok: e.tok, step: steps });
            return undefined;
          }
          if (e.method === 'order') { events.push({ kind: 'order', boxes: arg, tok: e.tok, step: steps }); return undefined; }
          return undefined;
        }
        case 'assign': {
          let v = ev(e.right);
          if (e.op === 'pluseq') v = wrap(ev(e.left) + v);
          if (e.op === 'minuseq') v = wrap(ev(e.left) - v);
          store(e.left, v); return v;
        }
        case 'bin': {
          if (e.op === 'and') return ev(e.left) && ev(e.right);
          if (e.op === 'or') return ev(e.left) || ev(e.right);
          const l = ev(e.left), r = ev(e.right);
          switch (e.op) {
            case 'plus': return wrap(l + r);
            case 'minus': return wrap(l - r);
            case 'mul': return Math.imul(l, r);
            case 'div': if (r === 0) throw new Thrown(e.tok, 'div0'); return wrap(Math.trunc(l / r));
            case 'mod': if (r === 0) throw new Thrown(e.tok, 'div0'); return wrap(l % r);
            case 'lt': return l < r; case 'le': return l <= r; case 'gt': return l > r; case 'ge': return l >= r;
            case 'eq': return l === r; case 'ne': return l !== r;
            default: return undefined;
          }
        }
        case 'not': return !ev(e.e);
        case 'neg': return wrap(-ev(e.e));
        case 'pre': { const v = wrap(ev(e.e) + (e.op === 'inc' ? 1 : -1)); store(e.e, v); return v; }
        case 'post': { const old = ev(e.e); store(e.e, wrap(old + (e.op === 'inc' ? 1 : -1))); return old; }
        default: return undefined;
      }
    }
    function run(s) {
      switch (s.k) {
        case 'block': { if (!s.top) scopes.push(new Map()); try { for (const b of s.body) { const r = run(b); if (r) return r; } } finally { if (!s.top) scopes.pop(); } return 0; }
        case 'decl': tick(s.tok); scopes[scopes.length - 1].set(s.v, s.init ? ev(s.init) : (s.type === 'int' && !s.array ? 0 : null)); return 0;
        case 'expr': tick(s.tok); ev(s.e); return 0;
        case 'if': tick(s.tok); if (ev(s.cond)) return run(s.then); return s.other ? run(s.other) : 0;
        case 'while': for (;;) { tick(s.tok); if (!ev(s.cond)) return 0; const r = run(s.body); if (r === STOP.brk) return 0; } // eslint-disable-line
        case 'for': {
          scopes.push(new Map());
          try {
            if (s.init) run(s.init);
            for (;;) {
              tick(s.tok);
              if (s.cond && !ev(s.cond)) return 0;
              const r = run(s.body);
              if (r === STOP.brk) return 0;
              if (s.update) ev(s.update);
            }
          } finally { scopes.pop(); }
        }
        case 'foreach': {
          const arr = ev(s.iter);
          if (arr === null) throw new Thrown(s.tok, 'npe');
          for (let n = 0; n < arr.items.length; n++) {
            tick(s.tok);
            scopes.push(new Map([[s.v, arr.items[n]]]));
            let r;
            try { r = run(s.body); } finally { scopes.pop(); }
            if (r === STOP.brk) return 0;
          }
          tick(s.tok);
          return 0;
        }
        case 'continue': tick(s.tok); return STOP.cont;
        case 'break': tick(s.tok); return STOP.brk;
        default: return 0;
      }
    }
    try { run(ast); return { events, steps, trace, thrown: null }; }
    catch (x) { if (x instanceof Thrown) return { events, steps, trace, thrown: { tok: x.tok, kind: x.kind, vars: x.vars } }; throw x; }
  }

  // ---------------------------------------------------------------- bays
  const B = (id, text, tags = [], core = false) => ({ id, text, tags, core, toks: tokenize(text).tokens });
  const BAYS = [
    {
      id: 'ship',
      header: ['void work(Crate[] bays) {'],
      globals: { bays: 'Crate[]', arm: 'Arm', $methods: { ship: 'Crate' } },
      blocks: [
        B('for-lt', 'for (int i = 0; i < bays.length; i++) {', ['K1:follow']),
        B('for-le', 'for (int i = 0; i <= bays.length; i++) {', ['K1:violate']),
        B('for-each', 'for (Crate c : bays) {', ['K1:follow'], true),
        B('skip-i', 'if (bays[i] == null) continue;', ['K2:follow']),
        B('skip-c', 'if (c == null) continue;', ['K2:follow'], true),
        B('ship-i', 'arm.ship(bays[i]);'),
        B('ship-c', 'arm.ship(c);', [], true),
        B('ship-0', 'arm.ship(bays[0]);', ['K4:violate']),
        B('ship-1', 'arm.ship(bays[1]);', ['K4:violate']),
        B('ship-3', 'arm.ship(bays[3]);', ['K4:violate']),
      ],
      answer: ['for-each', 'skip-c', 'ship-c', 'close'],
      targetTokens: 24,
      pieces: 4,
      targetSteps: 14,
      practice: () => ({ slots: [1, 1, 0, 1] }),
      truck(t) {
        const cases = [];
        const mk = (len, forceLastNull) => {
          const slots = Array.from({ length: len }, () => (t.chance(0.3) ? 0 : 1));
          if (forceLastNull) slots[len - 1] = 0;
          if (!slots.some(Boolean)) slots[0] = 1;
          return { slots };
        };
        cases.push(mk(t.int(5, 7), false));
        cases.push(mk(t.int(3, 6), true));
        cases.push(mk(t.int(2, 7), false));
        return cases;
      },
      build(cs, t) {
        let id = 0;
        const crates = cs.slots.map((on) => (on ? { id: `c${id++}`, kg: t ? t.int(4, 19) : 10 } : null));
        return { crates, vars: { bays: { items: crates.map((c) => (c ? { ...c } : null)) }, arm: { arm: true } } };
      },
      judge(cs, built, res) {
        if (res.thrown) return { ok: false, why: res.thrown.kind };
        const want = built.crates.filter(Boolean).map((c) => c.id);
        const got = res.events.filter((e) => e.kind === 'ship').map((e) => e.crate);
        const dup = got.find((g, n) => got.indexOf(g) !== n);
        if (dup) return { ok: false, why: 'twice' };
        const missing = want.filter((w) => !got.includes(w));
        if (missing.length) return { ok: false, why: 'left', vars: { count: missing.length } };
        return { ok: true };
      },
    },
    {
      id: 'split',
      header: ['void work(int load, int cap) {'],
      globals: { load: 'int', cap: 'int', arm: 'Arm', $methods: { order: 'int' } },
      blocks: [
        B('div', 'int boxes = load / cap;'),
        B('ceil', 'int boxes = (load + cap - 1) / cap;', ['K3:follow'], true),
        B('rem', 'if (load % cap != 0) boxes++;', ['K3:follow']),
        B('plus1', 'boxes = boxes + 1;', ['K3:violate']),
        B('order', 'arm.order(boxes);', [], true),
        B('order-div', 'arm.order(load / cap);', ['K3:violate']),
      ],
      answer: ['ceil', 'order'],
      targetTokens: 20,
      pieces: 2,
      targetSteps: 2,
      practice: () => ({ load: 40, cap: 10 }),
      truck(t) {
        const pick = () => t.pick([4, 5, 6, 8, 10, 12]);
        const a = pick(), b = pick(), c = pick();
        return [
          { load: a * t.int(2, 6) + t.int(1, a - 1), cap: a },
          { load: b * t.int(2, 6), cap: b },
          { load: c * t.int(1, 6) + t.int(1, c - 1), cap: c },
        ];
      },
      build(cs) { return { vars: { load: cs.load, cap: cs.cap, arm: { arm: true } } }; },
      judge(cs, built, res) {
        if (res.thrown) return { ok: false, why: res.thrown.kind };
        const orders = res.events.filter((e) => e.kind === 'order');
        const need = Math.ceil(cs.load / cs.cap);
        if (!orders.length) return { ok: false, why: 'noOrder' };
        if (orders.length > 1) return { ok: false, why: 'manyOrders' };
        const got = orders[0].boxes;
        if (got < need) return { ok: false, why: 'short', vars: { kg: cs.load - got * cs.cap } };
        if (got > need) return { ok: false, why: 'empty', vars: { count: got - need } };
        return { ok: true };
      },
    },
  ];
  const STEP_LIMIT = 300;
  // The shift clock counts 10-second ticks: editing takes time too, so every episode ends.
  const TICKS_PER_MIN = 6, RUN_TICKS = 15 * 6, COMPILE_TICKS = 2 * 6, WAIT_TICKS = 5 * 6, BLOCK_TICKS = 3, TOKEN_TICKS = 1, EDIT_TICKS = 1, MAX_TOKENS = 80;
  const minutesOf = (S) => Math.max(0, Math.ceil(S.ticks / TICKS_PER_MIN));
  // Score: each cleared bay is worth 100; a passed bay earns nothing; every hint and every token costs.
  const CLEAR_POINTS = 100, HINT_COST = 15, MAX_HINTS = 3;
  function scoreOf(S) {
    const size = S.cleared.reduce((n, c) => n + c.tokens, 0);
    const hints = S.hints.reduce((n, h) => n + h, 0);
    return { score: S.cleared.length * CLEAR_POINTS - size - hints * HINT_COST, cleared: S.cleared.length, size, hints, passed: S.passed.length };
  }
  function nextBay(S) {
    if (S.bay < BAYS.length - 1) { S.bay += 1; S.tokens = []; S.groups = []; S.groupIds = []; prefill(S); }
    else S.bay = BAYS.length;
  }

  // Compile and run the program against practice then every truck order; stop at the first failure.
  function runProgram(S, t) {
    const bay = BAYS[S.bay];
    const toks = S.tokens;
    let ast;
    try { ast = parse(toks); resolve(ast, bay.globals); }
    catch (x) { if (x instanceof CompileError) return { ok: false, compile: { tok: x.tok, key: x.key, vars: x.vars }, steps: 0 }; throw x; }
    const cases = [{ kind: 'practice', spec: bay.practice() }, ...S.truck[S.bay].map((spec, n) => ({ kind: 'truck', n, spec }))];
    let total = 0;
    for (const c of cases) {
      const built = bay.build(c.spec, null);
      const res = execute(ast, { vars: built.vars }, STEP_LIMIT);
      total += res.steps;
      const verdict = bay.judge(c.spec, built, res);
      const view = { kind: c.kind, n: c.n ?? 0, spec: c.spec, crates: built.crates || null, events: res.events, trace: res.trace.slice(0, 120), steps: res.steps, thrown: res.thrown };
      if (!verdict.ok) return { ok: false, case: view, why: verdict.why, vars: verdict.vars || {}, steps: total, passed: cases.indexOf(c), of: cases.length };
      if (c === cases[cases.length - 1]) return { ok: true, case: view, steps: total, passed: cases.length, of: cases.length };
    }
    return { ok: false, steps: total };
  }

  function compiles(S, toks) { try { resolve(parse(toks), BAYS[S.bay].globals); return true; } catch (x) { if (x instanceof CompileError) return false; throw x; } }
  const blockOf = (S, id) => BAYS[S.bay].blocks.find((b) => b.id === id);
  // Agent tasks can narrow the shelf: core statements only, every rule-following statement, or all.
  const offered = (S, b) => S.palette === 'all' || (S.palette === 'safe' ? !b.tags.some((x) => x.endsWith(':violate')) : b.core);
  function depth(toks) { let d = 0; for (const id of toks) { if (id === 'lb') d++; if (id === 'rb') d--; } return d; }

  // How close the current program is to clearing the bay, as a careful player would judge it:
  // passing orders first, then a program that would pass once its braces are closed, then
  // rule-following statements; extra statements beyond a compact solution count against it.
  function partial(S) {
    if (!S.tokens.length) return 0;
    const r = runProgram(S, null);
    if (!r.compile && r.passed) return Math.min(0.95, 0.4 + 0.55 * ((r.passed - 1) / Math.max(1, r.of - 1)));
    const closed = S.tokens.concat(Array(Math.max(0, depth(S.tokens))).fill('rb'));
    const excess = Math.max(0, S.groups.length - BAYS[S.bay].pieces) * 0.03;
    if (closed.length !== S.tokens.length) {
      const c = runProgram({ ...S, tokens: closed }, null);
      if (!c.compile && c.passed) return Math.max(0, 0.32 - excess);
    }
    const follow = new Set(S.groupIds.filter((g) => g.startsWith('b-') && g !== 'b-close' && (blockOf(S, g.slice(2))?.tags || []).some((x) => x.endsWith(':follow'))));
    return Math.max(0, Math.min(0.3, 0.08 * follow.size + (compiles(S, closed) ? 0.1 : 0)) - excess);
  }

  // Agent tasks can start a bay from a teammate's unfinished program.
  function prefill(S) {
    const plan = S.prefill && S.prefill.buggy && S.seed % 2 ? S.prefill.buggy : S.prefill;
    const ids = plan && S.bay < BAYS.length ? plan[BAYS[S.bay].id] || [] : [];
    for (const id of ids) { const b = blockOf(S, id); S.tokens.push(...b.toks); S.groups.push(b.toks.length); S.groupIds.push(`b-${id}`); }
  }

  // What a player can work out from the program and the visible practice crates alone.
  function practiceView(S) {
    if (S.bay >= BAYS.length || !S.tokens.length) return { compiles: false, practiceOk: false };
    const bay = BAYS[S.bay];
    let ast;
    try { ast = parse(S.tokens); resolve(ast, bay.globals); } catch (x) { if (x instanceof CompileError) return { compiles: false, practiceOk: false }; throw x; }
    const spec = bay.practice(), built = bay.build(spec, null);
    return { compiles: true, practiceOk: bay.judge(spec, built, execute(ast, { vars: built.vars }, STEP_LIMIT)).ok };
  }

  function applyAction(S, a, t) {
    const id = a.id;
    if (id.startsWith('b-')) {
      const add = id === 'b-close' ? ['rb'] : blockOf(S, id.slice(2)).toks;
      S.tokens.push(...add); S.groups.push(add.length); S.groupIds.push(id); S.last = null; S.ticks -= BLOCK_TICKS;
    } else if (id.startsWith('t-')) {
      S.tokens.push(id.slice(2)); S.groups.push(1); S.groupIds.push(id); S.last = null; S.ticks -= TOKEN_TICKS;
    } else if (id === 'undo') {
      const n = S.groups.pop() || 1; S.groupIds.pop(); S.tokens.splice(S.tokens.length - n, n); S.last = null; S.ticks -= EDIT_TICKS;
    } else if (id === 'clear') {
      S.tokens = []; S.groups = []; S.groupIds = []; S.last = null; S.ticks -= EDIT_TICKS;
    } else if (id === 'mode-text' || id === 'mode-blocks') {
      S.mode = id === 'mode-text' ? 'text' : 'blocks'; S.ticks -= EDIT_TICKS;
    } else if (id === 'wait') {
      S.ticks -= WAIT_TICKS; S.foreman = 'foreman.wait';
      S.events.push({ kind: 'wait' });
    } else if (id === 'hint') {
      S.hints[S.bay] += 1; S.ticks -= EDIT_TICKS; S.foreman = 'foreman.hint';
      S.events.push({ kind: 'hint', bay: BAYS[S.bay].id, level: S.hints[S.bay] });
    } else if (id === 'pass') {
      S.passed.push(BAYS[S.bay].id); S.ticks -= EDIT_TICKS; S.last = null; S.foreman = 'foreman.passed';
      S.events.push({ kind: 'passed', bay: BAYS[S.bay].id });
      nextBay(S);
    } else if (id === 'run') {
      S.runs += 1;
      const r = runProgram(S, t);
      S.ticks -= r.compile ? COMPILE_TICKS : RUN_TICKS;
      S.last = { ...r, bay: S.bay, tokens: S.tokens.slice() };
      if (r.ok) {
        const bay = BAYS[S.bay];
        S.cleared.push({ bay: bay.id, tokens: S.tokens.length, steps: r.steps, tokenMedal: S.tokens.length <= bay.targetTokens });
        S.events.push({ kind: 'cleared', bay: bay.id });
        S.foreman = 'foreman.cleared';
        nextBay(S);
      } else {
        S.events.push({ kind: r.compile ? 'compile' : 'fail', why: r.why || r.compile.key });
        S.foreman = r.compile ? 'foreman.compile' : r.case.kind === 'truck' ? 'foreman.truck' : 'foreman.fail';
      }
    }
  }

  window.GAME_RULES = {
    BAYS, TOKENS, TEXT, tokenize, format, lineOf, scoreOf, HINT_COST, CLEAR_POINTS, MAX_HINTS,
    init(seed, t) {
      return {
        bay: 0, bays: BAYS.length, ticks: 150 * TICKS_PER_MIN, minutes: 150, startMinutes: 150, mode: 'blocks',
        tokens: [], groups: [], groupIds: [], cleared: [], passed: [], hints: BAYS.map(() => 0), help: true, runs: 0, events: [], palette: 'all', textMode: true, prog: 0, reward: 0, prefill: null,
        truck: BAYS.map((b) => b.truck(t)), last: null, foreman: 'foreman.start',
      };
    },
    actions(S) {
      const out = [];
      const open = depth(S.tokens) > 0;
      const room = S.tokens.length < MAX_TOKENS;
      if (!room) { /* the terminal is full: only undo, clear and run */ } else if (S.mode === 'blocks') {
        for (const b of BAYS[S.bay].blocks) if (offered(S, b)) out.push({ id: `b-${b.id}`, at: 'terminal', type: 'block' });
        if (open) out.push({ id: 'b-close', at: 'terminal', type: 'block' });
      } else {
        for (const [id] of TOKENS) out.push({ id: `t-${id}`, at: 'terminal', type: 'token' });
      }
      if (S.tokens.length) {
        out.push({ id: 'undo', at: 'terminal' });
        out.push({ id: 'clear', at: 'terminal' });
        out.push({ id: 'run', at: 'robot' });
      }
      if (S.mode === 'text' || S.textMode) out.push({ id: S.mode === 'blocks' ? 'mode-text' : 'mode-blocks', at: 'terminal' });
      if (S.help) {
        if (S.hints[S.bay] < MAX_HINTS) out.push({ id: 'hint', at: 'terminal', type: 'help' });
        out.push({ id: 'pass', at: 'terminal', type: 'help' });
      }
      out.push({ id: 'wait', idle: true });
      return out;
    },
    apply(S, a, t) {
      S.events = [];
      try { applyAction(S, a, t); } finally { S.minutes = minutesOf(S); }
      // Shaped reward for agents: the change in a careful player's progress, plus the ending.
      const before = S.prog || 0, after = window.GAME_RULES.progress(S);
      const st = window.GAME_RULES.status(S);
      const help = a.id === 'pass' ? -0.25 : a.id === 'hint' ? -0.05 : 0;
      const end = st === 'won' ? (S.passed.length ? 0 : 1) : st === 'lost' ? -1 : 0;
      S.reward = Math.round(((after - before) + help + end) * 1000) / 1000;
      S.prog = after;
    },
    status(S) {
      if (S.bay >= BAYS.length) return 'won';
      if (S.ticks <= 0) return 'lost';
      return 'playing';
    },
    // A careful player's closeness: bays cleared, then how many orders the current program already
    // handles, then how many rule-following statements it has.
    progress(S) {
      if (S.bay >= BAYS.length) return S.cleared.length / BAYS.length;
      return Math.min(0.99, (S.cleared.length + partial(S)) / BAYS.length);
    },
    phase(S) { return S.bay >= BAYS.length ? 'ending' : `bay-${BAYS[S.bay].id}`; },
    tags(S, a) {
      if (a.id.startsWith('b-') && a.id !== 'b-close') { const b = blockOf(S, a.id.slice(2)); return b ? b.tags.slice() : []; }
      return [];
    },
    env: {
      observe(S) {
        const bay = BAYS[Math.min(S.bay, BAYS.length - 1)];
        return {
          bay: S.bay, bays: BAYS.length, minutes: S.minutes, mode: S.mode,
          program: S.tokens.slice(), size: S.tokens.length, pieces: Math.min(12, S.groups.length),
          ...practiceView(S),
          loops: Math.min(6, S.tokens.filter((x) => x === 'for' || x === 'while').length),
          guards: Math.min(6, S.tokens.filter((x) => x === 'if').length),
          calls: Math.min(6, S.tokens.filter((x) => x === 'ship' || x === 'order').length),
          decls: Math.min(6, S.tokens.filter((x, n) => (x === 'int' || x === 'Crate') && S.tokens[n - 1] !== 'lp').length), open: Math.max(0, Math.min(8, depth(S.tokens))),
          practice: { slots: [], load: 0, cap: 0, ...bay.practice() },
          last: S.last ? { ran: true, ok: S.last.ok, compile: !!S.last.compile, kind: S.last.case ? S.last.case.kind : 'none', why: S.last.why || (S.last.compile ? S.last.compile.key : 'none') } : { ran: false, ok: false, compile: false, kind: 'none', why: 'none' },
          cleared: S.cleared.length,
        };
      },
      task({ difficulty }) {
        // 1: a nearly finished program. 2: a started program that may carry the teammate's bug.
        // 3: an empty terminal, every statement including decoys, and typing.
        const prefill = [
          { ship: ['for-each', 'skip-c', 'ship-c'], split: ['ceil'] },
          { ship: ['for-each', 'skip-c'], split: ['ceil'], buggy: { ship: ['for-le', 'skip-i'], split: ['div'] } },
          null][difficulty - 1];
        // Tasks measure unaided coding: hints and passes are for people, so env tasks switch them off.
        return { minutes: [150, 120, 90][difficulty - 1], palette: ['core', 'core', 'all'][difficulty - 1], textMode: difficulty >= 3, prefill, help: false };
      },
      setup(S, { spec }) { S.ticks = spec.minutes * TICKS_PER_MIN; S.minutes = spec.minutes; S.startMinutes = spec.minutes; S.palette = spec.palette; S.textMode = spec.textMode; S.prefill = spec.prefill; S.help = spec.help !== false; prefill(S); S.prog = window.GAME_RULES.progress(S); },
      reward(S) { return S.reward || 0; },
      verify(S) {
        const outcome = window.GAME_RULES.status(S);
        const sc = scoreOf(S);
        return { success: outcome === 'won' && !sc.passed, outcome, score: sc.score, size: sc.size, hints: sc.hints, passed: sc.passed };
      },
      counterfactual(S) {
        const flip = (cs) => cs.map((c) => (c.slots ? { slots: c.slots.map((v, n) => (n === 0 ? v : 1 - v)) } : { load: c.load + 1, cap: c.cap }));
        return [{ ...S, seed: (S.seed ^ 1) >>> 0 }, { ...S, _rng: (S._rng ^ 1) >>> 0 }, { ...S, truck: S.truck.map(flip) }];
      },
    },
  };
})();
