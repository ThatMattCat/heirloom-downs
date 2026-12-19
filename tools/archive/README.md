# Reading the archive experiment

[Protocol and grids](../../ARCHIVE_EXPERIMENT.md) · [Career driver](career.mjs) · [Observer](observer.mjs) · [Racing-only policy](nonbreeder.mjs)

## Running the experiment

Use Linux x64 and Node 24.24.0 for reference comparisons. Start in the repository root. Keep the archive output directory separate from Phase 1. The bridge requires the complete paced snapshots with the published SHA-256. Stress reads the matching primary checkpoints. The default paths below keep generated data out of Git.

```sh
npm test
node tools/fixtures/economy-pilot.mjs 1 1
npm run economy:check
npm run economy:full -- --fresh
npm run economy:full -- --fresh --riding casual --policies farmer,purse,graded --collecting off --seeds 1 --out .economy/riding
node tools/archive.mjs quick --workers 2
node tools/archive.mjs quick --workers 4 --check .economy/archive-v1/quick/snapshots.jsonl
node tools/archive.mjs bridge --seeds 1
node tools/archive.mjs bridge
node tools/archive.mjs primary
node tools/archive.mjs stress
```

- Use `--seeds`, `--pairs`, `--policies`, `--riding`, `--collecting` or `--arms` for comma-separated subsets. The matrix processes whole seed blocks in protocol order, with a pool of workers per invocation. Reuse the same directory for successive subsets, then run the full batch to reconcile every key. Choose separate `--out` directories for concurrent invocations. Avoid running two writers in the same directory. Override the reference file with `--reference` and the primary checkpoint directory with `--primary`.
- Quick always recomputes. Other batches reuse only complete, verified, checksum-matched jobs. Use `--fresh` to recalculate the selection. Truncated or misplaced checkpoints and changes to the runtime, seed factors, engine or policies invalidate the affected jobs. Repeating a failed `--check` against the same snapshots leaves the previous reports intact. The manifest describes the latest attempt. An interrupted run can be resumed with the same arguments minus `--fresh`.
- Each batch lives in `.economy/archive-v1/<batch>`. Check `manifest.json` for revision, input hashes, runtime, elapsed milliseconds, expected and completed keys, errors and missing keys within the selection and the entire plan. A complete result requires `accepted`, `complete`, no errors and zero missing keys. Checkpoints are compressed in the careers directory. The four ordered report files are `snapshots.jsonl`, `careers.jsonl`, `traces.jsonl` and `summary.json`. Only the manifest includes runtime metadata. Do not add these private files to the browser or the repository.

## What a simulated week means

Each job follows one career for 240 weeks. The trace uses **one-based weeks**. Week 24 includes the first Gold Cup. Its closing snapshot includes the results and trophies from that race. A newly earned display can first be bought at the opening of week 25. The same rule at week 240 leaves no further purchase window.

At opening, the observer records actual Cup opportunities and considers one archive order. Next it runs the ordinary policy on the resulting estate. Only successful game actions enter the journal. Every such action triggers a milestone check, even when another action occurs in that week. The observer reads post-milestone cash before the next action. A race, workout, rest or birth ends the week.

