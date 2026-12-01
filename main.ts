// Rubik's Cube solver.
//
// Two-phase search (min2phase's algorithm in m2p.mjs), cut by probe counts instead of the clock so
// two executions write the same bytes. Each cube is attacked from both directions: forward over the
// cube, and again over its inverse, whose answers are read back over the original. Every candidate
// is applied to the real cube before it is kept (cube.mjs), because the search will now and then
// hand back a move list that does not solve, and a longer valid answer beats a shorter broken one.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import engine from './m2p.mjs';
import { Cube, moveName, parseMoves } from './cube.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const SOLVED = 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB';

/** The whole wall is carried by these counts: probes are the only currency used here. */
const PLAN = [
  { depth: 22, attempts: 1, probes: 0 }, // insurance: one answer, no probing
  { depth: 19, attempts: 2, probes: 2000 }, // then one restart per face axis, with its probe run
];

const len = (s) => (s ? s.trim().split(/\s+/).filter(Boolean).length : 99);
const inverted = (moves) =>
  moves.slice().reverse().map((m) => ((m / 3) | 0) * 3 + (m % 3 === 0 ? 2 : m % 3 === 1 ? 1 : 0));

engine.initFull();

/** Probes one attempt on `facelets`: its shortest answer that still solves `cube`, or "". */
function attempt(cube, facelets, depth, probes, axis, flip, last) {
  const search = new engine.Search();
  const found = [search.solution(facelets, depth, 1e9, 0, 0, axis, last)];
  let used = 0;
  while (used < probes) {
    const take = Math.min(2000, probes - used);
    used += take;
    const shorter = search.next(take, 0);
    if (typeof shorter !== 'string' || shorter.startsWith('Error 7')) break;
    if (!/^Error/.test(shorter)) found.push(shorter);
    else if (search.probe < take) break; // nothing left to walk at this depth either
  }
  let best = '';
  for (const solution of found) {
    const answer = flip ? inverted(parseMoves(solution)) : parseMoves(solution);
    if (answer.length >= len(best)) continue;
    if (!cube.clone().apply(answer).isSolved()) continue;
    best = answer.map(moveName).join(' ');
  }
  return best;
}

for (const id of readdirSync(I).sort()) {
  const facelets = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  const cube = Cube.fromFacelets(facelets);
  let best = '';
  for (const step of PLAN) {
    for (let n = 0; n < step.attempts; n++) {
      let got = '';
      try {
        got = attempt(cube, facelets, step.depth, step.probes, n % 3, false);
      } catch {
        /* keep the answer so far */
      }
      if (got && len(got) < len(best)) best = got;
    }
  }
  // And once more from the other side, over the inverse cube.
  if (best && len(best) > 17) {
    const mirror = Cube.fromFacelets(SOLVED).apply(parseMoves(best)).toFacelets();
    for (let n = 0; n < 3; n++) {
      let got = '';
      try {
        got = attempt(cube, mirror, 19, 1500, n % 3, true);
      } catch {
        /* keep the answer so far */
      }
      if (got && len(got) < len(best)) best = got;
    }
  }
  // A cube still over 18 lies deep: widen the phase-1 search instead, which probes cheap there.
  if (best && len(best) > 18) {
    const mirror = Cube.fromFacelets(SOLVED).apply(parseMoves(best)).toFacelets();
    for (let n = 0; n < 2; n++) {
      for (const [side, flip] of [[facelets, false], [mirror, true]]) {
        let got = '';
        try {
          got = attempt(cube, side, 21, 15000, n % 3, flip);
        } catch {
          /* keep the answer so far */
        }
        if (got && len(got) < len(best)) best = got;
      }
    }
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), best ? best + '\n' : '\n');
}
