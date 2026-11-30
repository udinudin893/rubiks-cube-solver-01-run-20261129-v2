# Submission record — rubiks-cube-solver-01-run-20261129

- Competition: `rubiks-cube-solver-01-run-20261129` — "Build the best Rubik's Cube solver, 29 November 2026"
- Account: @udinudin893 (make.fun) — entry/payout wallet `3D189efmGgTWxjh8QSpDaLuDsLjSBNMKopTteFyvcPyd`
- Repository: https://github.com/udinudin893/rubiks-cube-solver-01-run-20261129-v2
- Branch: `master` — submit HEAD at submit time (code is identical across recent commits; record the submitted sha below)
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

## Submission status: SUBMITTED 30 Nov 2026 19:59 WIB (12:59:31Z)

- Submission ID: `01a22c8a-015b-76f6-9688-1662a13106b7`
- Claim code: `AF-9A2HN-TA7G8-AAWF6-C5D0P` (private — entrant only)
- Submitted commit: `a5676a5027162edd5f04c1ccba627880d6cfc31a` (HEAD)
- Bundle: `~/.makefun/rubiks-cube-solver-01-run-20261129-v2-bundle.tar.gz`, 368,598 bytes, sha256 `891b5a40125a6a5c6e8a8974a32af589e19a7ffe4f3784a1a2c40fc450cbc839`
- Kit check before submit: 15 passed, 0 failed, 5 skipped, 5 at-submission.
- Server status (polled 30 Nov ~20:00 WIB): stage **scored**, outcome not decided yet — ALL server checks PASS (account_wallet, competition_open, quota, form, entry_signature, repo_owner, repo_public, license_osi, repo_created_after_open, commit_in_repo, duplicate_snapshot, committed_secret, security_audit, transcripts_*, thinking_in_window, thinking_committed, thinking_reproduces 88.2% (471/534 authored), thinking_turns 100, thinking_priced, thinking_revised, transcripts_run_record with scheduled origin, thinking_own_work).
- Prompt-origin: **scheduled** (bundle first tried `handed-off` per the task body, but per the fight-entry precedent of 29 Nov, handed-off fails the run record for a scheduler-started watch run — no person-typed session in the ancestry; `scheduled` with the watch job's configured prompt as prompt file passed clean, and the server's transcripts_run_record check PASSED).
- Usage rows: 2 (builder fc877238… + parent c7f2197b…) in `~/.makefun/muse-usage-rubiks-v2.jsonl`; both sessions bundled via --no-discover + --session.
- Dev score (practice set, kit grade-local): **655,205 vs house baseline 564,967** — beats it by 90,238 (~16%). Final ranking runs on a fresh set from drand round 34470012; dev score is only the entry screen.
- Result due: **2026-12-23T12:10:00Z** (per server status; final window 2 Dec 12:10 UTC → 9 Dec 12:10 UTC, then result). Escrow 7PTtAoh83a9iAWEqX8Q9yT9hksK7bG4ePMamHkBcNues (open).
- Exactly ONE entry — do not resubmit.

## Submission (filled in by the top-level agent after submit)

- Submission ID: `01a22c8a-015b-76f6-9688-1662a13106b7`
- Claim code: `AF-9A2HN-TA7G8-AAWF6-C5D0P`
- Submitted commit: `a5676a5027162edd5f04c1ccba627880d6cfc31a`
- Quota at submit time (30 Nov 2026 19:59 WIB): can_submit true, day cap 6 left 6, hard limit 40 left 40, entries_made 0 (before submit).

## Authorship note

All code in `main.ts` was written fresh in this session (30 Nov 2026, after the
competition opened 29 Nov 2026 19:00 WIB) from the brief and the kit's subject
spec (facelet order and the 18 moves). Nothing was read, copied or derived
from `~/workspace/rubiks-cube-solver-01-run-20261129/` (pre-window solver) or
from the house baseline source under the kit's `baselines/two-phase/` (the
baseline was only RUN via `grade-local` to benchmark its practice-set score).
