// Compara hartile nivelurilor (obstacolele, in ordine) intre doua versiuni ale jocului.
// Jucatorul sta pe podea, nu face flip, e invulnerabil -> nu ia nimic, deci R() se consuma doar la spawn.
// node gb_maps.cjs old.html new.html [nivelFrom] [nivelTo]
const fs = require('fs');
const vm = require('vm');

function load(file) {
  const html = fs.readFileSync(file, 'utf8');
  const scripts = [...html.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  let js = scripts.reduce((a, b) => (b.length > a.length ? b : a), '');
  const hook = "  window.__t = { reset, update: dt => update(dt), get obs() { return obstacles; }, get player() { return player; }, get dist() { return dist; }, get state() { return state; }, set state(v) { state = v; }, S, get pu() { return powerups; } };\n  // ---------- UPDATE ----------\n";
  if (!js.includes('  // ---------- UPDATE ----------\n')) throw new Error('marker');
  js = js.replace('  // ---------- UPDATE ----------\n', hook);
  const ctxProxy = new Proxy(function () {}, {
    get(t, p) {
      if (p === 'measureText') return () => ({ width: 10 });
      if (p === 'getImageData') return () => ({ data: new Uint8ClampedArray(4) });
      if (p === 'canvas') return canvas;
      return ctxProxy;
    },
    set() { return true; },
    apply() { return ctxProxy; },
  });
  const canvas = { width: 960, height: 540, style: {}, getContext: () => ctxProxy, addEventListener() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540 }), toDataURL: () => '' };
  const store = {};
  const sb = {
    console, Math, Date, JSON, Promise, setTimeout, clearTimeout, setInterval, clearInterval, Uint8ClampedArray, Float32Array, Array, Object, String, Number, parseInt, parseFloat, isFinite, Infinity, NaN,
    innerWidth: 960, innerHeight: 540, devicePixelRatio: 1,
    requestAnimationFrame() {}, performance: { now: () => 0 },
    addEventListener() {}, removeEventListener() {},
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
    navigator: { userAgent: 'node', vibrate() {} },
    screen: { orientation: { lock: () => Promise.resolve() } },
    location: { href: 'http://x/', search: '', hostname: 'x' },
    Image: function () { this.addEventListener = () => {}; },
    document: { getElementById: () => canvas, createElement: () => ({ ...canvas, getContext: () => ctxProxy }), addEventListener() {}, body: { appendChild() {} }, documentElement: {}, hidden: false, fullscreenElement: null, querySelector: () => null, head: { appendChild() {} } },
  };
  sb.window = sb;
  vm.createContext(sb);
  vm.runInContext(js, sb, { filename: file });
  return sb.__t;
}

function mapOf(T, n) {
  T.reset('level', n);
  T.state = T.S.PLAY;
  const seen = new Set(), seq = [];
  for (let f = 0; f < 60 * 400; f++) {
    T.player.inv = 99;
    T.update(1 / 60);
    for (const o of T.obs) {
      if (seen.has(o)) continue;
      seen.add(o);
      const { type, x, gapTop, w, gapMul, ceil, len, gapY, gapH, gap, cy, top, per, ph, L, a, sz } = o;
      seq.push(JSON.stringify({ type, d: Math.round(T.dist), x: Math.round(x), gapTop, w, gapMul, ceil, len, gapY, gapH, gap, cy, top, per, ph, L, a, sz }));
    }
    if (T.state !== T.S.PLAY) break;
  }
  return seq;
}

const [, , oldF, newF, from = '1', to = '60'] = process.argv;
const A = load(oldF), B = load(newF);
let bad = 0, total = 0;
for (let n = +from; n <= +to; n++) {
  const a = mapOf(A, n), b = mapOf(B, n);
  total += a.length;
  let i = 0;
  while (i < Math.min(a.length, b.length) && a[i] === b[i]) i++;
  if (i < a.length || a.length !== b.length) {
    bad++;
    console.log(`nivel ${n}: DIFERA la obstacolul ${i}/${a.length} (nou: ${b.length})`);
    console.log('  vechi:', a[i]); console.log('  nou:  ', b[i]);
  }
}
console.log(`${+to - +from + 1 - bad}/${+to - +from + 1} niveluri identice, ${total} obstacole comparate`);
