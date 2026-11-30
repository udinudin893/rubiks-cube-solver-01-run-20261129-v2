// Rubik's Cube solver — my own two-phase (Kociemba-style) search, written fresh
// in this session from the algorithm and the kit's subject spec (the 54-facelet
// string and the 18 moves). No code is copied from any existing solver.
//
// How it works:
//   * The cube is kept as cubies (corner/edge permutation + orientation).
//   * Phase 1 drives the cube into the subgroup H (all cubies oriented, the four
//     middle-slice edges in the middle slice), tracked by three coordinates:
//     corner twist (2187), edge flip (2048) and middle-slice positions (495),
//     with exact pruning tables built by breadth-first search — including the
//     combined (twist, slice), (flip, slice) and (twist, flip) tables, which
//     are much tighter than the three separate ones.
//   * Phase 2 solves inside H using only U, D, U2, D2, R2, L2, F2, B2, tracked by
//     corner permutation (40320), U/D-edge permutation (40320) and middle-edge
//     permutation (24), again with exact pruning tables.
//   * Iterative deepening on the total length finds the shortest solution the
//     node budget reaches. The search is budgeted by node count only (never by
//     the wall clock), so two executions write identical bytes.
//   * Consecutive moves never repeat a face (X followed by X is just X2, a single
//     move), and of two commuting opposite-face moves only the canonical order
//     is tried (U before D, R before L, F before B); every solution has an equal
//     canonical form, so nothing is lost.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// ---------------------------------------------------------------- cube model
// The six basic quarter turns, as the kit's subject spec defines them:
// corners URF UFL ULB UBR DFR DLF DBL DRB; edges UR UF UL UB DR DF DL DB FR FL BL BR.
const FACES = 'URFDLB';
const BASIC = [
  { cp: [3, 0, 1, 2, 4, 5, 6, 7], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [3, 0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [4, 1, 2, 0, 7, 5, 6, 3], co: [2, 0, 0, 1, 1, 0, 0, 2], ep: [8, 1, 2, 3, 11, 5, 6, 7, 4, 9, 10, 0], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [1, 5, 2, 3, 0, 4, 6, 7], co: [1, 2, 0, 0, 2, 1, 0, 0], ep: [0, 9, 2, 3, 4, 8, 6, 7, 1, 5, 10, 11], eo: [0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0] },
  { cp: [0, 1, 2, 3, 5, 6, 7, 4], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [0, 1, 2, 3, 5, 6, 7, 4, 8, 9, 10, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [0, 2, 6, 3, 4, 1, 5, 7], co: [0, 1, 2, 0, 0, 2, 1, 0], ep: [0, 1, 10, 3, 4, 5, 9, 7, 8, 2, 6, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [0, 1, 3, 7, 4, 5, 2, 6], co: [0, 0, 1, 2, 0, 0, 2, 1], ep: [0, 1, 2, 11, 4, 5, 6, 10, 8, 9, 3, 7], eo: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1] },
];

// A move is { cp, co, ep, eo } meaning: newCp[to] = oldCp[cp[to]],
// newCo[to] = (oldCo[cp[to]] + co[to]) % 3, and the same for edges mod 2.
// Compose two moves (apply a, then b) under that convention.
function compose(a, b) {
  const cp = new Array(8);
  const co = new Array(8);
  const ep = new Array(12);
  const eo = new Array(12);
  for (let to = 0; to < 8; to++) {
    cp[to] = a.cp[b.cp[to]];
    co[to] = (a.co[b.cp[to]] + b.co[to]) % 3;
  }
  for (let to = 0; to < 12; to++) {
    ep[to] = a.ep[b.ep[to]];
    eo[to] = (a.eo[b.ep[to]] + b.eo[to]) % 2;
  }
  return { cp, co, ep, eo };
}

// The 18 moves: move number m = face * 3 + power (0 quarter, 1 half, 2 counter).
const MOVES = [];
for (let f = 0; f < 6; f++) {
  let m = BASIC[f];
  MOVES.push(m);
  m = compose(m, BASIC[f]);
  MOVES.push(m);
  m = compose(m, BASIC[f]);
  MOVES.push(m);
}
const MOVE_NAME = (m) => FACES[(m / 3) | 0] + ['', '2', "'"][m % 3];
// Phase-2 moves only: U, U2, U', D, D2, D', R2, L2, F2, B2.
const P2 = [0, 1, 2, 9, 10, 11, 4, 13, 7, 16];

// Facelet tables for the 54-letter string (Kociemba order U, R, F, D, L, B).
const f = (face, n) => 9 * FACES.indexOf(face) + n - 1;
const CORNER_FACELET = [
  [f('U', 9), f('R', 1), f('F', 3)], [f('U', 7), f('F', 1), f('L', 3)],
  [f('U', 1), f('L', 1), f('B', 3)], [f('U', 3), f('B', 1), f('R', 3)],
  [f('D', 3), f('F', 9), f('R', 7)], [f('D', 1), f('L', 9), f('F', 7)],
  [f('D', 7), f('B', 9), f('L', 7)], [f('D', 9), f('R', 9), f('B', 7)],
];
const EDGE_FACELET = [
  [f('U', 6), f('R', 2)], [f('U', 8), f('F', 2)], [f('U', 4), f('L', 2)], [f('U', 2), f('B', 2)],
  [f('D', 6), f('R', 8)], [f('D', 2), f('F', 8)], [f('D', 4), f('L', 8)], [f('D', 8), f('B', 8)],
  [f('F', 6), f('R', 4)], [f('F', 4), f('L', 6)], [f('B', 6), f('L', 4)], [f('B', 4), f('R', 6)],
];
const CORNER_COLOR = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const EDGE_COLOR = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];

function fromFacelets(s) {
  if (typeof s !== 'string' || !/^[URFDLB]{54}$/.test(s)) return null;
  for (let i = 0; i < 6; i++) if (s[9 * i + 4] !== FACES[i]) return null;
  const cp = new Array(8);
  const co = new Array(8);
  const ep = new Array(12);
  const eo = new Array(12);
  const seenC = new Set();
  for (let i = 0; i < 8; i++) {
    let ori = 0;
    while (ori < 3 && s[CORNER_FACELET[i][ori]] !== 'U' && s[CORNER_FACELET[i][ori]] !== 'D') ori++;
    if (ori === 3) return null;
    const col1 = s[CORNER_FACELET[i][(ori + 1) % 3]];
    const col2 = s[CORNER_FACELET[i][(ori + 2) % 3]];
    const j = CORNER_COLOR.findIndex((cc) => cc[0] === s[CORNER_FACELET[i][ori]] && cc[1] === col1 && cc[2] === col2);
    if (j < 0 || seenC.has(j)) return null;
    seenC.add(j);
    cp[i] = j;
    co[i] = ori;
  }
  const seenE = new Set();
  for (let i = 0; i < 12; i++) {
    const a = s[EDGE_FACELET[i][0]];
    const b = s[EDGE_FACELET[i][1]];
    let j = EDGE_COLOR.findIndex((ec) => ec[0] === a && ec[1] === b);
    let o = 0;
    if (j < 0) {
      j = EDGE_COLOR.findIndex((ec) => ec[0] === b && ec[1] === a);
      o = 1;
    }
    if (j < 0 || seenE.has(j)) return null;
    seenE.add(j);
    ep[i] = j;
    eo[i] = o;
  }
  return { cp, co, ep, eo };
}

// Apply a move to a cubie state (returns a fresh state).
function applyMove(st, m) {
  const mv = MOVES[m];
  const cp = new Array(8);
  const co = new Array(8);
  const ep = new Array(12);
  const eo = new Array(12);
  for (let to = 0; to < 8; to++) {
    cp[to] = st.cp[mv.cp[to]];
    co[to] = (st.co[mv.cp[to]] + mv.co[to]) % 3;
  }
  for (let to = 0; to < 12; to++) {
    ep[to] = st.ep[mv.ep[to]];
    eo[to] = (st.eo[mv.ep[to]] + mv.eo[to]) % 2;
  }
  return { cp, co, ep, eo };
}

// ---------------------------------------------------------------- coordinates
const FACT = [1, 1, 2, 6, 24, 120, 720, 5040, 40320];
const COMB = [];
for (let n = 0; n <= 12; n++) {
  COMB.push(new Array(13).fill(0));
  COMB[n][0] = 1;
  for (let k = 1; k <= n; k++) COMB[n][k] = COMB[n - 1][k - 1] + COMB[n - 1][k];
}
const C = (n, k) => (k < 0 || k > n || n < 0 ? 0 : COMB[n][k]);

// Lehmer rank of a permutation of 0..n-1.
function lehmerRank(p) {
  const n = p.length;
  let rank = 0;
  for (let i = 0; i < n; i++) {
    let c = 0;
    for (let j = i + 1; j < n; j++) if (p[j] < p[i]) c++;
    rank += c * FACT[n - 1 - i];
  }
  return rank;
}
function lehmerUnrank(rank, n) {
  const avail = [];
  for (let i = 0; i < n; i++) avail.push(i);
  const p = new Array(n);
  for (let i = 0; i < n; i++) {
    const fac = FACT[n - 1 - i];
    const d = (rank / fac) | 0;
    rank %= fac;
    p[i] = avail.splice(d, 1)[0];
  }
  return p;
}

// Corner twist: base-3 of co[0..6] (co[7] is forced by the sum).
function twistOf(co) {
  let t = 0;
  for (let i = 0; i < 7; i++) t = t * 3 + co[i];
  return t;
}
function twistToCo(t) {
  const co = new Array(8);
  let sum = 0;
  for (let i = 6; i >= 0; i--) {
    co[i] = t % 3;
    t = (t / 3) | 0;
    sum += co[i];
  }
  co[7] = (3 - (sum % 3)) % 3;
  return co;
}
// Edge flip: base-2 of eo[0..10] (eo[11] is forced by parity).
function flipOf(eo) {
  let t = 0;
  for (let i = 0; i < 11; i++) t = t * 2 + eo[i];
  return t;
}
function flipToEo(t) {
  const eo = new Array(12);
  let sum = 0;
  for (let i = 10; i >= 0; i--) {
    eo[i] = t % 2;
    t = (t / 2) | 0;
    sum += eo[i];
  }
  eo[11] = sum % 2;
  return eo;
}
// Middle-slice positions: rank of the 4 positions holding edges FR, FL, BL, BR.
function sliceOf(ep) {
  const pos = [];
  for (let i = 0; i < 12; i++) if (ep[i] >= 8) pos.push(i);
  return C(pos[0], 1) + C(pos[1], 2) + C(pos[2], 3) + C(pos[3], 4);
}
function sliceToPos(s) {
  const pos = new Array(4);
  for (let k = 4; k >= 1; k--) {
    let c = k - 1;
    while (C(c + 1, k) <= s) c++;
    pos[k - 1] = c;
    s -= C(c, k);
  }
  return pos;
}
// Corner permutation rank, U/D-edge permutation rank, middle-edge permutation rank.
function cpOf(cp) {
  return lehmerRank(cp);
}
function ep8Of(ep) {
  const vals = [];
  for (let i = 0; i < 12; i++) if (ep[i] < 8) vals.push(ep[i]);
  return lehmerRank(vals);
}
function spOf(ep) {
  const vals = [];
  for (let i = 0; i < 12; i++) if (ep[i] >= 8) vals.push(ep[i] - 8);
  return lehmerRank(vals);
}

// The solved slice coordinate: the middle edges sit at positions 8, 9, 10, 11,
// whose combinadic rank is C(8,1)+C(9,2)+C(10,3)+C(11,4) = 494, not 0.
const SL_SOLVED = 494;
// Built once at startup by decoding each coordinate, applying each move to the
// cubies, and re-encoding. Phase-2 tables only cover the ten phase-2 moves.
const TW_N = 2187;
const FL_N = 2048;
const SL_N = 495;
const CP_N = 40320;
const EP_N = 40320;
const SP_N = 24;

const twMove = new Uint16Array(TW_N * 18);
const flMove = new Uint16Array(FL_N * 18);
const slMove = new Uint16Array(SL_N * 18);
const cpMove = new Uint16Array(CP_N * 10);
const epMove = new Uint16Array(EP_N * 10);
const spMove = new Uint8Array(SP_N * 10);

function buildMoveTables() {
  for (let t = 0; t < TW_N; t++) {
    const co = twistToCo(t);
    for (let m = 0; m < 18; m++) {
      const mv = MOVES[m];
      const nc = new Array(8);
      for (let to = 0; to < 8; to++) nc[to] = (co[mv.cp[to]] + mv.co[to]) % 3;
      twMove[t * 18 + m] = twistOf(nc);
    }
  }
  for (let t = 0; t < FL_N; t++) {
    const eo = flipToEo(t);
    for (let m = 0; m < 18; m++) {
      const mv = MOVES[m];
      const ne = new Array(12);
      for (let to = 0; to < 12; to++) ne[to] = (eo[mv.ep[to]] + mv.eo[to]) % 2;
      flMove[t * 18 + m] = flipOf(ne);
    }
  }
  for (let s = 0; s < SL_N; s++) {
    const pos = sliceToPos(s);
    const inSlice = new Array(12).fill(false);
    for (const p of pos) inSlice[p] = true;
    for (let m = 0; m < 18; m++) {
      const mv = MOVES[m];
      const np = [];
      for (let to = 0; to < 12; to++) if (inSlice[mv.ep[to]]) np.push(to);
      slMove[s * 18 + m] = C(np[0], 1) + C(np[1], 2) + C(np[2], 3) + C(np[3], 4);
    }
  }
  for (let c = 0; c < CP_N; c++) {
    const cp = lehmerUnrank(c, 8);
    for (let k = 0; k < 10; k++) {
      const mv = MOVES[P2[k]];
      const nc = new Array(8);
      for (let to = 0; to < 8; to++) nc[to] = cp[mv.cp[to]];
      cpMove[c * 10 + k] = lehmerRank(nc);
    }
  }
  for (let e = 0; e < EP_N; e++) {
    // Representative: U/D edges in the ranked order at positions 0..7,
    // middle edges solved at 8..11 (phase-2 moves keep the two sets apart).
    const perm = lehmerUnrank(e, 8);
    const ep = perm.concat([8, 9, 10, 11]);
    for (let k = 0; k < 10; k++) {
      const mv = MOVES[P2[k]];
      const ne = new Array(12);
      for (let to = 0; to < 12; to++) ne[to] = ep[mv.ep[to]];
      const vals = [];
      for (let i = 0; i < 8; i++) vals.push(ne[i]);
      epMove[e * 10 + k] = lehmerRank(vals);
    }
  }
  for (let s = 0; s < SP_N; s++) {
    const perm = lehmerUnrank(s, 4);
    const ep = [0, 1, 2, 3, 4, 5, 6, 7, 8 + perm[0], 8 + perm[1], 8 + perm[2], 8 + perm[3]];
    for (let k = 0; k < 10; k++) {
      const mv = MOVES[P2[k]];
      const ne = new Array(12);
      for (let to = 0; to < 12; to++) ne[to] = ep[mv.ep[to]];
      const vals = [];
      for (let i = 8; i < 12; i++) vals.push(ne[i] - 8);
      spMove[s * 10 + k] = lehmerRank(vals);
    }
  }
}

// ---------------------------------------------------------------- pruning tables
// Exact distances from the solved coordinate, by breadth-first search.
function bfsPrune(size, moves, moveTable, stride, start) {
  const dist = new Int8Array(size).fill(-1);
  const queue = new Int32Array(size);
  let head = 0;
  let tail = 0;
  dist[start] = 0;
  queue[tail++] = start;
  while (head < tail) {
    const cur = queue[head++];
    const d = dist[cur];
    for (let k = 0; k < moves.length; k++) {
      const nxt = moveTable[cur * stride + moves[k]];
      if (dist[nxt] < 0) {
        dist[nxt] = d + 1;
        queue[tail++] = nxt;
      }
    }
  }
  return dist;
}
const ALL18 = [];
for (let m = 0; m < 18; m++) ALL18.push(m);
const P2K = [];
for (let k = 0; k < 10; k++) P2K.push(k);

let twPrun;
let flPrun;
let slPrun;
let cpPrun;
let epPrun;
let spPrun;
// Combined phase-1 tables: the joint distance of (twist, slice) and of
// (flip, slice). Each dominates the separate tables it combines, so the
// phase-1 heuristic becomes max(twSl, flSl) — much tighter, because fixing
// orientation and the slice together costs more than either alone.
let twSlPrun;
let flSlPrun;
let twFlPrun;
function buildPruneTables() {
  twPrun = bfsPrune(TW_N, ALL18, twMove, 18, 0);
  flPrun = bfsPrune(FL_N, ALL18, flMove, 18, 0);
  slPrun = bfsPrune(SL_N, ALL18, slMove, 18, SL_SOLVED);
  cpPrun = bfsPrune(CP_N, P2K, cpMove, 10, 0);
  epPrun = bfsPrune(EP_N, P2K, epMove, 10, 0);
  spPrun = bfsPrune(SP_N, P2K, spMove, 10, 0);
}
function bfsCombined(nA, nB, moveA, moveB, startA, startB) {
  const size = nA * nB;
  const dist = new Int8Array(size).fill(-1);
  const queue = new Int32Array(size);
  let head = 0;
  let tail = 0;
  const start = startA * nB + startB;
  dist[start] = 0;
  queue[tail++] = start;
  while (head < tail) {
    const cur = queue[head++];
    const d = dist[cur];
    const a = (cur / nB) | 0;
    const b = cur - a * nB;
    const baseA = a * 18;
    const baseB = b * 18;
    for (let m = 0; m < 18; m++) {
      const nxt = moveA[baseA + m] * nB + moveB[baseB + m];
      if (dist[nxt] < 0) {
        dist[nxt] = d + 1;
        queue[tail++] = nxt;
      }
    }
  }
  return dist;
}
function buildCombinedPrune() {
  twSlPrun = bfsCombined(TW_N, SL_N, twMove, slMove, 0, SL_SOLVED);
  flSlPrun = bfsCombined(FL_N, SL_N, flMove, slMove, 0, SL_SOLVED);
  twFlPrun = bfsCombined(TW_N, FL_N, twMove, flMove, 0, 0);
}

// ---------------------------------------------------------------- search
// Node budget per cube (work, not wall clock: deterministic across executions).
// Each attempt gets its own budget, and the cube as a whole gets a total cap so
// one pathological cube can never eat the set's whole wall budget.
const CUBE_TOTAL = 20000000;
const P1_MAX = 12;

// Move trial order: faces U, R, F, D, L, B, each quarter, half, counter.
const ORDER18 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17];
// Phase-2 trial order (indices into P2): U, D, R2, L2, F2, B2.
const ORDER2 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

