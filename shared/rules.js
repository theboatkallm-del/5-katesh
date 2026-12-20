// Rregullat e Pesëkatëshit: Minuset (Derri) dhe Shtatat.
// Përdoren njësoj nga serveri (për të kontrolluar çdo hedhje) dhe nga faqja (për të treguar çfarë lejohet).
// Letrat janë id tekstuale: 'S13' = K maç, 'H12' = Q kupë, 'C14' = A spathi. Rangu 2..14 (A = 14).

export const SU = { S: '♠', H: '♥', C: '♣', D: '♦' };
export const SO = 'SHCD';            // rendi i luleve në dorë (ngjyrat alternohen)
export const SUITS = ['S', 'H', 'C', 'D'];

export const suit = id => id[0];
export const rank = id => +id.slice(1);
export const lbl = r => r <= 10 ? String(r) : ({ 11: 'J', 12: 'Q', 13: 'K', 14: 'A' })[r];
export const ctext = id => lbl(rank(id)) + SU[id[0]];
export const sortH = h => h.sort((a, b) => SO.indexOf(a[0]) - SO.indexOf(b[0]) || rank(a) - rank(b));

export function deck() {
  const d = [];
  for (const s of SUITS) for (let r = 2; r <= 14; r++) d.push(s + r);
  return d;
}
export function shuffle(a, rnd = Math.random) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export const KATE = 5;                       // 5 kate: secili ka Minuse + Shtata
export const SHTATA_PTS = [32, 16, 8, 4];    // pikët e Shtatave sipas radhës së mbarimit
export const partnerOf = p => (p + 2) % 4;   // me ortak: 0 me 2, 1 me 3
export const teamOf = p => p % 2;

// ======================= MINUSET =======================

// Pikët e një letre të marrë: derri −16, çdo çupë −4, çdo kupë −2 (Q♥ = −6).
export const pts = id => (id === 'S13' ? -16 : 0) + (rank(id) === 12 ? -4 : 0) + (id[0] === 'H' ? -2 : 0);

// Letrat që lejohen: duhet ndjekur lulja e hapur nëse e ke.
export function legalMinus(hand, trick) {
  if (!trick.length) return hand.slice();
  const ls = trick[0].id[0];
  const f = hand.filter(c => c[0] === ls);
  return f.length ? f : hand.slice();
}

// Kush e merr dorën: letra më e madhe e lules së hapur.
export function trickWinner(trick) {
  const ls = trick[0].id[0];
  let w = trick[0];
  for (const t of trick) if (t.id[0] === ls && rank(t.id) > rank(w.id)) w = t;
  return w.p;
}

// Pikët e Minuseve për një lojtar: +2 për çdo dorë dhe minuset e letrave të marra.
export const minusScore = (taken, tricks) => tricks * 2 + taken.reduce((a, c) => a + pts(c), 0);

// Sa rrezik ka mbajtja e një letre në dorë (sa më i lartë, aq më mirë të shitet).
function danger(c, k, seen) {
  const s = c[0], r = rank(c);
  let d = 0;
  if (c === 'S13') d += seen.has('S14') ? 11 : k.hand.includes('S14') ? 10 : 8;
  if (c === 'S14' && !seen.has('S13') && !k.hand.includes('S13')) d += 4;
  if (r === 12) d += s === 'H' ? 3.5 : 2.5;
  if (s === 'H') d += 1 + Math.max(0, r - 8) * 0.3;
  if (r > 9) d += (r - 9) * 0.5;
  // Letër e lartë që s'ka më asnjë më të madhe jashtë: rrezikon të marrë dorë.
  const higherOut = deckSuit(s).filter(x => rank(x) > r && !seen.has(x)).length;
  if (r >= 10 && higherOut === 0) d += 1.5;
  // Boshatisja e lules: letra e fundit e një luleje jep liri.
  const mineInSuit = k.hand.filter(x => x[0] === s).length;
  if (mineInSuit === 1) d += 1.5; else if (mineInSuit === 2) d += 0.5;
  return d;
}
const deckSuit = s => Array.from({ length: 13 }, (_, i) => s + (i + 2));

// Lojtari kompjuter te Minuset. k = { hand, trick, played, voids, me, team }
// played: letrat e dala në duart e mbyllura; voids[p]: lulet që lojtari p s'i ka më.
export function botMinus(k) {
  const legal = legalMinus(k.hand, k.trick);
  if (legal.length === 1) return legal[0];
  const seen = new Set([...k.played, ...k.trick.map(t => t.id), ...k.hand]);
  const pos = k.trick.length;
  const later = [1, 2, 3].slice(0, 3 - pos).map(i => (k.me + i) % 4);
  const ls = pos ? k.trick[0].id[0] : null;
  const winNow = pos ? k.trick.find(t => t.p === trickWinner(k.trick)) : null;
  const trickPts = k.trick.reduce((a, t) => a + pts(t.id), 0);
  const partner = k.team ? partnerOf(k.me) : -1;
  const isFriend = q => q === k.me || q === partner;

  let best = legal[0], bs = -Infinity;
  for (const c of legal) {
    const s = c[0], r = rank(c), lead = ls || s;
    const following = s === lead;
    let pMe = 0, pFriend = 0;
    if (following && (!winNow || r > rank(winNow.id))) {
      const higher = deckSuit(lead).filter(x => rank(x) > r && !seen.has(x));
      const canCover = later.filter(q => !k.voids[q].includes(lead));
      if (!higher.length || !canCover.length) pMe = 1;
      else {
        const penaltyIn = trickPts + pts(c);
        // Kur dora ka minuse, kundërshtarët shmangen dhe nuk e mbulojnë letrën.
        const enemiesAfter = canCover.filter(q => !isFriend(q)).length;
        if (penaltyIn <= -4 && enemiesAfter) pMe = 0.85;
        else pMe = Math.pow(1 - 0.6 * canCover.length / 3, Math.min(higher.length, 4));
      }
    } else if (winNow && isFriend(winNow.p) && winNow.p !== k.me) {
      // Ortaku po e merr dorën: mos i shit minus.
      const higher = deckSuit(ls).filter(x => rank(x) > rank(winNow.id) && !seen.has(x));
      const canCover = later.filter(q => !k.voids[q].includes(ls));
      pFriend = !higher.length || !canCover.length ? 1 : 0.55;
    }
    const dumpsLater = later.filter(q => k.voids[q].includes(lead) && !isFriend(q)).length;
    const takeVal = 2 + trickPts + pts(c) - dumpsLater * 3 - (later.length - dumpsLater) * 0.5;
    let sc = pMe * takeVal + danger(c, k, seen);
    if (pFriend) sc += pFriend * pts(c) * 1.2;
    // Shtyp pak letrat që nuk ndjekin lulen kur s'kanë minus: ruaji për më vonë si "shitje".
    if (sc > bs) { bs = sc; best = c; }
  }
  return best;
}

