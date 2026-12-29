// Teste de comportament pentru: mystery box, boss-i, streak, Gold Rush (headless, fara browser)
const fs = require('fs');
const vm = require('vm');

function load(file, Wd = 960, Hd = 540) {
  const html = fs.readFileSync(file, 'utf8');
  const scripts = [...html.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  let js = scripts.reduce((a, b) => (b.length > a.length ? b : a), '');
  js = js.replace('  // ---------- UPDATE ----------\n', '  window.__ev = s => eval(s);\n  // ---------- UPDATE ----------\n');
  const ctxProxy = new Proxy(function () {}, {
    get(t, p) { if (p === 'measureText') return () => ({ width: 10 }); if (p === 'getImageData') return () => ({ data: new Uint8ClampedArray(4) }); return ctxProxy; },
    set() { return true; }, apply() { return ctxProxy; },
  });
  const canvas = { width: Wd, height: Hd, style: {}, getContext: () => ctxProxy, addEventListener() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: Wd, height: Hd }) };
  const store = {};
  const sb = {
    console, Math, Date, JSON, Promise, setTimeout, clearTimeout, Uint8ClampedArray, Float32Array, Array, Object, String, Number, parseInt, parseFloat, isFinite, Infinity, NaN,
    innerWidth: Wd, innerHeight: Hd, devicePixelRatio: 1, requestAnimationFrame() {}, performance: { now: () => 0 },
    addEventListener() {}, removeEventListener() {},
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem() {} },
    navigator: { userAgent: 'node', vibrate() {} }, screen: { orientation: { lock: () => Promise.resolve() } },
    location: { href: 'http://x/', search: '', hostname: 'x' }, Image: function () { this.addEventListener = () => {}; },
    document: { getElementById: () => canvas, createElement: () => ({ ...canvas, getContext: () => ctxProxy }), addEventListener() {}, body: { appendChild() {} }, documentElement: {}, hidden: false, querySelector: () => null, head: { appendChild() {} } },
  };
  sb.window = sb;
  vm.createContext(sb);
  vm.runInContext(js, sb, { filename: file });
  return sb.__ev;
}

const FILE = process.argv[2];
let fails = 0;
const ok = (cond, msg) => { console.log((cond ? 'OK   ' : 'FAIL ') + msg); if (!cond) fails++; };

// 1) MYSTERY BOX: pe drum doar cutii, nicio putere separata / portal; distributia rezultatelor
{
  const ev = load(FILE);
  ev("reset('endless'); state = S.PLAY;");
  const kinds = {};
  for (let f = 0; f < 60 * 900; f++) {
    ev("player.inv = 99; player.y = TUNE.floorH + 2; gravDir = -1;"); // pe tavan: nu atinge cutiile din mijloc
    ev('update(1/60)');
    for (const k of ev('powerups.map(p => p.kind)')) kinds[k] = (kinds[k] || 0) + 1;
    ev('powerups = []; boss = null;');
  }
  ok(Object.keys(kinds).length === 1 && kinds.mystery > 0, 'pe drum apar doar mystery box: ' + JSON.stringify(kinds));
  ok(ev("typeof portals") === 'undefined', 'portalurile nu mai exista');
  const res = {};
  ev("reset('endless'); state = S.PLAY;");
  for (let i = 0; i < 20000; i++) {
    ev("effect = null; effectT = 0; popMsg = '';");
    ev("openMystery({ x: 100, y: 100 })");
    const name = ev('popMsg').split('  +')[0];
    res[name] = (res[name] || 0) + 1;
  }
  const names = Object.keys(res);
  ok(names.length === 14, 'cutia da 14 rezultate diferite: ' + names.join(', '));
  const bad = ['HYPER SPEED!', '2X GRAVITY!', 'TURBO!', 'UPSIDE DOWN!', 'MIRRORED!', 'LOW GRAVITY!', 'BLACKOUT!'];
  const badN = bad.reduce((a, k) => a + (res[k] || 0), 0);
  ok(Math.abs(badN / 20000 - 1 / 3) < 0.02, 'blesteme ~1/3: ' + (badN / 200).toFixed(1) + '%');
  for (const k of ['turbo', 'rotate', 'mirror', 'lowgrav']) {
    ev("effect = null;");
    let got = false;
    for (let i = 0; i < 400 && !got; i++) { ev("openMystery({ x: 1, y: 1 })"); got = ev('effect') === k; }
    ok(got && ev('effectT') > 0 && ev('effectName()').length > 0, `blestemul ${k} se activeaza (${ev('effectName()')}, ${ev('effectT')} s)`);
  }
}

