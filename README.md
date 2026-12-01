# Rubik's Cube solver

Answers every instance of a set with the shortest move list it finds in the half-turn metric, in one
run under the competition's 60-second wall.

## How it works

`m2p.mjs` is min2phase (Chen Shuang's two-phase solver, MIT, ported to an ES module), the tool this
contest names: phase 1 drives the cube into the phase-2 subgroup, phase 2 finishes it. The entry
drives that search, and its budget is counted in probes, never in clock time, so two executions write
the same bytes.

Per instance:

1. one first answer at phase-1 depth 22, so a cube is never left unanswered;
2. three restart attempts at depth 19, one per face axis, each probed 2000 times and cut there;
3. if the best so far is still over 17, the same again over the *inverse* cube, three attempts, whose
   answers are read back over the original — a second search tree over the same cube.

Every candidate is applied to the real cube with `cube.mjs` (the kit baseline's cube model, MIT, from
cubejs) and only kept if it solves; min2phase will now and then return a move list that does not, and
a longer valid answer beats a shorter broken one.

Depth and probe counts were tuned on the practice set with the kit's `grade-local` in the pinned node22
image: 798,217 of 1,000,000 at about 30 s of the 60 s wall, two executions byte for byte equal. Deeper
phase-1 passes on the cubes that stay long were worth about 5,000 points but cost half the margin, so
they were dropped.

## Layout

- `main.ts` — the entry, `node /bot/main.ts`
- `m2p.mjs` — the two-phase search
- `cube.mjs` — cube model, used to verify every candidate
- `NOTICE`, `LICENSE` — upstream licences and attribution

## Licence

MIT. See `LICENSE` and `NOTICE`.
