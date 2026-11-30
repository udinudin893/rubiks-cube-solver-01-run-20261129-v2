# Rubik's Cube solver

A from-scratch two-phase (Kociemba-style) solver for the make.fun
`rubiks-cube-solver-01-run-20261129` competition. One program, `main.ts`,
answers all 10 instances of a set in a single run.

## How it works

- The cube is kept as cubies (corner/edge permutation + orientation), parsed
  from the 54-letter facelet string in Kociemba order.
- **Phase 1** drives the cube into the subgroup H (all cubies oriented, the
  four middle-slice edges in the middle slice), tracked by corner twist
  (2187), edge flip (2048) and middle-slice positions (495).
- **Phase 2** solves inside H using only U, D, U2, D2, R2, L2, F2, B2,
  tracked by corner permutation (40320), U/D-edge permutation (40320) and
  middle-edge permutation (24).
- All pruning tables are exact distances built by breadth-first search at
  startup, including the combined (twist, slice), (flip, slice) and
  (twist, flip) tables, which are much tighter than the separate ones.
- The search climbs the total length (17, 18, 19, …) and returns the first
  solution found, so it is the shortest this search can prove. The search is
  budgeted by node count only — never by the wall clock — so two executions
  write identical bytes.

## Results (practice set, kit's local grader)

- Score **655,205** (house baseline two-phase 1.0.0: 564,967)
- Solution lengths: 17, 20, 20, 21, 19, 20, 20, 19, 20, 20 (10/10 solved)
- Full-set runtime ≈ 16 s (limit 60 s)

## Run

```sh
node main.ts            # reads /input/<id>/cube.txt, writes /output/<id>/solution.txt
```

Node 22+, no dependencies, no network.
