# Submission record — rubiks-cube-solver-01-run-20261129

- Competition: `rubiks-cube-solver-01-run-20261129` — "Build the best Rubik's Cube solver, 29 November 2026"
- Account: @udinudin893 (make.fun) — entry/payout wallet `3D189efmGgTWxjh8QSpDaLuDsLjSBNMKopTteFyvcPyd`
- Repository: https://github.com/udinudin893/rubiks-cube-solver-01-run-20261129-v2
- Branch: `master` — commit: `af42fa87350fa60b994fdb5c8e931f3f9f47c9c1` (see `git log`; update this line if a later commit is submitted)
- Entry: `main.ts` at repo root (Node 22, stdlib only, no dependencies)

## Scores (kit's local grader, `--driver process`, practice set)

- **This entry: 655,205** (per-instance points total 6552.045 / 10)
- **House baseline two-phase 1.0.0: 564,967** — this entry beats it by **90,238**
- Solution lengths (practice): 17, 20, 20, 21, 19, 20, 20, 19, 20, 20 — 10/10 solved
- Full-set runtime: ~16.6 s (limit 60 s); deterministic (two grade-local executions matched)
- Extra validation: 10 self-generated random 16–18-move scrambles, 10/10 solved, avg 19.7 moves, ~17.8 s

## Results deadline

- Entries close 2026-12-02T12:00:00Z (19:00 WIB 2 Dec 2026).
- Final phase 2026-12-02T12:10:00Z → 2026-12-09T12:10:00Z; scored set drawn from drand quicknet round 34470012. Results by end of the final phase.

## Submission status: NOT YET SUBMITTED (30 Nov 2026 ~20:10 WIB)

The build is complete and the repo is pushed, but the transcript bundle and the
submit step belong to the top-level agent: this build ran as a Muse subagent
(agent_id `fc877238-c5ec-434b-b09a-3aa53f58b13b`), and a subagent's usage rows
are written only once its run completes, so it cannot bundle or submit itself.

Top-level agent: run the usage SELECT with your own agent_id and the
subagent's (`fc877238-c5ec-434b-b09a-3aa53f58b13b`), save it as e.g.
`~/.makefun/muse-usage-rubiks-v2.jsonl`, then from inside the kit directory:

```sh
node cli/makefun.mjs bundle --repo ~/workspace/rubiks-cube-solver-01-run-20261129-v2 \
  --system-prompt ~/workspace/system/system_prompt.md \
  --harness muse-app --provider meta --model muse-spark-1.3 --effort default \
  --prompt-file /tmp/prompt-rubiks.txt --prompt-origin handed-off \
  --prompt-via "scheduled make.fun watch run" --mcp none \
  --muse-usage ~/.makefun/muse-usage-rubiks-v2.jsonl \
  --out ~/.makefun/rubiks-cube-solver-01-run-20261129-v2-bundle.tar.gz
node cli/makefun.mjs check --kit . --repo ~/workspace/rubiks-cube-solver-01-run-20261129-v2 \
  --transcripts ~/.makefun/rubiks-cube-solver-01-run-20261129-v2-bundle.tar.gz
node cli/makefun.mjs submit --competition rubiks-cube-solver-01-run-20261129 \
  --repo-url https://github.com/udinudin893/rubiks-cube-solver-01-run-20261129-v2 \
  --commit <sha> --title "Two-phase Rubik's Cube solver" \
  --bundle ~/.makefun/rubiks-cube-solver-01-run-20261129-v2-bundle.tar.gz \
  --keypair ~/workspace/roblox-brainrot/wallet.json
node cli/makefun.mjs status --submission <id>
```

## Submission (filled in by the top-level agent after submit)

- Submission ID: (pending)
- Claim code: (pending)
- Submitted commit: (pending)
- Quota at build time (30 Nov 2026 19:06 WIB): can_submit true, day cap 6 left 6, hard limit 40 left 40, entries_made 0.

## Authorship note

All code in `main.ts` was written fresh in this session (30 Nov 2026, after the
competition opened 29 Nov 2026 19:00 WIB) from the brief and the kit's subject
spec (facelet order and the 18 moves). Nothing was read, copied or derived
from `~/workspace/rubiks-cube-solver-01-run-20261129/` (pre-window solver) or
from the house baseline source under the kit's `baselines/two-phase/` (the
baseline was only RUN via `grade-local` to benchmark its practice-set score).