- **Never** logs offers without buying. **Guarded** spends only with a 4,000 reserve. **Eager** can spend the full balance. Both purchasing scripts stop at two distinct subjects and at one order per week. These limits belong to the scripts.
- Breeder and casual wait for a family choice first. Nonbreeder accepts only racing choices. Otherwise, choose family before racing, ordered within each type by earliest qualifying action, then subject and founder IDs. A race has one stable runner, so the only simultaneous ties within a type are among multiple founders of the same winner.
- The original eight policies use the [Phase 1 scripts](../economy/policies.mjs) directly. The nonbreeder follows the [registered policy](../../ARCHIVE_EXPERIMENT.md#dedicated-nonbreeder), including Cup priority, prospective feeding, workouts, the 4,000 operating reserve and no breeding. A legal, affordable maximum auction bid **always wins** under this engine. The highest rival is one increment below the maximum. Insufficient funds and lack of available lots can still delay recruitment. Lower losing bids are tested separately.
- Scripted uptake measures affordability and the effects of these purchasing rules. It cannot measure demand. The nonbreeder also changes training, recruitment and race selection, so a difference from the graded specialist cannot isolate breeding.

## Snapshots

Each row preserves the original Phase 1 fields and adds `batch`, `arm` and `archive`. Only the original-policy, never-buy bridge rows have exact Phase 1 counterparts. In all arms the expense check is

```text
spent = sum(expenses) + archive.wingSpend + archive.baySpend
cash = opening + earned - spent
```

The three cumulative rows are taken at 24, 120 and 240 completed weeks. Each carries the **final** JSON round-trip replay status. Do not sum cumulative rows. Inside `archive.dates`, missing facts remain null.

| First event | Fields |
| --- | --- |
| Family | `homeWin` is a homebred win. `original` and `line` are wins eligible through an estate founder or inherited line. A single pair can support both. `family` is either route. `gen3` requires a generation-three-or-later winner. |
| Racing | `threeWins`, `graded` and `standard` each refer to one horse. The standard requires three podiums including one graded. `cupLegal` requires legal entry in a Cup week, while `cupStart`, `cupPodium` and `cupWin` require actual results. |
| First wing | `earned` is any eligible choice. `choice` is the first policy-compatible choice at opening, regardless of money. `cash15` and `cash19` track 15,000 and 19,000 while the wing is unowned. `joint15` and `joint19` require cash and any earned choice after an action. `offer15` and `offer19` require cash and a compatible choice at opening. `wing` is the actual order. |
| Additional bay | After the actual wing, `second` requires another eligible subject. `cash5`, `cash9`, `joint5`, `joint9`, `offer5` and `offer9` use the same timing as for the wing until the second purchase. The thresholds are 5,000 and 9,000. `bay` is the second order. |
| Unrestricted balances | `ever15` and `ever19` continue through week 240, even after a wing purchase. `ever5` and `ever9` start immediately after a wing purchase and continue even after a second order. For example, an eager buyer could reach 19,000 for the first time after buying the wing. |
| Bundle comparison | Only for never-buy careers, `two` requires two distinct eligible subjects. `bundle20` and `bundle24` also require 20,000 or 24,000 simultaneously. No bundle is sold. |

Other fields count distinct eligible heirs, ordered family pairs, inherited lines with a winning carrier, named-line founders with wins and runners meeting the standard. `cupStandard` and `cupLegal` count distinct horse-weeks. The former includes retired qualifiers. `cupDeclines` counts weeks with legal candidates and no Cup start. `finishes` counts starts at each placing from first to eighth. `below650` and `zero` count closing weeks. `noLegalRace` counts weeks when no horse could enter the unrestricted Clover Sprint in any observed pre-advance state. No hypothetical feed is applied to that measure.

`recruitMisses` counts unsuccessful attempts to reach three runners by the nonbreeder, including weeks without an affordable lot. `bidLosses` counts only actual losing bids. `firstFoal` stores ID, sex, mutation flag and variation description when a foal exists. `decisionPath` is SHA-256 over the ordered per-week JSON command arrays, including archive orders and race controls, excluding race results and seed metadata. For first divergence in ordinary actions, the final row's `weekly` field encodes 240 consecutive 12-byte SHA-256 prefixes in base64, one per week, excluding archive orders. These signatures compare choices. They cannot establish identical estate outcomes.

## Compact traces

Action ordinal 1 is the first journal command. An opening record uses the number of commands **already completed**, starting at 0. Consult the decision week to distinguish an opening from the preceding close.

| Array | Tuple in storage order |
| --- | --- |
| `actions` | One row per ordinal. Week, journal command, second command field or null, debit, total income including trophies. Races append course ID and place. Bids append maximum, win flag and acquired horse ID or null. |
| `milestones` | Week, ordinal, array of newly earned titles. |
| `decisions` | Week, opening ordinal, next slot, kind, subject ID, founder ID, price, opening cash, reserve, reason, actual debit, resulting cash. Unavailable choices use nulls. `order` is the only charged decision. |
| `qualifications` | Week, ordinal, kind, subject ID, founder ID, estate founder flag, inherited line index or null, course ID. |
| `first` | Week, ordinal, date key, then supporting IDs or course where applicable. The same ordinal in `actions` identifies the event. |
| `cupWindows` | Week, ordinal, changed horse states as pairs of ID and blocker mask. Reset at each Cup week. Opening contains all horses. Each successful zero-week action adds a row, even when no status changed. |
| `cupDeclines` | Week, final ordinal, eligible horse ID, other Cup starter or the selected weekly action. This trace includes individual candidates passed over for another starter. A nonbreeder missing an entire legal Cup week fails the run. |
| `recruitment` | Nonbreeder decision week, ordinal, result of the recruitment attempt. |

For each Cup horse, add 1 for retirement, 2 for immaturity, 4 for required recovery, 8 for energy below 45, 16 for fewer than three podiums and 32 for no graded podium. Zero means a legal start. The driver checks the mask against the game's actual entry check and checks the sporting bits against permanent eligibility. A runner can meet the standard on its last start even if it retires on settlement.

## Reading the matched report

[Report code](report.mjs) · [Statistics](statistics.mjs) · [Decision rules](../../ARCHIVE_EXPERIMENT.md#decision-gates)

In `summary.json`, the top-level totals count experimental jobs in this batch. The stress report also shows the corresponding primary controls and counts those separately. Each `strata` entry groups one policy, riding preset, collecting mode and arm. Read one deadline at a time.

- `dates` gives the number and percentage reaching each event, misses and conditional P10, median and P90. `policyEarned` uses the first qualifying subject of the kind the script accepts. `rates` includes careers that ever closed below 650 or at zero. First-foal characteristics there use all careers as the denominator.
- `values` summarizes cash, spending, action counts, racing performance and other measurements. A rate without racing time is null. Late rates use weeks 121–240. `cup` distinguishes starts per legal horse-week, starters among careers with a legal opportunity, and winners among starters. In never-buy arms, `alternatives` counts careers lost or gained by changing just the qualification test on the observed path.
- `offers` reports closing shortfalls among nonbuyers and the extra bay among wing owners. Its qualification-to-offer waits include careers reaching both events. A first wing offer requires the script’s preferred type, so an earlier earned choice can be of a different kind.
- `comparisons` subtracts control from treatment for each matched career before summarizing. On-minus-off subtracts those matched differences again within the same founders and seed. `changesPP` reports percentage-point changes. `cappedWait` uses the deadline plus one for each miss. `attribution` gives sums across matched careers. Changed cash equals changed earnings less changed ordinary spending and changed archive spending. `divergence` distinguishes the first changed decision from the first changed ordinary decision.
- `bySeed` arrays follow `seedIds`. Each range gives the median across seeds and identifies one seed at each extreme. Only a complete primary batch receives formal decisions. `gates` includes the point estimate, relevant worst seed and 95% interval from 5,000 whole-seed resamples. Bridge equivalents are descriptive. The two orchard wait limits use the default week-240 horizon, while purchase incidence uses week 120. Inspect the separate correctness and browser checks before considering release. Scripted decisions and seed intervals provide no estimate of human demand.
