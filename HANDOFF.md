# Heirloom Downs development handoff

Start here for the economy work in [ThatMattCat/heirloom-downs](https://github.com/ThatMattCat/heirloom-downs). Check the remote branch, its pull request and [main](https://github.com/ThatMattCat/heirloom-downs/tree/main) before relying on this checkpoint. Read [AGENTS.md](AGENTS.md) for repository conventions and [BALANCE.md](BALANCE.md) for the current rules.

## Current checkpoint

- **Phase 1 · Ready for implementation.** Use the existing branch `codex/economy-benchmark`. It started at [f824a24](https://github.com/ThatMattCat/heirloom-downs/commit/f824a24cf5662238a64e4078a89e39bbb7a45d4e), the engine used for the pilot. If the engine has changed, establish a new baseline and retain the historical comparison.
- **Done** — The [six-policy pilot](tools/fixtures/economy-pilot.mjs) is preserved in [a203701](https://github.com/ThatMattCat/heirloom-downs/commit/a2037015a0f5f5a0649ffe0e2cc09faaae24e8b3). Its default pair reproduced all 18 historical snapshots and verified six final saves on Node 24.24.0. No gameplay changes or benchmark PR at setup.
- **Next** — Implement the permanent benchmark below. Start by reproducing the pilot on the default pair. Keep this change limited to tooling, tests, npm scripts and documentation. Leave the browser bundle, game rules, saves and Pages untouched.

## Phase 1 acceptance criteria

1. **Use the game engine.** Add a headless Node runner under `tools/` with quick and full npm commands. Use `newSave`, real career actions, `makeRace`, `ride` at 60 Hz and `finishRace`. Apply milestones after each successful action, including grooming and construction in the same week. Each weekly decision must advance exactly once.
2. **Keep a historical check.** Run `node tools/fixtures/economy-pilot.mjs 1 1` for the default pair. Omitting both arguments covers 36 pairs, each tied to one seed. The six scripts are `casual`, `experienced`, `farmer`, `breeder`, `purse` and `noStaff`. Preserve their original behavior in regression tests. That pilot produced 216 careers, 648 snapshots and 30,822 starts. It measures scripted decisions.
3. **Separate the variables.** Add a selective trainer who saves for the gallop, hires for a specific six-week goal and feeds only the chosen horse. Add a racing specialist who targets scheduled graded fixtures. Cross all eight policies with all 36 founder pairs and the same five independent estate seeds (1, 6, 25, 57, 177), with optional collecting both on and off. Define which purchases count. Match riding inputs across race-choice comparisons and vary riding separately from estate seeds. Each riding preset covers 2,880 careers and 8,640 snapshots. Support reproducible subsets so long runs can resume.
4. **Record continuous careers.** Sample weeks 24, 120 and 240. Record income by event and finish, bonuses, expenses by category, time spent racing, weeks by action, first orchard affordability, building dates, first homebred victory and deepest winning generation. Capture events as they happen because in-game histories are capped. Include missed milestones and denominators.
5. **Prove correctness.** Add tests following repository conventions. Reconcile funds to opening cash plus earned less spent and check category totals. Verify every final JSON round trip with `verifyCareer`. A repeat run must reproduce the same rows in stable order. Run `npm test` and repeat the quick check. Run the full matrix before making balance decisions. Record exact completed subsets and any remaining commands if a run is interrupted.
6. **Report the decision.** In `BALANCE.md`, give commands, engine revision, sample sizes, median and 10th–90th percentile cash, and measured tradeoffs. Compare selective hiring to frequent and zero hiring. Compare graded racing to open farming and largest-purse racing. Use each career’s week 240 minus week 120 cash divided by 120 with collecting off, then summarize across matched careers. Also compare purse coins per simulated racing minute. Recommend one playable change for review.

## What follows the benchmark

Keep each change on its own branch from updated `main` after its dependencies merge. These are candidates for testing.

- **Phase 2** — Free family records and a previewable estate archive for a founder and winning heir. A Gold Cup champion can qualify without breeding. Test 15,000 coins for the wing and 5,000 for another bay. Preserve purchased displays through retirement, renaming and reload. Review six-week staff cost and benefit previews separately.
- **Phase 3** — Test a graded series first. Evaluate repeat-open payouts, low finishes in high-purse races and prestige eligibility separately. Target a 15% weekly advantage for competitive racing over the best repetitive route. Reject delays above two weeks in median casual orchard affordability or a drop above five percentage points in generation-three-or-later breeder winners by year ten.
- **Phases 4–5** — Test extra stalls and specialized facilities only if justified. Defer trading, stud income and international competition until exploitation and accessibility checks pass.

Preserve 2,500 starting coins and 4,100 after a clean first Clover win with both trophies. Keep free rest and racing, drill awards, emergency recovery, the shared 24-week year, training limits, inheritance and the 650-coin owned pairing. Preview costs and keep purchases optional. Before gameplay changes, save reference careers and test migration and replay across the exact journal action boundary. Check a private build on mobile and desktop before release.

## Finish every working session

1. Verify GitHub’s actual state. Resume unfinished work on its branch. If a PR needs review, check it and address concrete issues there. If it is ready, flag the merge decision for the owner. Never assume a PR merged. Avoid duplicate PRs, force pushes, direct writes to `main` and unrequested releases.
2. Replace **Current checkpoint** with the branch, tested revision, completed work, checks and outcomes, outstanding items and one next action. Include the PR link when known. Keep the update in the same change. If remote access fails, preserve a patch and say exactly what remains local.
3. End the reply with **one copy-paste prompt for a fresh chat**. Include the repository, branch, latest pushed SHA, PR URL and state if any, files to read, the single next task, its tests and boundaries. Require the next chat to update this file and return one successor prompt. Carry forward any missing checks. A fresh chat should need no previous transcript.