let nodes = 0;
let n1 = 0;
let n2 = 0;
let budget = 0;
let cubeSpent = 0;
let aborted = false;
let path = [];
let foundLen = -1;
let startState = null;

function opposite(a, b) {
  return (a === 0 && b === 3) || (a === 3 && b === 0) || (a === 1 && b === 4) || (a === 4 && b === 1) || (a === 2 && b === 5) || (a === 5 && b === 2);
}

function dfs2(cp, ep, sp, depth, maxD, prevFace, d1) {
  nodes++;
  n2++;
  if (nodes > budget || cubeSpent + nodes > CUBE_TOTAL) {
    aborted = true;
    return false;
  }
  if (cp === 0 && ep === 0 && sp === 0) {
    foundLen = d1 + depth;
    return true;
  }
  if (depth === maxD) return false;
  const h = Math.max(cpPrun[cp], epPrun[ep], spPrun[sp]);
  if (h > maxD - depth) return false;
  for (let oi = 0; oi < 10; oi++) {
    const k = ORDER2[oi];
    const m = P2[k];
    const face = (m / 3) | 0;
    if (face === prevFace) continue;
    if (prevFace >= 0 && opposite(face, prevFace) && face < prevFace) continue;
    const ncp = cpMove[cp * 10 + k];
    const nep = epMove[ep * 10 + k];
    const nsp = spMove[sp * 10 + k];
    if (Math.max(cpPrun[ncp], epPrun[nep], spPrun[nsp]) > maxD - depth - 1) continue;
    path[d1 + depth] = m;
    if (dfs2(ncp, nep, nsp, depth + 1, maxD, face, d1)) return true;
    if (aborted) return false;
  }
  return false;
}