// 2) BOSS-I: ordine la intamplare, fara acelasi de 2 ori la rand, doar atacurile lor
{
  const ev = load(FILE);
  const seq = [];
  for (let i = 0; i < 400; i++) seq.push(ev('BOSSES[nextBossIdx()].id'));
  let rep = 0; for (let i = 1; i < seq.length; i++) if (seq[i] === seq[i - 1]) rep++;
  ok(rep === 0, 'niciun boss de 2 ori la rand (400 alegeri)');
  const firsts = new Set();
  for (let r = 0; r < 40; r++) { const e2 = load(FILE); firsts.add(e2('BOSSES[nextBossIdx()].id')); }
  ok(firsts.size >= 3, 'primul boss difera de la o pornire la alta: ' + [...firsts].join(', '));
  const counts = {}; for (const s of seq) counts[s] = (counts[s] || 0) + 1;
  ok(Object.values(counts).every(c => c === 100), 'toti 4 apar la fel de des: ' + JSON.stringify(counts));
  let foreign = 0, picks = 0;
  for (let i = 0; i < 4; i++) {
    ev(`reset('endless'); state = S.PLAY; startBoss(15, ${i}); boss.rage = true;`);
    for (let k = 0; k < 500; k++) { const a = ev('pickBossAtk(boss)'); picks++; if (!ev('boss.def.atks').includes(a)) foreign++; ev(`boss.last = ${JSON.stringify(a)}`); }
  }
  ok(foreign === 0, `in ENRAGED doar atacurile proprii (${picks} alegeri, ${foreign} straine)`);
  ok(!/BOSS_BORROW/.test(fs.readFileSync(FILE, 'utf8')), 'BOSS_BORROW scos');
  // endless: boss-ii vin la rand din sac
  ev("reset('endless'); state = S.PLAY;");
  const met = [];
  for (let f = 0; f < 60 * 60 * 8 && met.length < 6; f++) {
    ev('player.inv = 99;'); ev('update(1/60)');
    const id = ev('boss ? boss.def.id : null');
    if (id && met[met.length - 1] !== id) met.push(id);
    if (id) ev('if (boss.t > 1) bossDefeated();');
  }
  ok(met.length >= 4, 'endless: boss-ii intalniti la rand: ' + met.join(' -> '));
}