// ======================= SHTATAT =======================

// Te Shtatat asi është në skajin e poshtëm: A=1, 2..13 (K).
export const sv = id => { const r = rank(id); return r === 14 ? 1 : r; };
export const svId = (s, v) => s + (v === 1 ? 14 : v);

// table[s] = null (lulja s'është hapur) ose { lo, hi }.
export const emptyTable = () => ({ S: null, H: null, C: null, D: null });

export function legalShtata(hand, table) {
  return hand.filter(c => {
    const t = table[c[0]], v = sv(c);
    return t ? (v === t.lo - 1 || v === t.hi + 1) : v === 7;
  });
}
export function applyShtata(table, id) {
  const s = id[0], v = sv(id), t = table[s];
  if (!t) table[s] = { lo: 7, hi: 7 };
  else if (v === t.lo - 1) t.lo = v;
  else t.hi = v;
}

// Letrat përtej një letre në drejtimin që ajo hap (ato që mbeten të bllokuara pa të).
function beyond(c, table) {
  const s = c[0], v = sv(c), t = table[s], out = [];
  if (!t) { for (let x = 6; x >= 1; x--) out.push(svId(s, x)); for (let x = 8; x <= 13; x++) out.push(svId(s, x)); }
  else if (v < 7) for (let x = v - 1; x >= 1; x--) out.push(svId(s, x));
  else for (let x = v + 1; x <= 13; x++) out.push(svId(s, x));
  return out;
}
// Zinxhiri: sa letra të mia vijnë menjëherë pas kësaj, pa ndërprerje.
function chain(c, table, mine) {
  const s = c[0], v = sv(c), t = table[s];
  const run = dir => { let n = 0; for (let x = v + dir; x >= 1 && x <= 13 && mine.has(svId(s, x)); x += dir) n++; return n; };
  if (!t) return run(1) + run(-1);
  return v < 7 ? run(-1) : run(1);
}

// Lojtari kompjuter te Shtatat. k = { hand, table, me, team, counts }
export function botShtata(k) {
  const legal = legalShtata(k.hand, k.table);
  if (legal.length <= 1) return legal[0] ?? null;
  const mine = new Set(k.hand);
  const partner = k.team ? partnerOf(k.me) : -1;
  const enemies = [0, 1, 2, 3].filter(q => q !== k.me && q !== partner);
  const close = enemies.some(q => k.counts[q] > 0 && k.counts[q] <= 2);
  const friendClose = partner >= 0 && k.counts[partner] > 0 && k.counts[partner] <= 2;
  let best = legal[0], bs = -Infinity;
  for (const c of legal) {
    const b = beyond(c, k.table);
    const myB = b.filter(x => mine.has(x)).length, theirB = b.length - myB;
    // Letrat e tua pas kësaj çlirohen; ato të të tjerëve gjithashtu.
    let blockW = close ? 1.6 : 0.8;
    if (k.team) blockW *= friendClose ? 0.2 : 0.67;   // disa nga letrat e bllokuara janë të ortakut
    let sc = myB * 2 + chain(c, k.table, mine) * 1.5 - theirB * blockW;
    if (sv(c) === 7 && myB === 0) sc -= 2;            // mos hap shtatën vetëm sepse mundesh
    if (sc > bs) { bs = sc; best = c; }
  }
  return best;
}

// Kur lojtari pas teje s'ka letër, ti zgjedh cilën t'i japësh. k = { hand, table, me, to, team }
export function botGive(k) {
  const mine = new Set(k.hand);
  const friend = k.team && k.to === partnerOf(k.me);
  const dist = c => {
    const t = k.table[c[0]], v = sv(c);
    if (!t) return Math.abs(v - 7);
    return v < t.lo ? t.lo - 1 - v : v - (t.hi + 1);
  };
  let best = k.hand[0], bs = -Infinity;
  for (const c of k.hand) {
    const d = dist(c);
    let sc;
    if (friend) sc = -d * 2;                          // ortakut jepi letrën që luhet më shpejt
    else {
      sc = d * 2;                                     // kundërshtarit jepi letrën më larg tavolinës
      if (d === 0) {
        const b = beyond(c, k.table);
        sc -= 4 + b.filter(x => !mine.has(x)).length;   // mos jep letër që zhbllokon të tjerët
      }
      sc -= chain(c, k.table, mine) * 0.5;
    }
    if (sc > bs) { bs = sc; best = c; }
  }
  return best;
}