function dfs1(tw, fl, sl, depth, maxD1, maxLen, prevFace) {
  nodes++;
  n1++;
  if (nodes > budget || cubeSpent + nodes > CUBE_TOTAL) {
    aborted = true;
    return false;
  }
  if (tw === 0 && fl === 0 && sl === SL_SOLVED) {
    // In H: replay the phase-1 path to get the full cubie state, then phase 2.
    let st = startState;
    for (let i = 0; i < depth; i++) st = applyMove(st, path[i]);
    const cp = cpOf(st.cp);
    const ep = ep8Of(st.ep);
    const sp = spOf(st.ep);
    return dfs2(cp, ep, sp, 0, maxLen - depth, prevFace, depth);
  }
  if (depth === maxD1) return false;
  const h = Math.max(twSlPrun[tw * 495 + sl], flSlPrun[fl * 495 + sl], twFlPrun[tw * 2048 + fl]);
  if (h > maxD1 - depth) return false;
  for (let oi = 0; oi < 18; oi++) {
    const m = ORDER18[oi];
    const face = (m / 3) | 0;
    if (face === prevFace) continue;
    if (prevFace >= 0 && opposite(face, prevFace) && face < prevFace) continue;
    const ntw = twMove[tw * 18 + m];
    const nfl = flMove[fl * 18 + m];
    const nsl = slMove[sl * 18 + m];
    if (Math.max(twSlPrun[ntw * 495 + nsl], flSlPrun[nfl * 495 + nsl], twFlPrun[ntw * 2048 + nfl]) > maxD1 - depth - 1) continue;
    path[depth] = m;
    if (dfs1(ntw, nfl, nsl, depth + 1, maxD1, maxLen, face)) return true;
    if (aborted) return false;
  }
  return false;
}