// 3) STREAK
{
  const ev = load(FILE);
  ev("reset('endless'); state = S.PLAY; obstacles = []; coins = []; powerups = []; spawnTimer = 999; boxTimer = 999;");
  ev("player.y = H - TUNE.floorH - TUNE.playerSize; gravDir = 1; player.inv = 99;");
  ev("for (let i = 0; i < 12; i++) coins.push({ x: player.x + 200 + i * 42, y: H - TUNE.floorH - 22, taken: false, rare: false });");
  const c0 = ev('coinCount');
  for (let f = 0; f < 120; f++) { ev('spawnTimer = 999; boxTimer = 999; update(1/60)'); }
  ok(ev('streak') === 12, 'streak creste cu fiecare banut luat: ' + ev('streak'));
  ok(ev('coinCount') - c0 === 12 + 5, 'la 10 la rand: +5 banuti bonus (' + (ev('coinCount') - c0) + ' total)');
  ev("coins.push({ x: player.x + 200, y: TUNE.floorH + 22, taken: false, rare: true });");
  for (let f = 0; f < 60; f++) ev('spawnTimer = 999; boxTimer = 999; update(1/60)');
  ok(ev('streak') === 12, 'un diamant ratat NU strica streak-ul');
  ev("coins.push({ x: player.x + 200, y: TUNE.floorH + 22, taken: false, rare: false });");
  for (let f = 0; f < 60; f++) ev('spawnTimer = 999; boxTimer = 999; update(1/60)');
  ok(ev('streak') === 0 && ev('streakLostT') > 0, 'un banut ratat reseteaza streak-ul (STREAK LOST)');
  // nicaieri doi banuti unul deasupra altuia (sus + jos pe acelasi x): 4000 de spawn-uri la viteze diferite
  let stacked = 0, total = 0;
  for (const spd of [420, 760, 1080]) {
    ev(`reset('endless'); state = S.PLAY; dist = 5000; speed = ${spd};`);
    for (let i = 0; i < 1400; i++) {
      ev('obstacles = []; coins = []; spawn();');
      const cs = ev('coins.filter(c => !c.rare).map(c => [c.x, c.y])');
      total += cs.length;
      for (let a = 0; a < cs.length; a++) for (let b = a + 1; b < cs.length; b++)
        if (Math.abs(cs[a][0] - cs[b][0]) < 30 && Math.abs(cs[a][1] - cs[b][1]) > 60) stacked++;
    }
  }
  ok(total > 1000 && stacked === 0, `niciun banut deasupra altuia (${total} banuti, ${stacked} suprapusi)`);
  // tunelul din culoar: sirul vine pe suprafata pe care alergi, si ii iei pe toti
  for (const top of [true, false]) {
    ev("reset('endless'); state = S.PLAY; obstacles = []; coins = []; powerups = []; spawnTimer = 999; boxTimer = 999; speed = 500;");
    ev(`{ const playH = H - 2 * TUNE.floorH, gapH = Math.min(205, playH - 80), gapY = TUNE.floorH + (playH - gapH) / 2;
          const px = player.x + TUNE.playerSize / 2 - 40;
          const slab = { type: 'slab', x: px, len: 320, gapY, gapH }; obstacles.push(slab);
          for (let i = 0; i < 5; i++) coins.push({ x: px + 94 + i * 60, y: ${top} ? gapY + gapH - 22 : gapY + 22, taken: false, rare: false, slab });
          gravDir = ${top} ? -1 : 1; player.y = ${top} ? gapY : gapY + gapH - TUNE.playerSize; player.vy = 0; player.grounded = true; player.inv = 99; streak = 0; }`);
    for (let f = 0; f < 90; f++) ev('spawnTimer = 999; boxTimer = 999; player.inv = 99; update(1/60)');
    ok(ev('streak') === 5, `tunel, alergi pe ${top ? 'tavanul' : 'podeaua'} lui: sirul vine la tine, ${ev('streak')}/5 luati`);
  }
  ok(!/combo/i.test(fs.readFileSync(FILE, 'utf8').replace(/<script[\s\S]*?<\/script>/g, m => m)), 'combo scos complet');
}

