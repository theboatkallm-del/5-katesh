// Teston motorin e Pesëkatëshit: luan shumë lojëra të plota me kompjuterë dhe kontrollon rregullat.
import assert from 'node:assert/strict';
import { Room, TIMES } from '../server/room.js';
import * as R from '../shared/rules.js';

for (const k of Object.keys(TIMES)) TIMES[k] = 0;
// Në Windows setTimeout(0) zgjat ~15 ms; në test e zëvendësojmë me setImmediate.
const realSet = globalThis.setTimeout, realClear = globalThis.clearTimeout;
globalThis.setTimeout = (fn, ms, ...a) => ms ? realSet(fn, ms, ...a) : { imm: setImmediate(fn, ...a) };
globalThis.clearTimeout = t => t && t.imm ? clearImmediate(t.imm) : realClear(t);

// ---- Kontrolle të rregullave ----
assert.equal(R.pts('S13'), -16);
assert.equal(R.pts('H12'), -6);
assert.equal(R.pts('C12'), -4);
assert.equal(R.pts('H3'), -2);
assert.equal(R.pts('C14'), 0);
assert.equal(R.deck().reduce((a, c) => a + R.pts(c), 0) + 26, -32, 'totali i Minuseve duhet −32');
assert.equal(R.trickWinner([{ p: 0, id: 'C8' }, { p: 1, id: 'C13' }, { p: 2, id: 'S13' }, { p: 3, id: 'C3' }]), 1);
assert.deepEqual(R.legalMinus(['C2', 'H5', 'C9'], [{ p: 0, id: 'C8' }]), ['C2', 'C9']);
assert.deepEqual(R.legalMinus(['D2', 'H5'], [{ p: 0, id: 'C8' }]), ['D2', 'H5']);
const t = R.emptyTable();
assert.deepEqual(R.legalShtata(['H7', 'H8', 'C7', 'S14'], t), ['H7', 'C7']);
R.applyShtata(t, 'H7');
assert.deepEqual(R.legalShtata(['H8', 'H6', 'H9'], t), ['H8', 'H6']);
R.applyShtata(t, 'H6'); R.applyShtata(t, 'H5'); R.applyShtata(t, 'H4'); R.applyShtata(t, 'H3'); R.applyShtata(t, 'H2');
assert.deepEqual(R.legalShtata(['H14', 'H13'], t), ['H14'], 'asi vjen pas 2-shit te Shtatat');

// ---- Lojëra të plota ----
function playGame(seed, mode) {
  return new Promise((resolve, reject) => {
    const room = new Room('T' + seed, () => {});
    room.mode = mode;
    let checks = 0;
    const orig = room.after.bind(room);
    room.after = () => {
      const g = room.g;
      try {
        const all = [...g.hands.flat(), ...(g.trick || []).map(x => x.id)];
        assert.equal(new Set(all).size, all.length, 'letër e dyfishtë');
        if (g.sub === 'minus') assert.equal(all.length + g.played.length, 52, 'numri i letrave te Minuset');
        if (g.sub === 'shtata' && g.table) {
          const onTable = Object.values(g.table).reduce((a, x) => a + (x ? x.hi - x.lo + 1 : 0), 0);
          assert.equal(all.length + onTable, 52, 'numri i letrave te Shtatat');
          if (g.phase === 'play' || g.phase === 'give') assert.ok(!g.finished.includes(g.turn), 'radha te lojtar që ka mbaruar');
        }
        if (g.res && g.phase !== 'play') {
          const sum = g.res.pts.reduce((a, b) => a + b, 0);
          assert.equal(sum, g.res.sub === 'minus' ? -32 : 60, 'totali i raundit');
        }
        checks++;
      } catch (e) { return reject(e); }
      orig();
      if (g.phase === 'subEnd') setImmediate(() => room.action({ seat: 0 }, { t: 'next' }));
      if (g.phase === 'over') resolve({ g, checks });
    };
    room.start();
  });
}

let moves = 0, games = 0, checks = 0, maxMoves = 0;
for (const mode of ['solo', 'team']) {
  for (let i = 0; i < 20; i++) {
    const { g, checks: c } = await playGame(i, mode);
    assert.equal(g.kat, 5);
    assert.equal(g.history.length, 5);
    assert.equal(g.totals.reduce((a, b) => a + b, 0), 5 * (-32 + 60));
    checks += c; games++;
  }
}
console.log(`OK: ${games} lojëra të plota (20 individuale, 20 me ortak), ${checks} kontrolle.`);
process.exit(0);