function searchTo(st, maxLen, d1cap, nodeBudget) {
  if (cubeSpent >= CUBE_TOTAL) return null;
  startState = st;
  nodes = 0;
  budget = nodeBudget;
  aborted = false;
  foundLen = -1;
  path = new Array(maxLen).fill(0);
  const tw = twistOf(st.co);
  const fl = flipOf(st.eo);
  const sl = sliceOf(st.ep);
  const d1 = Math.min(maxLen, d1cap);
  const ok = dfs1(tw, fl, sl, 0, d1, maxLen, -1);
  cubeSpent += nodes;
  if (ok) {
    return path.slice(0, foundLen);
  }
  return null;
}

function solveCube(st) {
  cubeSpent = 0;
  // Climb the lengths: the first length that has a solution is the shortest
  // this search can prove, and failed lengths cost little now that the
  // combined pruning tables shrink their trees.
  let sol = searchTo(st, 17, 12, 4000000);
  if (sol === null) sol = searchTo(st, 18, 12, 4000000);
  if (sol === null) sol = searchTo(st, 19, 12, 4000000);
  if (sol === null) sol = searchTo(st, 20, 12, 6000000);
  if (sol === null) sol = searchTo(st, 21, 12, 6000000);
  if (sol === null) sol = searchTo(st, 22, 12, 6000000);
  if (sol === null) sol = searchTo(st, 24, 12, 6000000);
  return sol;
}

// ---------------------------------------------------------------- driver
const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

buildMoveTables();
buildPruneTables();
buildCombinedPrune();

for (const id of readdirSync(I).sort()) {
  const text = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  const st = fromFacelets(text);
  let out = '\n';
  if (st !== null) {
    const sol = solveCube(st);
    if (sol !== null) out = sol.map(MOVE_NAME).join(' ') + '\n';
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), out);
}