// 4) GOLD RUSH: un bot care urmareste banutii ii poate lua pe toti (normal / LOW GRAVITY / 2X GRAVITY, telefon + PC)
for (const [Wd, Hd] of [[844, 390], [1280, 768]]) {
  for (const eff of [null, 'lowgrav', 'grav2', 'turbo']) {
    for (const spd of [420, 760, 1080]) {
      const ev = load(FILE, Wd, Hd);
      ev("reset('endless'); state = S.PLAY;");
      // cateva obstacole pe ecran la inceput, ca in joc
      ev(`speed = ${spd}; for (let i = 0; i < 4; i++) spawn(); for (const o of obstacles) o.x -= W * 0.3;`);
      ev(`effect = ${JSON.stringify(eff)}; effectT = ${eff ? 99 : 0}; applyPower('gold'); goldRushT = 6;`);
      let spawned = 0, taken = 0;
      const seen = new WeakSet(), gold = [];
      for (const c of ev('coins')) { seen.add(c); c.old = true; } // banutii obstacolelor de la inceput nu sunt din Gold Rush
      for (let f = 0; f < 60 * 9; f++) {
        ev(`player.inv = 99; speed = ${spd}; if (${eff ? 1 : 0}) effectT = 99;`);
        // bot: tinta = urmatorul banut neluat din fata; daca e pe cealalta sina -> flip (o singura data)
        ev(`{ const px = player.x + TUNE.playerSize / 2;
              const nxt = coins.filter(c => !c.taken && !c.old && c.x > px - 30).sort((a, b) => a.x - b.x)[0];
              if (nxt && player.grounded) {
                const wantTop = nxt.y < H / 2, onTop = gravDir < 0;
                if (wantTop !== onTop) doFlip();
              } }`);
        ev('update(1/60)');
        const cs = ev('coins');
        for (const c of cs) if (!seen.has(c)) { seen.add(c); if (c.gold) { spawned++; gold.push(c); } else c.old = true; }
        if (ev('goldRushT') <= 0 && ev('coins.length') === 0) break;
      }
      taken = gold.filter(c => c.taken).length;
      const missed = gold.filter(c => !c.taken).map(c => Math.round(c.y) + (c.missed ? 'm' : '')).slice(0, 6);
      ok(spawned > 0 && taken === spawned, `Gold Rush ${Wd}x${Hd} ${eff || 'normal'} viteza ${spd}: ${taken}/${spawned} banuti luati${missed.length ? ' ratati: ' + missed.join(' ') : ''}`);
    }
  }
}


// 5) LAG: la 20 de cadre/s jocul nu mai merge cu incetinitorul (2 s de joc = 2 s, ca la 60 cadre/s)
{
  const run = fps => {
    const ev = load(FILE);
    ev("reset('endless'); state = S.PLAY; last = 0;");
    let t = 0;
    for (let i = 0; i < 2 * fps; i++) { t += 1000 / fps; ev(`player.inv = 99; loop(${t})`); }
    return ev('dist');
  };
  const d60 = run(60), d20 = run(20), d10 = run(10);
  ok(Math.abs(d20 / d60 - 1) < 0.03, `20 cadre/s: ${Math.round(d20)} px vs ${Math.round(d60)} px la 60 (${(d20 / d60 * 100).toFixed(1)}%)`);
  ok(Math.abs(d10 / d60 - 1) < 0.03, `10 cadre/s: ${(d10 / d60 * 100).toFixed(1)}% din viteza normala`);
}


// 6) DIAMANTUL RAR: 5 banuti (10 cu 2X COINS), cu un „+5” care urca; bonusul nu intra la stele
{
  const ev = load(FILE);
  for (const dbl of [false, true]) {
    ev("reset('endless'); state = S.PLAY; obstacles = []; coins = []; powerups = []; spawnTimer = 999; boxTimer = 999;");
    ev(`player.y = H - TUNE.floorH - TUNE.playerSize; gravDir = 1; player.inv = 99; doubleT = ${dbl ? 99 : 0};`);
    ev("coins.push({ x: player.x + 120, y: H - TUNE.floorH - 22, taken: false, rare: true });");
    const c0 = ev('coinCount'), e0 = ev('extraCoins');
    let txt = null;
    for (let f = 0; f < 40; f++) { ev('spawnTimer = 999; boxTimer = 999; update(1/60)'); if (!txt && ev('floats.length')) txt = ev('floats[0].txt'); }
    const want = dbl ? 10 : 5;
    ok(ev('coinCount') - c0 === want && ev('coinCount') - c0 - (ev('extraCoins') - e0) === 1 && txt === '+' + want + ' \u{1F7E1}',
      `diamant${dbl ? ' cu 2X COINS' : ''}: +${ev('coinCount') - c0} banuti (la stele conteaza 1), text „${txt}”`);
  }
}

console.log(fails ? `\n${fails} ESECURI` : '\nTOATE TESTELE OK');
process.exit(fails ? 1 : 0);
