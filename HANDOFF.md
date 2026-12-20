# Heirloom Downs development handoff

Start here for the economy work in [ThatMattCat/heirloom-downs](https://github.com/ThatMattCat/heirloom-downs). Check the remote branch, its pull request and [main](https://github.com/ThatMattCat/heirloom-downs/tree/main) before relying on this checkpoint. Read [AGENTS.md](AGENTS.md) for repository conventions and [BALANCE.md](BALANCE.md) for the current rules.

## Current checkpoint

**December 20, 2026 Pacific · Phase 2 implemented · release on hold**

**Next task for Codex CLI on Matt’s Linux box** — Independently verify the family records and estate archive on [codex/family-records-archive](https://github.com/ThatMattCat/heirloom-downs/tree/codex/family-records-archive). Start with the checks below. The repository contains the code, fixtures, experiment protocol and expected results. A fresh Linux run can proceed without the private Windows files.

- **GitHub.** Phase 1 merged in [PR #1](https://github.com/ThatMattCat/heirloom-downs/pull/1). At handoff, `main` was `26ea1155cb116158827eebc99d809908edfa0dc3`. The prior [handoff commit](https://github.com/ThatMattCat/heirloom-downs/commit/0d594feda3032d1eca8414be5f8a709322d4a33d) was 20 commits ahead and zero behind. No Phase 2 PR exists. Only `HANDOFF.md` has changed since the [tested implementation](https://github.com/ThatMattCat/heirloom-downs/commit/b3009b40111c105bd6f3c3d583bd686f396becda) at `b3009b4`.
- **Evidence.** Windows passed 106/106 tests after the save fix. The long Windows runs predate that fix and stopped partway through. Linux verification of this revision, both private builds and real browser checks remain open. [Published results](ARCHIVE_RESULTS.md) describe earlier code.
- **Decision.** Keep recognition free. Simulated casual-riding breeders missed both purchase targets. Review a separate free records candidate after verification. The [extraction plan](#free-only-extraction-for-matts-decision) still needs Matt’s approval.

Verification, fixes for reproduced defects on this branch and handoff updates are in scope. **No extraction, new branch, PR, merge, deployment, publication, eligibility adjustment, pricing experiment, player contact, analytics or Phase 3 is authorized.** Keep the tracked Pages file unchanged.

### Start on Linux with Codex CLI

Read [AGENTS.md](AGENTS.md), [README.md](README.md), [BALANCE.md](BALANCE.md), [FAMILY_RECORDS.md](FAMILY_RECORDS.md), [the protocol](ARCHIVE_EXPERIMENT.md), [the results](ARCHIVE_RESULTS.md) and [the runner guide](tools/archive/README.md). Check both remote tips and any new PRs, reviews or checks. From the root of a clean checkout, confirm the current branch and compare the source before reusing any evidence. Preserve local edits and investigate any drift.

```bash
git fetch origin refs/heads/main:refs/remotes/origin/main refs/heads/codex/family-records-archive:refs/remotes/origin/codex/family-records-archive
git status --short --branch
git rev-parse HEAD origin/codex/family-records-archive origin/main
git diff --exit-code b3009b40111c105bd6f3c3d583bd686f396becda HEAD -- . ':(exclude)HANDOFF.md'
node -p "[process.platform, process.arch, process.version, require('node:os').availableParallelism()]"
free -h
df -h .
```

Use Linux x64 with Node 24.24.0 for reference measurements. Check CPU and memory limits before choosing worker counts. Use a dedicated checkout for this revision and runtime. The following Bash commands assume the reference worker counts fit. If fewer workers are available, record the actual counts and any missing comparisons.

```bash
set -euo pipefail
npm install --include=dev --no-package-lock
npm test
mkdir -p .economy
node tools/fixtures/economy-pilot.mjs 1 1 > .economy/pilot.csv
diff -u tools/fixtures/economy-default.csv .economy/pilot.csv
npm run economy:check
node tools/archive.mjs quick --workers 2 --out .economy/quick-2
node tools/archive.mjs quick --workers 4 --out .economy/quick-4 --check .economy/quick-2/snapshots.jsonl
for report in snapshots.jsonl careers.jsonl traces.jsonl summary.json
do
  cmp ".economy/quick-2/$report" ".economy/quick-4/$report"
done
```

Expect 18 pilot rows, 48 historical quick rows and 36 archive quick rows. Check the [Linux fingerprints](#simulation-boundaries) and [ordered snapshot hashes](ARCHIVE_RESULTS.md#reproduction-and-verification). Investigate mismatches before starting dependent runs. Keep the existing fixtures intact.

### Long runs and recovery

Start with an empty set of long-run directories under `.economy/` for this revision. Run these steps in order. The first bridge seed is a subset. Verify and save its report hashes privately before the full bridge replaces its reports and reuses the completed careers.

```bash
set -euo pipefail
npm run economy:full -- --workers 9
npm run economy:full -- --workers 9 --riding casual --policies farmer,purse,graded --collecting off --seeds 1 --out .economy/riding
sha256sum .economy/{full,riding}/snapshots.jsonl
node tools/archive.mjs bridge --seeds 1
sha256sum .economy/archive-v1/bridge/snapshots.jsonl
```

After checking the 2,880 paced careers, 108 casual careers and 1,296 first-seed bridge careers against the published hashes, continue with the full batches.

```bash
set -euo pipefail
node tools/archive.mjs bridge
node tools/archive.mjs primary
node tools/archive.mjs stress
sha256sum .economy/archive-v1/{bridge,primary,stress}/snapshots.jsonl
```

- **Resume** by repeating the interrupted command in the same checkout without `--fresh`. Use one writer per output directory. The bridge reads paced history and stress reads primary controls. Never import Windows checkpoints into a Linux run.
- **Verify** 6,480 bridge, 13,824 primary and 864 stress careers. For each full archive batch require `accepted` and `complete` to be true and `errors`, `missing` and `missingFromPlan` to be empty in `manifest.json`. Follow the independent accounting and browser checks [below](#decision-and-outstanding-release-work).
- **Hand back** the tested SHA, runtime, counts, hashes, discrepancies, remaining checks and exact resume command in this file. Keep raw reports, checkpoints, browser captures and builds private. Leave `docs/index.html` unchanged. Follow [the session checklist](#finish-every-working-session).

### Private browser builds

Use the same committed revision as the simulations. After installing dependencies, build in two temporary copies so the production build can write its own Pages file. Use a clean browser profile and synthetic careers for [the browser matrix](ARCHIVE_EXPERIMENT.md#verification-before-review). Record the browser, WebGL renderer and real or emulated device for each check.

```bash
set -euo pipefail
preview=$(mktemp -d)
for mode in test production
do
  mkdir "$preview/$mode"
  git archive HEAD | tar -x -C "$preview/$mode"
  ln -s "$PWD/node_modules" "$preview/$mode/node_modules"
done
(cd "$preview/test" && node src/build.cjs --test)
(cd "$preview/production" && node src/build.cjs)
printf '%s\n' "$preview/test/src/test.html" "$preview/production/docs/index.html"
git diff --exit-code HEAD -- docs/index.html
```

### Prior Windows review

The last tested implementation was `b3009b40111c105bd6f3c3d583bd686f396becda`, tree `8185bd5407dbe956a5b86e96a629b7c7910059d9`. All Windows simulation workers stopped at Matt’s request.

The reviewed remote baseline was [f46b762](https://github.com/ThatMattCat/heirloom-downs/commit/f46b762dc7fe8479860075c22f4acb5e6f3dda00) on [codex/family-records-archive](https://github.com/ThatMattCat/heirloom-downs/tree/codex/family-records-archive), 18 ahead of main and zero behind. Only this document differed from the [75ae24c implementation](https://github.com/ThatMattCat/heirloom-downs/commit/75ae24cbc50e44d49eb254a80242c7573706fb70). All 75 non-Pages files matched GitHub by blob SHA. The main comparison covered 46 files. The simulation dependency graph matched the previously reviewed 39d805a source. The changes since then were three documents, profile and training text, and its test. Main remained `26ea1155cb116158827eebc99d809908edfa0dc3` at the reviewed tree `9559023a4427eb95586a43595c5cb40d105b8da5`. [PR #1](https://github.com/ThatMattCat/heirloom-downs/pull/1) merged December 19 at 18:10:41 UTC. Its former branch was absent. No other PR, comment, submitted review or review thread. All three main Pages checks succeeded. Claude queued with zero runs on the checked tips. Recheck GitHub before proceeding.

### Save correction and verification

A first-launch tab or a tab recovering from a failed first write had no saved predecessor in the WeakMap. Its next write could erase another tab's committed order. The reproducer wrote an order and then overwrote it with an untracked new career. The added test failed on the remote baseline. In `src/career.js:writeSave`, compare the stored raw bytes on every write, with null as the expectation for untracked careers. An empty slot still permits first writes. Replacement of a loaded career compares against that career's bytes. This protects sequential writes, without an atomic lock on simultaneous read/write races. An unreadable occupied slot is preserved. The user may need to export the in-memory game if local saving is unavailable.

Tested changes relative to f46b762 are precisely `src/career.js` blob `864abc8ac86031af88600f533cc62f78d6569225` and `tests-archive.mjs` blob `95e5e798fae7acd068d17f6cba29558c0f6d10b8`. No change to rules, economics, progression, eligibility, historical inputs, replay or renderer. The quota test now loads a real stored predecessor. The new regression checks first launch, failed initial save, ordinary write, replacement, permanent order and legitimate reload. No generated output belongs in Git.

- Windows x64 Node 24.24.0. Original suite 105/105 after directing TMP/TEMP to a writable private directory. Two tests initially failed on sandbox temporary-file renames. Corrected suite **106/106**. Both copies matched the 18 pilot rows, 48 historical quick rows and all four archive quick files at two and four workers. Ordered quick snapshot SHA-256 `e51f429476daf8198b23b46c21789200e285872b2a5c90f191944f3387893bfb`. Independent trace accounting checked 12 quick jobs, 36 rows, 16,990 actions, 2,880 decisions, 1,098 starts and eight orders in each copy. Main and corrected code produced equivalent normalized results for nine frozen exports, five Verified and four Legacy. The cross-version comparison paired the random new estate seed draw for v1/v2.
- Private Node tests of the actual action handlers with mocked browser, sound and view objects checked six navigation cases, labels, drafts, unchanged state, failed order, retry, repeat confirmation, replay cancellation, invalid or oversized input, failed and successful replacement, two same-week orders and five clean reloads. The corrected copy also preserved another tab's purchase on delayed first launch and after quota recovery. A deliberate pre-initialization fixture rewrite reproduced a reset. The cause of the earlier uninstrumented incident is unknown. With mock canvas and real Three.js meshes the baseline gave 660 framing checks at five geometries and 4,180 disposal events. Neither DOM behavior nor GPU behavior is proven by these checks.
- Independently checked all four report hashes, source hashes and gzip payload checksums from the **previous Windows Node 20.14.0** 2,304-job casual-riding breeder selection that was locally available. A fresh Python arithmetic pass reconstructed 4,232,890 actions, 552,960 decisions, 194,773 starts, 6,912 rows, 269 orders, paired effects and all six estimates with 5,000 whole-seed draws. Snapshot SHA-256 `7bd6e555ea694be6e07d3f7497a1524169463901021b3cddb76adf14c63c4ce5`. This is a reanalysis of earlier checkpoints, separate from new runs and from the inaccessible ZIPs. It excludes 11,520 other primary jobs. See the prior checkpoint for the matched outcomes.

### Simulation boundaries

The input fingerprints include all of `career.js`, so the persistence correction changes both digests even though no benchmark calls the browser save path. Recalculated using source bytes and runtime metadata. The Linux rows below are reference calculations only. Never combine platforms, Node versions or digests, or edit manifests to make them agree.

| Source · Node 24.24.0 x64 | Historical SHA-256 | Archive SHA-256 |
| --- | --- | --- |
| f46b762 Linux | `d7ccea2f571941df49fa62ab750baf00ebac2434d07e79f5b1d1fa9e91a9dbe4` | `222e0c91139d75d13bb93081634c67fa334396e7306829c88018b8c6f36ad769` |
| f46b762 Windows | `c111503f8254d6c521d82897864c3c8304df1790895b9ece8bb52094019e9e5b` | `8fb1141cb651e1fa57e66286bb4f7437b4aa86e35bdbff5da2645aa7fb46d791` |
| Storage fix Linux | `ae437587439f88af802a8f3060a474d06b1e2d43eb5d3419ed307a4687226537` | `dd2540d2fe5ba164edad86d06da4c470293332908e6f996c7457203a721686b1` |
| Storage fix Windows | `e1c2a080646ed61a8a4641b30babfff1594dd14399bae61ff3bb6b3bc13f35b2` | `ac0dec513184cc1ac4419e11793fb9ff33e238270b1cd521ced30de5d148382e` |

### Windows checkpoint at Matt's requested stop

These new long runs started at f46b762, before the storage fix. All workers and the queued bridge were stopped. A separate checksum scan of final per-career files found **zero invalid checkpoints**. The periodic primary manifest had stopped at 3,000, with no recorded errors. The scan verified another 85 completed writes. Treat these as incomplete runs. Never report them as full-grid evidence.

| Selection | Verified / planned | Missing positions in canonical job order, starting at 1 | Rows | Starts |
| --- | ---: | --- | ---: | ---: |
| Paced historical, 9 workers | 2,515 / 2,880 | 2,511–2,512, 2,517–2,518 and 2,520–2,880 | 7,545 | 369,830 |
| Casual historical, 9 workers | 108 / 108 | None | 324 | 25,323 |
| Archive quick, 2 and 4 workers | 12 / 12 each | None | 36 each | 1,098 each |
| Bridge including its first seed | 0 / 6,480 | All, historical reference unfinished | 0 | 0 |
| Primary, 14 workers | 3,085 / 13,824 | 3,086–13,824 | 9,255 | 320,298 |
| Stress | 0 / 864 | All, primary controls unfinished | 0 | 0 |

The positions follow `tools/economy/matrix.mjs:matrix()` and `tools/archive/matrix.mjs:matrix('primary')`. The private **Heirloom-Downs-Phase-2-Windows-Resume.zip** contains every exact complete and missing key in `coverage.json`, per-job payloads, audit scripts, run notes and SHA-256 checksums. ZIP SHA-256 `8f2c9443e9f52506ccda3227696d8b1e10205bc2c3eaefc6043479774a505a88`. The ordered **partial** paced hash is `27fc2cb7200cb8c962acb6c0396d84869ee0052bb2c4cfdbf27d48e99ecd84be`. The ordered **partial** primary hash is `c63a4046d950c013c71438b7e7871a393aa0f17ef51e0041bad95eb1e6fb8b69`. The completed historical casual hash matched the published `438ad9c830ed7b7fbaa1c456785e2e877994181e21fc4812634431d06a914bc8`. Independent arithmetic for the fresh primary subset checked 3,377,251 actions, 740,400 weekly decisions and 2,288 orders. Family qualification events were read from traces, not reconstructed from every pedigree. No extrapolation to complete gates.

If deliberately resuming only this old Windows evidence, use the packet on f46b762 Windows x64 Node 24.24.0, run `npm run economy:full -- --workers 9` without `--fresh`, then bridge seed 1, bridge, primary and stress per the guide. **The next task is Linux verification of b3009b4**, separate from that optional recovery. The b3009b4 runs cover the test suite, pilot, historical quick and archive quick only. The two historical long runs and the bridge, primary and stress grids are outstanding for that source.

### Decision and outstanding release work

**Free records merit a separate candidate. Reject the 15,000 wing for general rollout. Hold the 5,000 bay.** Casual-riding breeders earned free recognition in 1,152/1,152 controls. Guarded uptake was 176/1,152 (15.28%, 13.54–17.02%) and 93/1,152 (8.07%, 6.51–9.64%), short of 30% and 10%. Paired ordinary decisions changed in 126 careers, including 179 fewer hires across 121 careers and nine fewer foals. The second purchase depends on first-purchase access and time remaining. The scripts do not estimate a standalone bay price effect or human interest. Maximum bidding guarantees recruitment under the tested conditions when an eligible lot is affordable. Keep exploratory hiring, breeding and replacement outcomes separate from registered gates.

**Linux review scope.** Run the simulations and browser checks on Matt’s Linux machine using Codex CLI. The previous Windows session could not access WSL, the two older evidence ZIPs, the npm registry, esbuild or a working browser connection. Neither private build ran there. Real WebGL, visual, accessibility and device checks remain outstanding for the corrected source.

1. If available locally, audit `Heirloom-Downs-Phase-2-Evidence.zip` and `Heirloom-Downs-Phase-2-Review-Checkpoint.zip` independently. Inspect their manifests, checksums, matching, accounting, arithmetic and source digests. If absent, record the gap and continue the fresh Linux runs. Keep earlier evidence distinct from new runs. Follow [the full protocol](tools/archive/README.md#running-the-experiment) including nine workers for the two fresh historical grids. Omit `--fresh` when resuming a matching interrupted run. Reconcile all [published snapshot hashes](ARCHIVE_RESULTS.md#reproduction-and-verification), all four deterministic files for each grid across worker counts, 8,640 bridge projections, raw traces and all 28 primary points, intervals and thresholds. Use an isolated output root per source and runtime.
2. In separate private copies with pinned dependencies run `node src/build.cjs --test` and `node src/build.cjs`. Preserve the tracked Pages entry. Follow [the browser matrix](ARCHIVE_EXPERIMENT.md#verification-before-review), including the latest profile and training labels, first-launch and loaded stale tabs, order retry, import cancellation, clean reload and WebGL disposal. Use single initialization and compare warm scene resources. Record exactly which devices are emulated.
3. After review ask Matt whether to authorize a **separate free-only candidate from reverified main with unchanged eligibility and the unsupported-save protection below**. This decision would authorize extraction and tests alone. A PR, merge and deployment each require separate direction.

### Free-only extraction for Matt's decision

**Plan only.** Start from reverified main `26ea1155cb116158827eebc99d809908edfa0dc3` after separate approval. Never ship or cherry-pick [0df2493](https://github.com/ThatMattCat/heirloom-downs/commit/0df249317a2f6cd132d94c085f141adef8c6b17d) alone. Its display index did not enforce identities at load and its Legacy grade inference could become trusted as ordinary podiums accumulated. Port selected changes in the following reviewable commits. Keep each one green.

1. **Freeze compatibility and guard the save boundary.** Copy the nine unmodified JSON exports and manifest under `tools/fixtures/family/` from 0df2493. Wire `tests-family.mjs` through `tests.mjs`. Assert SHA-256, versions, normalized reloads, Verified/Legacy, rule 1 birth and rule 1/2 workout boundaries. Control the estate seed draw for a cross-version comparison of v1/v2. Preserve `verify.mjs` exit codes 0/1/2 and `src/verification.js` full action, origin and state comparisons. Add a raw format check at the start of `src/career.js:validated` and before migration, fallback or replacement in `load` and the browser import handler. See the unsupported-save policy below. Test local, file and CLI paths separately.
2. **Enforce horse identity, pedigree and allocation.** Use `src/family.js` from 0df2493 plus [9111620](https://github.com/ThatMattCat/heirloom-downs/commit/91116209e829637d3d3e7d18164f2bb48ca593f3). Keep this module free of UI and career imports. Call `validateFamily` in `career.validated` after structural migration, before accepting the roster. Keep `estateFounder`, `familyIndex`, the iterative cycle check in validation, ID-keyed maps, inherited carrier sets, dam-first shortest `path`, lazy `descends`, `eligible`, `choices` and exported `eligibility`. Validate safe positive unique IDs, safe next cursor, parent positions and sex, origins including source/week, both registered founders, line ownership and unbroken transmission including birth-time origin lines. Stud IDs 21–27 are sire endpoints only. Preserve `maxHorses` and `allocationStop` in `rescue`, `breedingStop` and winning `bid` before any debit or mutation. Reflect blocked actions in `main.js:raceList`, `breed`, `lotDetail` and bid controls. Test 4,999→5,000, retired stock, unsafe cursors, rejected acquisitions without side effects, cycles, equal paths, missing/duplicate origins, retroactive lines and all 36 new pairs.
3. **Keep permanent facts, separate from ownership.** Port [3d4ab84](https://github.com/ThatMattCat/heirloom-downs/commit/3d4ab84fdc135ea59aefee68696e4b008f297ebc) and 9111620 selectively. In `src/career.js` retain safe weeks, `legacyRecord`, `flagLegacyGrade`, `foundLine` and pre-advance `settle` evidence. Move only the shared predicates, `checkFacts`, basic horse/annual totals and the non-purchase cutoff ordering check from `src/archive.js:validateArchive/checkCommands` into free validation. Keep ordinary save shape, prices, journal actions and upgrade cutoffs. Reject Legacy-only facts in v5. Keep `gradeEvidence` and `familyRecords` for aliases, first wins, lines, winning heirs, retirement, same-week order, full Cup history and free champion badges. Require a mature winning direct descendant of estate stock or proven inherited line. Racing needs three personal podiums including one graded. Preserve missing or implausible Legacy grades as unknown across reloads, use 1+ only after personal evidence, retain the original Cup entry rules. Never infer a personal Cup win from an estate trophy. Port the non-purchase portions of the cutoff, calendar, overlap, grade and first-Cup tests from `tests-archive.mjs` to `tests-family.mjs`. Test retired winners, capped logs, reused names, external sires, malformed dates, ordinary podium catch-up and reload after new evidence.
4. **Protect saves and replacements.** Carry the 9111620 `stored` WeakMap, `load`, `writeSave`, `store(career, previous)` and the [b3009b4 first-write correction](https://github.com/ThatMattCat/heirloom-downs/commit/b3009b40111c105bd6f3c3d583bd686f396becda) from `src/career.js`. Retain the 16 MiB UTF-8 file boundary and existing depth and field limits. In `src/main.js` preserve `checkCareer`, source-panel liveness after asynchronous reads, replay cancellation and confirmation in `#import`, and stage `careerAction` new/imported saves against the prior career before changing the live object. Reset selected course, parents and stale confirmation data only after success. Preserve play/export when first launch lacks storage. Exercise failed quota and retry, stale loaded and empty tabs, malformed files, cancellation, oversized import, no double write, migration and clean reloads. Port the storage assertions using ordinary career writes, without paid fixtures in the production bundle.
5. **Expose the free book and consistent labels.** Port the free `src/family-ui.js` renderers (`familyView`, `pages`, `escapeText`, `date`, `gradeLabel`) and 9111620 line-name search and accessible ancestry labels. Retain the [75ae24c](https://github.com/ThatMattCat/heirloom-downs/commit/75ae24cbc50e44d49eb254a80242c7573706fb70) `profileOrigin` lookup and `main.js:profile/train` changes. Keep parent names for homebreds and neutral training wording without changing `isFounder` or rates. Port `recordTabs`, `records`, `rememberPanel`, `restorePanel`, `openFamily`, `renderFamily`, `familyAction`, pedigree entry points, portrait fallback, modal focus, Tab/Escape and inert behavior. Use a fresh `familyRecords(S)` on entry, omit the archive caller and link callback. Keep free `.book*`, `.record-tabs`, mobile wrapping, focus-visible and reduced-motion rules from `src/style.css`, including the shared focus rules below the archive comment. Use recognition language without an invitation to buy. Exercise current/former/line search, paging, retired-only filtering, name escaping, hidden talents, names and drafts, dam/sire/plan, runner and selected race, scroll/focus restoration and no writes on browsing. Include the 75ae24c profile tests plus actual profile and training checks in both private builds.
6. **Prove the boundary and document it.** Update `tools/economy.mjs:fingerprint` with `src/family.js` and any other new simulation imports. Keep the historical worker, policies, fixtures, output schemas, `src/race-record.js`, `sim.js` and `talents.js` unchanged. Leave `src/estate.js` and `src/view.js` at main. Omit `archive.js`, `archive-ui.js`, `archive-room.js`, `recordLinks`, shop, pricing, quotes, gallery tour and bay controls, orders, `post` debits, `persistArchive`, rules 4 promotion/replay and gallery CSS. Exclude archive tools and experimental test modules. Check the graph from `src/main.js` and both private bundles for paid code, browser imports of tools or test fixtures and production DEV hooks. Update `README.md`, `BALANCE.md` and `HANDOFF.md` only for free behavior and verified evidence. Run the full free tests including historical pilot, quick and both historical grids. Compare all nine exports and run the private browser matrix. Do not publish `docs/index.html`.

**Unsupported saves.** Main's structural loader accepted a real rules 4 order in the comparison, while its replay rejected it. A free client should inspect raw data before an old migration can drop a journal or replace a book. Detect any own `book.archive` key including empty or malformed values, archive tuples even under older rules, rules 4, and unfamiliar versions or rules. Leave bytes and the current career intact, distinguish unsupported from corrupt data, and offer a byte-preserving export and guidance to use a compatible client. For a local unsupported slot, block automatic fallback, migration writes, starting over and import into that slot. A separate free slot would require an explicit design decision. Never strip orders, refund coins, reprice, reset cutoffs, down-convert to Legacy or grant Verified. Test real v5 orders and v4 Legacy bays, contradictory markers, unknown rules, and the presence of an older fallback key. A future reader capable of validating purchases would need a separately reviewed historical replay path.

**Separate v4 decision.** Keep the existing whitelist. [9c90cf8](https://github.com/ThatMattCat/heirloom-downs/commit/9c90cf8a168bacecbdb2c4ade6e4612f5df2ffa6) offered six mares and six stallions. Only IDs 1–3 with matching original features plus the existing parentage, generation, ancestry, auction and availability checks qualify today. Across the 36 genuine starts, both qualify in 2, one in 14 and neither in 20. An optional additional rule for documented v4 starts could require the historical pair structure, coherent acquisition IDs and a frozen matching stock signature for IDs 4–12. Check ID, sex, generation one, no parents, ancestors or auction, original availability and birth, coat, blaze, socks, style, preference, caps, budget, limit, curve, talent IDs, mutation and coat genes. Exclude mutable names, roster order, bond, trained skills, discoveries, wins and later lines. A private per-horse comparison matched all 72 original horses and rejected 864 single-field negative controls. It also accepted 72 copied signatures with changed mutable values. That is compatibility evidence only. A v4 marker can reflect earlier migrations, missing data or edits. Keep ambiguous cases unknown and never grant journal verification. Require tests for genuine progressed and renamed pairs, earlier three-horse stables, migration grace, acquired horses, collisions, missing fields, contradictory pairs, unchanged v5 and existing eligibility before any separately approved expansion.

## Earlier review at f46b762

**Phase 2 independent review follow-up · December 19, 2026 · split recommended, release on hold**

Matt approved Phase 2 implementation. That work is complete. The current review authorizes narrow verified corrections on [codex/family-records-archive](https://github.com/ThatMattCat/heirloom-downs/tree/codex/family-records-archive). Keep family records free. No PR, merge, publication, deployment, release split, eligibility change, new pricing experiment, player contact, analytics or Phase 3 is authorized. The commit carrying this checkpoint changes only this document.

### Current code and remaining verification

Seven more commits had landed since `5d20d53`. The follow-up started at [52b0b1d](https://github.com/ThatMattCat/heirloom-downs/commit/52b0b1df546885c619fb45db1a96fc52cc7596c4), 16 commits ahead of main and zero behind. The two commits after 39d805a changed documentation only. The protocol differs from planning commit 6704441 only in the approval and results introduction. All original economy policies, historical fixtures, race simulation and replay inputs for races still match main. [PR #1](https://github.com/ThatMattCat/heirloom-downs/pull/1) remained merged into main `26ea1155cb116158827eebc99d809908edfa0dc3`. No other PR, review, thread or PR comment existed. All three Pages checks on main succeeded. The tested source below was 17 ahead and zero behind, with a queued Claude suite and zero check runs. Check the latest tip separately.

[75ae24c](https://github.com/ThatMattCat/heirloom-downs/commit/75ae24cbc50e44d49eb254a80242c7573706fb70) is the latest tested source. Tree `b7865e9348bc5b8ef1d25244caf815c4c7581282`. The profile used to call every parentless horse a foundation horse, and the training text identified some uncertain Legacy horses as founders. The profile now uses journal registration or the existing Legacy book evidence. The training hint describes the rate without making a claim about ancestry. The patch and regression test affect only `src/main.js`, `src/family-ui.js` and `tests-family.mjs`. All three pushed blobs matched the tested files. No simulation dependency, training rate, save, eligibility rule, price, fixture or Pages output changed.

- Windows x64, Node 24.24.0, Three.js r180. The original 104 tests passed at 52b0b1d and **105/105** passed after the fix. The pilot and economy regression matched all 18 and 48 rows. Fresh two- and four-worker archive quick runs matched the published snapshot hash and each other on all four files. The 108-career historical casual sample on both Node 20.14.0 and 24.24.0 reproduced the same 324 snapshots and published hash, covering 25,323 starts.
- Reproduced the original free commit's duplicate-ID and uncertain-grade problems separately. The corrected code rejected both. All 36 historical v4 combinations from 9c90cf8 loaded with zero, one or two founders recognized in 20, 14 and 2 cases respectively. All 36 new pairs had both founders. No change to the whitelist.
- Across 37 seeds, 40 sale periods and three slots, all 4,440 maximum bids won. All 4,069 legal ties lost without a charge or new horse. Lower bids also lost. Three losses from a real career replayed successfully. The registered policy therefore never faces competitive bid losses. Checked 13,320 distinct potential initial foal and auction stream states. Different states do not make deterministic race paths independent.
- Six simulated UI navigation cases with the real action handlers preserved draft names, stable data and storage. A mocked storage failure and retry, rapid repeat, two same-week orders, replay cancellation, failed import, confirmed replacement and five clean reloads passed. Overwriting the fixture before startup restored the original balance, consistent with the previous report. This cannot assign a cause to the original incident. Ten altered careers failed replay. A synthetic 39-bay save round-tripped.
- Node scene tests used the actual gallery meshes, mock canvas drawing and forced portrait failure. Five viewport geometries, three camera angles and two display types gave 660 projections with the inscriptions and date plate in view at default zoom. All 4,180 monitored resources emitted disposal events. This does not establish real GPU memory use, readability or browser behavior.

### Independent pricing check on the same simulation sources

The full registered runs reported below predate this follow-up. The supplemental runs used Windows. The archive digest computed with the Linux reference metadata and the current simulation source hashes still matches 222e0c9. The historical and bridge designs have the same 2,880 comparable identities. On Node 24.24.0 I ran the archive career driver for the 16 historical controls at seed 1, pair 1, all eight policies and both collecting modes. The 48 projections matched the freshly generated historical quick snapshots field by field. This is a small verification of the bridge, separate from the full bridge CLI.

I independently repeated **all 2,304 primary casual-riding breeder careers**, covering the never and guarded arms, collecting off, all 32 seeds and all 36 pairs. Windows Node 20.14.0 used a private `Map.groupBy` compatibility helper for reporting. Nine workers simulated the careers and three workers resumed every checkpoint. All four ordered files matched. The subset snapshot SHA-256 was `7bd6e555ea694be6e07d3f7497a1524169463901021b3cddb76adf14c63c4ce5`. No missing or failed keys in this selection. The selection excludes the other 11,520 primary keys. No Windows checkpoints belong in a Linux run.

An independent Python pass checked compressed payload checksums, identities, 6,912 deadline rows, 552,960 opening decisions, 4,232,890 actions, 194,773 starts, 269 purchases and the six gates for this stratum. It reconstructed race earnings, first-title and Crown bonuses, costs, offer timing, paired cash and the 5,000 whole-seed resamples. The ordinary weekly inputs agreed until the first order and throughout for nonbuyers. Among 1,152 matches:

- All controls earned a family display. Guarded wing uptake was 176/1,152 or 15.28% with a 13.54–17.02% sensitivity interval. The second bay reached 93/1,152 or 8.07% with a 6.51–9.64% interval. Both fail. Removing any one seed still misses both floors. There were 822 without a payable offer, 154 priced out by the reserve and only 330 controls with any eligible 15,000 offer.
- Wing owners had a median 13 weeks remaining. Among the 59 who bought by week 216, 57 bought again, compared with 36 of the 117 later buyers. This selection cannot establish a marginal bay price effect or human demand.
- Every wing followed all three facilities. Paired first-homebred and generation-three winner incidence and sub-650 incidence were unchanged. Ordinary decisions differed in 126 pairs. In a separate comparison of the final snapshots, **121 careers hired less often** (179 fewer hires) and **nine ended with one fewer foal**. None hired more or produced more foals. These are exploratory outcomes. The 3,105,000 spent on displays coincided with 312,660 less ordinary spending and 19,161 less income, reducing paired final cash by 2,811,501 in total. Future safeguards should measure post-purchase breeding, hiring and replacement delays directly.

### Decision and next action

**Keep the combined branch on hold.** The free book warrants a separately verified candidate. Carry forward identity and allocation checks, Legacy facts and validation, stale-save protections, read-only navigation, accessible search and the profile correction. Do not ship 0df2493 alone. Keep uncertain Legacy identities unknown unless separately approved. Reject the 15,000 offer for rollout under the registered criteria. Hold the 5,000 bay. There is no isolated estimate of its price effect. Keep any future single-variable price proposal separate.

**Finish the review on Linux x64 with Node 24.24.0 before deciding on extraction.** WSL access was denied, private ZIP transfers failed at DNS, esbuild was unavailable and the browser could not open local test files here. This follow-up could not inspect the ZIP contents, run the Linux grids or rebuild and test the post-fix browser pages. Fresh Linux coverage here is zero. The earlier complete Linux run used the same simulation inputs. Read both private packets, Heirloom-Downs-Phase-2-Evidence.zip and Heirloom-Downs-Phase-2-Review-Checkpoint.zip. Run the [full command sequence](tools/archive/README.md#running-the-experiment), using nine workers for the two historical runs. Reconcile all 8,640 projections, raw traces and all 28 gates. Keep reference metadata and matching checkpoints separate from other runtimes. Rebuild with `node src/build.cjs --test` and `node src/build.cjs` only in isolated private copies. Repeat the browser matrix below for the current UI, especially the Legacy profile, auction and rescue labels, draft retention, keyboard and touch behavior, storage failures, import cancellation and clean reloads. Preserve the production entry point. After verification, present a free-only extraction plan for Matt's decision, including the uncertain v4 cases and compatibility with archive-bearing exports. No split implementation is authorized.

## Prior Phase 2 review at 52b0b1d

### Remote and reviewed code

- Check GitHub first. [PR #1](https://github.com/ThatMattCat/heirloom-downs/pull/1) merged at 18:10:41 UTC December 19. Main `26ea1155cb116158827eebc99d809908edfa0dc3` matches reviewed Phase 1 head `6b507f069ee9af6a2a4876dc7dd2e9841d8d1fb4` at tree `9559023a4427eb95586a43595c5cb40d105b8da5`. The old branch was absent. Only PR #1 existed, with zero comments, reviews or review threads. Main had three successful Pages checks. Claude suites on the previous tips were queued with zero runs. No live changes.
- Review started at `5d20d53dd45b10f827498f82e30a5ceef06de345`, documentation only since `d604e30e6e3de4a6335f3eb181b40f0855f03971`. Final tested source [39d805a](https://github.com/ThatMattCat/heirloom-downs/commit/39d805a7bc73a0c636e7dae6076e26f1451f128e) has tree `e5bba4700841528c75787fd570a20152567af0aa`.
- [9111620](https://github.com/ThatMattCat/heirloom-downs/commit/91116209e829637d3d3e7d18164f2bb48ca593f3) guards all three acquisition paths at the roster and ID limits, validates origins, dates, facts, spending evidence and historical cutoffs, protects sequential stale-tab saves and failed replacements, fixes line search, exposes the inscription to accessible controls and avoids walking every ancestry path to list candidates. [d3a1ff2](https://github.com/ThatMattCat/heirloom-downs/commit/d3a1ff22982510b7947e162dac58baa5100e0f0a) fixes normalized output directory hashes and rejects empty archive checks. [93df0b9](https://github.com/ThatMattCat/heirloom-downs/commit/93df0b9f7adbad9050571800471d59ba7d402518), [461412a](https://github.com/ThatMattCat/heirloom-downs/commit/461412adefaac4220f0b21f385466666815cceb2) and 39d805a fix long estate titles, tablet zoom and compact portrait framing. Browser-only changes since the CLI correction. No edits to historical policies, fixture files, race simulation, tariffs, production entry point or economy tuning.

### What was independently verified

Linux x64, Node 24.24.0. Read [independent findings and evidence limits](ARCHIVE_RESULTS.md#independent-review--december-19-2026), [design](FAMILY_RECORDS.md), [registered protocol](ARCHIVE_EXPERIMENT.md), [commands](tools/archive/README.md) and [historical benchmark](BALANCE.md).

- On 5d20d53, 94 tests passed. The nine frozen exports matched main. Fresh pilot and quick checks matched 18 and 48 rows. Fresh 2,880 paced and 108 casual historical careers reproduced both published hashes. Fresh archive quick runs matched across two and four workers. Resumed all original verified checkpoints on the matching digest `a9800025bb6b2d31df7c8ab2e8defce6bfad5fa74e59e97927b77c6d660440d5`. Repeated all four reports in each grid byte for byte, reconciled all 21,168 keys, and compared all 8,640 projected bridge rows with the newly simulated historical reference. Independent trace, policy and bootstrap audits reproduced all 28 estimates and both failures. The original private packet is Heirloom-Downs-Phase-2-Evidence.zip.
- Corrected engine digest `222e0c91139d75d13bb93081634c67fa334396e7306829c88018b8c6f36ad769`. 104/104 tests, 18 pilot, 48 historical quick and two fresh archive quick runs with all four reports identical. Nine frozen exports retained statuses. 30,420 pedigree comparisons included 72 equal shortest paths. Historical v4 coverage was tested with all 36 pairs. Additional synthetic tests covered 108 Legacy cases, 216 orders and losing bids. The original free commit alone fails duplicate identity and uncertain Legacy grade checks.
- Private builds of 39d805a matched SHA-256 `40455906b3327a8ba5a75827d56bb1cf185dc90ac96c27d1bbc09877bfdd3e56` (test) and `594a573bff9dce732907e13bc1473a7d3507925d2baef3e89fe523ab6775d7b4` (production). Offline Chromium 158.0.8127.0 on ANGLE SwiftShader covered desktop, emulated touch phone in both orientations, tablet, keyboard, accessibility tree, reduced motion, 150% text, 59 horses/24 bays, a synthetic 5,000-horse case, failed storage, replay cancellation, tampering, import, retirement and reload. Twenty post-warm-up cycles per desktop and phone showed stable resource counts. The recurring test initializer reproduced a stale reload before game code ran. One-time initialization and clean import passed. No physical hardware or actual assistive software. Sequential stale writes are guarded, simultaneous localStorage writes cannot be locked by this check.

### Completed reproduction on the corrected engine

For the 39d805a Linux reproduction, all requested simulation runs were complete. That review reported no missing, failed or unverified keys. The interruption during the fresh paced run preserved 592 verified jobs. All 1,776 rows in that subset matched the original by identity. Resuming without `--fresh` accepted all 592 and finished the other 2,288. Historical paced and casual hashes, archive quick, first bridge seed, bridge, primary and stress all match the [published hashes](ARCHIVE_RESULTS.md#reproduction-and-verification). The historical simulator fingerprint was `d7ccea2f571941df49fa62ab750baf00ebac2434d07e79f5b1d1fa9e91a9dbe4`. Only browser and gallery test changes separated the tested source trees during the historical run.

- Nine workers completed 2,880 paced and 108 casual careers. A four-worker paced resume matched the CSV, snapshots and summary byte for byte. The 12 archive quick careers were freshly computed with two and four workers.
- The corrected archive runs used 39d805a and eight workers. The 1,296-job first bridge seed was reused in the 6,480-job bridge. All 8,640 comparable records matched field by field. The 13,824 primary and 864 stress careers started from empty checkpoint sets. In total, 21,168 careers passed JSON round-trip replay, covering 63,504 snapshots and 2,450,496 starts. A three-worker resume of each full grid reproduced the four reports exactly. All reports matched the original private evidence. No older engine checkpoints entered the corrected simulation.
- The final arithmetic, trace and seed checks cover 23,218,771 actions, 17,164 orders and 28 estimates. The two failed gates were guarded casual-riding breeder wings at 176/1,152 and additional displays at 93/1,152. Every primary guarded wing followed all three buildings. Under casual riding, guarded nonbreeders recorded 15,010 more unsuccessful recruitment weeks than matched controls, despite zero sub-650 closes. No permanent lockout was observed. Human interest remains unknown. The private review supplement is Heirloom-Downs-Phase-2-Review-Checkpoint.zip. Generated reports and browser pages remain outside Git.

## Phase 1 review history

- **Corrected** — [d68c9e2](https://github.com/ThatMattCat/heirloom-downs/commit/d68c9e2f8c92dba11c4685b5bdc2d1bd9f7ed421) protects an in-place `--check` reference. Previously a failed comparison replaced the baseline and an identical retry passed. The CLI now compares before publishing. Tests cover repeat failures, event classes, hosted purses and missing late race times. Simulation inputs, policies and fixtures are unchanged.
- **Tests** — Linux x64, Node 24.24.0. `npm test` passed 61/61 before the fix and 62/62 after it. `node tools/fixtures/economy-pilot.mjs 1 1` matched all 18 rows. `npm run economy:check` matched 48/48 before and after. Three- and eight-worker quick reports were identical. Damage, a missing file, a misplaced checkpoint and a simulation source change triggered recomputation. A separate 16-career journal audit at pair 32, seed 57 reconciled 17,738 actions and 4,674 ledger entries with 48 snapshots.
- **Reproduction** — `npm run economy:full -- --workers 9 --fresh` replay-verified 2,880 continuous paced careers with 8,640 snapshots and 424,222 starts. Resuming with the corrected CLI reproduced all three reports byte for byte. Independent calculations from raw snapshots confirmed the grid, accounts, dates, percentiles, 14 comparisons and all three [measurement tables](BALANCE.md#ten-year-economy-benchmark). Both published snapshot hashes matched. Local reports stay ignored. No interrupted work remains.
- **Limits** — The 108-career casual sensitivity run verified 25,323 starts. The 16-career casual quick run overlapped three of those careers. Graded beat open on late weekly cash in 26/36 seed-1 matches under paced riding and 5/36 under casual riding. The grid reuses five fixed estate rolls. Breeders had a generation-three-or-later winner in 146/180 careers, ranging from 23 to 33 of 36 per seed. All 1,440 collecting-off paced careers bred horses. Just three won the Gold Cup. Archive demand, prices and access without breeding remain hypotheses. See [review findings](BALANCE.md#independent-review).

## Phase 1 acceptance criteria

1. **Use the game engine.** Add a headless Node runner under `tools/` with quick and full npm commands. Use `newSave`, real career actions, `makeRace`, `ride` at 60 Hz and `finishRace`. Apply milestones after each successful action, including grooming and construction in the same week. Each weekly decision must advance exactly once.
2. **Keep a historical check.** Run `node tools/fixtures/economy-pilot.mjs 1 1` for the default pair. Omitting both arguments covers 36 pairs, each tied to one seed. The six scripts are `casual`, `experienced`, `farmer`, `breeder`, `purse` and `noStaff`. Preserve their original behavior in regression tests. That pilot produced 216 careers, 648 snapshots and 30,822 starts. It measures scripted decisions.
3. **Separate the variables.** Add a selective trainer who saves for the gallop, hires for a specific six-week goal and feeds only the chosen horse. Add a racing specialist who targets scheduled graded fixtures. Cross all eight policies with all 36 founder pairs and the same five independent estate seeds (1, 6, 25, 57, 177), with optional collecting both on and off. Define which purchases count. Match riding inputs across race-choice comparisons and vary riding separately from estate seeds. Each riding preset covers 2,880 careers and 8,640 snapshots. Support reproducible subsets so long runs can resume.
4. **Record continuous careers.** Sample weeks 24, 120 and 240. Record income by event and finish, bonuses, expenses by category, time spent racing, weeks by action, first orchard affordability, building dates, first homebred victory and deepest winning generation. Capture events as they happen because in-game histories are capped. Include missed milestones and denominators.
5. **Prove correctness.** Add tests following repository conventions. Reconcile funds to opening cash plus earned less spent and check category totals. Verify every final JSON round trip with `verifyCareer`. A repeat run must reproduce the same rows in stable order. Run `npm test` and repeat the quick check. Run the full matrix before making balance decisions. Record exact completed subsets and any remaining commands if a run is interrupted.
6. **Report the decision.** In `BALANCE.md`, give commands, engine revision, sample sizes, median and 10th–90th percentile cash, and measured tradeoffs. Compare selective hiring to frequent and zero hiring. Compare graded racing to open farming and largest-purse racing. Use each career’s week 240 minus week 120 cash divided by 120 with collecting off, then summarize across matched careers. Also compare purse coins per simulated racing minute. Recommend one playable change for review.

## What follows the benchmark

Keep each change on its own branch from updated `main` after its dependencies merge. These are candidates for testing.

- **Phase 2** — See the [family records and optional archive proposal](FAMILY_RECORDS.md) and [experiment](ARCHIVE_EXPERIMENT.md). The earlier champion-only idea is a comparison route. Keep the six-week staff preview separate.
- **Phase 3** — Test a graded series first. Evaluate repeat-open payouts, low finishes in high-purse races and prestige eligibility separately. Target a 15% weekly advantage for competitive racing over the best repetitive route. Reject delays above two weeks in median casual orchard affordability or a drop above five percentage points in generation-three-or-later breeder winners by year ten.
- **Phases 4–5** — Test extra stalls and specialized facilities only if justified. Defer trading, stud income and international competition until exploitation and accessibility checks pass.

Preserve 2,500 starting coins and 4,100 after a clean first Clover win with both trophies. Keep free rest and racing, drill awards, emergency recovery, the shared 24-week year, training limits, inheritance and the 650-coin owned pairing. Preview costs and keep purchases optional. Before gameplay changes, save reference careers and test migration and replay across the exact journal action boundary. Check a private build on mobile and desktop before release.

## Finish every working session

1. Verify GitHub’s actual state. Resume unfinished work on its branch. If a PR needs review, check it and address concrete issues there. If it is ready, flag the merge decision for the owner. Never assume a PR merged. Avoid duplicate PRs, force pushes, direct writes to `main` and unrequested releases.
2. Replace **Current checkpoint** with the branch, tested revision, completed work, checks and outcomes, outstanding items and one next action. Include the PR link when known. Keep the update in the same change. If remote access fails, preserve a patch and say exactly what remains local.
3. End the reply with **one copy-paste prompt for a fresh chat**. Include the repository, branch, latest pushed SHA, PR URL and state if any, files to read, the single next task, its tests and boundaries. Require the next chat to update this file and return one successor prompt. Carry forward any missing checks. A fresh chat should need no previous transcript.
