# Phase 2 · Can players earn and afford the archive?

**Experimental design · December 19, 2026 · implementation approved by Matt**

Read the [product and replay contract](FAMILY_RECORDS.md) first. The new measurements here use the unchanged [Phase 1 merge](https://github.com/ThatMattCat/heirloom-downs/commit/26ea1155cb116158827eebc99d809908edfa0dc3). The following protocol was fixed before the experiment. See [measured results and decisions](ARCHIVE_RESULTS.md) and [the handoff](HANDOFF.md).

[Evidence](#evidence-from-phase-1) · [Sample](#controls-and-sample) · [Policies](#weekly-policies) · [Metrics](#qualification-and-affordability) · [Decision gates](#decision-gates) · [Verification](#verification-before-review)

## Evidence from Phase 1

[The published reference](BALANCE.md#ten-year-economy-benchmark) covers 2,880 verified paced careers, 8,640 snapshots and 424,222 starts. All 1,440 collecting-off careers bred a foal. Three of those careers won the Gold Cup. The breeder’s 146/180 generation-three-or-later winners varied from 23 to 33 of 36 across five estate seeds. Under the separate seed-1 riding check, graded beat open on late weekly cash in 26/36 paced matches and 5/36 casual matches.

### Additional measurement on the merged engine

The following subset asks how different **starting the Cup**, **winning it** and **holding the proposed price** can be. It repeats existing cells, so it adds no independent careers to Phase 1. Linux x64, Node 24.24.0, unchanged scripts, all pairs and the five reference seeds, paced riding, collecting off.

```sh
npm run economy:full -- --collecting off --policies graded,breeder --out .economy/phase1-access
```

| Policy | Completed weeks | Careers with a Cup start | Cup starts | Cup wins | Cash ≥15,000 | Cash ≥19,000 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Breeder | 24 | 0 | 0 | 0 | 0 | 0 |
| Breeder | 120 | 17 | 19 | 0 | 1 | 0 |
| Breeder | 240 | 29 | 34 | 0 | 124 | 86 |
| Graded | 24 | 180 | 180 | 0 | 0 | 0 |
| Graded | 120 | 180 | 900 | 0 | 180 | 180 |
| Graded | 240 | 180 | 1,798 | 0 | 180 | 180 |

Each row has 180 careers. At each snapshot filter `events` to `id === 8`, count careers with at least one such start, sum starts by finish, and count rows at each cash threshold. Never add successive snapshots together. The higher threshold leaves a 4,000 reserve. The run verified all 360 careers, 1,080 snapshots and 57,540 starts. Resuming all checkpoints reproduced the three reports byte for byte. Ordered `snapshots.jsonl` SHA-256 was `0123aefc79b6a5759a5a2e61dc6f3c94fb0430c803df0117d9429168473b8557`.

**Implications.** Every graded career cleared the sporting requirement and took a start in year one. The script skips training and 1,779 of its 1,798 Cup finishes were eighth. A Cup victory would have excluded every career in both groups. The 29 breeder starters are only a lower bound on breeders who earned the sporting standard. Their other decisions could prevent a start. All 360 careers bred horses. Neither group answers the racing-only question.

At year ten the exact median balances were 18,655.5 for breeders and 170,472 for graded specialists. At year five just one breeder had 15,000 on hand. A point-in-time balance cannot establish first affordability, simultaneous eligibility, the effect on future breeding or a desire to purchase. Keep family history independent of money. Test the sporting requirement for racing displays and honour an actual win separately.

## Decisions to test

1. Can a breeder earn a founder and winning-heir display under the proposed kinship rule? How often would requiring a registered inherited line exclude that player?
2. Can a career with **no breeding** reach the racing standard under both control presets? How many qualified horses actually have a legal Cup opportunity, start, place and win?
3. At 15,000 for the furnished wing and 5,000 for an extra bay, when can the first and second displays be commissioned without compromising progression? What other spending changes?
4. Can players find the record book, understand permanence and distinguish free history from the purchase? Does anyone choose a display when they can keep the money or spend it elsewhere?

Simulations answer the first three under the specified policies. Only observation of real voluntary choices can inform the fourth. Freeze the protocol, seed list and thresholds before collecting Phase 2 outcomes. Identify any later alteration as exploratory and use a new untouched sample before a pricing decision.

## Controls and sample

**Reference gate.** Use Linux x64 and Node 24.24.0. Preserve the eight original policies, five seeds, pilot, quick fixture, output schema and [published hashes](BALANCE.md#sensitivity-and-reproduction). Run the original quick check, full paced grid and 108-career casual sensitivity selection with an empty output directory or `--fresh`. Require exact equality of the ordered Phase 1 snapshots under the new engine when no archive actions occur. A changed source fingerprint is expected when engine files change. The historical reference itself stays pinned.

**Experiment.** Every row below crosses all 36 mare/stallion pairs in [matrix order](tools/economy/matrix.mjs). Each job starts from `newSave` and advances once per decision to 240 weeks, sampling at completed weeks 24, 120 and 240. No resets between snapshots. The reference exercises above are separate verification runs.

| Batch | Seeds | Policies | Riding | Existing collecting | Archive orders | Careers |
| --- | ---: | --- | --- | --- | --- | ---: |
| Bridge to Phase 1 | 5 original | Eight original + `nonbreeder` | paced | off and on | never, guarded | 6,480 |
| Primary sensitivity | 32 new | `casual`, `breeder`, `nonbreeder` | paced and casual | off | never, guarded | 13,824 |
| Reserve stress | First 8 new | Same three | paced | off | eager only | 864 |
| **Total planned** | | | | | | **21,168** |

That is 63,504 planned snapshots. The bridge’s 2,880 original-policy never-buy careers must reproduce the corresponding Phase 1 rows, field by field on their original schema. There is no historical `nonbreeder` comparator. The fresh sample has **1,152 careers per policy, riding preset and arm**, with 32 seed blocks. The stress sample reuses the exact matching never and guarded controls from the primary run. Do not count those controls twice.

Use the bridge to examine how collecting interacts with the archive, including the paired difference `(guarded − never) on − (guarded − never) off`. Existing collecting means colours, bronze and hosting as defined in [policies.mjs](tools/economy/policies.mjs). Hosting can replace a racing week. Keep those policies unchanged. Report the bridge and new seeds separately. Test prices on the primary sample. The stress batch tests a spending rule at the same price.

### Seed selection

Use this fixed, outcome-independent sequence. For successive decimal integers starting at 0, hash UTF-8 `heirloom-downs/phase2/archive/v1/` followed immediately by the integer without padding or newline. Read the first four digest bytes of SHA-256 as an unsigned big-endian integer, mask with `0x7fffffff`, skip 0, 2147483647, the five original values (1, 6, 25, 57, 177) and duplicates. Stop after 32 accepted draws. Keep the following order.

```text
1580940696, 1360810144, 392405236, 240696355
10817390, 68308337, 1675754743, 2069965746
932508687, 1820558961, 2044130919, 493063279
630856173, 1766311872, 882300364, 810375737
1729737190, 1667558596, 346490918, 1793665740
571676010, 1979762102, 1931995350, 1351403293
1105829458, 1010748533, 1904315595, 657119313
2141297111, 1926813713, 357697604, 1226562823
```

The SHA-256 of the decimal list joined by commas without spaces or a terminal newline is `93eedcd0a93aa485efd72debd0206b217b466af4100eb6670ab881b8e4025af9`. Test the generator against both list and digest. Never replace an unfavourable seed. Record first foal sex and mutation where applicable, auction participation, distinct action paths and variation within and between seeds.

This widens coverage from five selected estate streams. Estate seeds affect foal and sale rolls. Race fields, gates and simulation use calendar, fixture and start data. A runner with no seed-dependent choices can follow the same path across seeds. Compare paired outcomes within a seed, retain all founders as a fixed census, and report identical decision paths excluding seed metadata. More repeated paths imply less information about sensitivity.

## Weekly policies

### Dedicated nonbreeder

Implement only in the Node experiment. The strategy is a racing stable that develops purchased and replacement runners. Give it an explicit opportunity to contest the Final. It differs from Phase 1’s graded script in training and recruitment as well as breeding, so comparing those scripts cannot isolate the causal effect of breeding.

1. After the common archive decision, call `rescue` if all runners have retired, before ordinary spending. Groom each available active horse once for 6. Try only the first missing building in gallop, barn, orchard order with a 4,000 reserve. No staff, inspections, breeding services or founding lines. With collecting on, shop for colours and then bronze before bidding. Use the existing six-week and annual rules with the 4,000 reserve for colours and the existing 35,000 threshold for bronze.
2. If fewer than three nonretired runners remain, consider unsold lots in slot order 1, 0, 2. Bid the displayed maximum `lot.top` on the first affordable lot leaving 4,000. At most one bid per week. Never read `rival` or hidden traits to choose. Rebuild the candidate list after a win. A failed bid or insufficient cash never triggers breeding.
3. Rank ready horses by `sum(h) + 0.15 × energy − 0.65 × fatigue`, then ascending ID. In Cup week, prefer a legal event 8 start before training or ordinary racing. Rank Cup candidates by projected score after the following legal feed, then ascending ID. Evaluate one prospective feed per candidate without mutation, using orchard effects and leaving 4,000. Use orchard mix below 65 energy, rolled oats from 65 through 87 and none otherwise. For the Cup allow an unassisted legal start even if no feed is affordable. Execute only the selected feed, then recheck `cannotRace`. On other weeks, before workouts, use Phase 1’s collecting-on Invitational rule with the same thresholds, tier and title. Pick the highest-ranked ready runner by current score with no stop reason and ≥75 energy. If there is no legal commission, continue.
4. Otherwise, when zero-based `s.week % 3 !== 0` try one intensive three-hit workout on the highest-ranked legal runner with energy ≥30, fatigue <38, drills and headroom. Prefer a nonrepeated skill, then lowest current value, then stat index. Skip zero gains. If no workout is chosen, evaluate regular races. Require fatigue <50 and projected energy ≥80. Prefer legal graded fixtures, then opens, then age events. Within each class choose the lowest course level, then preferred surface, higher projected runner score, lower horse ID and lower course ID. Feed only that starter as above. If no race is chosen, rest the lowest-energy active horse, breaking ties by ascending ID.
5. Apply `awardMilestones` after every successful action. Use the existing ride presets unchanged, including straight steering, burst steps and 60 Hz inputs. Assert **zero** foals, breed actions, pairing fees and homebred winners at all checkpoints and in final replay. Count bids, wins, failed recruitment attempts, rescues and weeks with no legal race. Test an all-retired zero-cash estate separately.

### Purchasing rules

All arms have the same free records and eligibility observer. At the **start of each decision week**, before rescue, grooming, shopping or any other action, evaluate the archive once using the previous settled state. Log opportunities even if the policy declines. This fixed order isolates competition with other spending. Each order uses the game action, never a synthetic debit. After any order, run that week’s ordinary script with the actual balance.

| Arm | Behaviour |
| --- | --- |
| Never | Make no archive purchase. Observe all qualifications and hypothetical offers. This is the paired counterfactual. |
| Guarded | Purchase the first eligible, unowned choice when cash covers price plus 4,000. Consider at most one order per week and a maximum of two displays per career. |
| Eager | Identical choice order and two-display limit, with no buffer. This isolates reserve sensitivity. |

For `breeder` and `casual`, wait for a family display first. For `nonbreeder`, commission only racing displays. For other policies prefer a family choice, then a racing choice, without waiting. After the first order, breeding policies prefer family then racing without waiting. Require a different subject for the second and skip subjects already displayed, so a second founder for the same heir does not manufacture demand. Rank within type by earliest qualification action, then subject ID and founder ID ascending. The two-order cap, reserve and preferences are script choices only. The game has no two-bay cap or automatic spending.

A weekly action begun in week 24 can earn a display for the first purchase decision in week 25. Report qualification on the earning week. Snapshot the settled career before the next decision. Week 240 outcomes count as achievements and closing affordability, with **no week 241 order**. Keep missed deadlines visible.

## Qualification and affordability

Collect events as they happen. The capped UI histories and the aggregate Phase 1 snapshots cannot reconstruct these dates. Keep an action ordinal and one-based decision week for each event. Preserve the horse IDs needed to audit the first transition.

| Measure | Definition and denominator |
| --- | --- |
| Family | First homebred win, eligible original-founder pair, eligible inherited-line pair, either family route and first winning generation ≥3. Report distinct heirs, pairs and lines. Separate a founder’s own wins from inherited carriers. Use all careers for each incidence. |
| Racing standard | First horse to reach three total podiums including a graded podium, counted even if the finish triggers retirement. Record horse, week and source. Do not claim an entry. |
| Cup opportunity | At each live week 24, capture who meets the permanent standard and who passes `!cannotRace(s,h,meeting(s,8))` at opening and after each successful zero-week action, including actual feed. Count a distinct horse-week once. Record retirement, immaturity, energy, recovery and the missing podium conditions separately. Do not feed a horse just to measure eligibility. |
| Cup participation | Actual event 8 starts, podiums and wins by horse, opportunity, career and start. Report career incidence among all, starters among those with a legal chance, winners among starters, and finish distribution across starts. A repeated entrant is one career. Audit against final replay and the stable’s Gold standard trophy. |
| Alternatives | In never-buy trajectories score three wins of any type, at least one graded podium, the proposed standard, legal Cup opportunity, Cup start, Cup podium and victory. For family compare original ancestry, inherited line and generation ≥3. Report by deadline and how many the stricter rule excludes. These observations hold choices fixed. A different live threshold would need new matched careers. |
| First wing | First cash ≥15,000, first cash ≥19,000, first earned choice, first simultaneously earned and affordable at each threshold, first policy-acceptable offer, first order and first displayed subjects. Distinguish transient balance after an action from an offer at the scheduled decision point. Report closing shortfalls and elapsed weeks from qualification to an offer. |
| Extra bay | After a real wing order, separately record a second distinct eligible subject, cash ≥5,000 and ≥9,000, joint opportunities and the second order. Report per all careers and per wing owner. In never-buy, show two distinct choices and simultaneous cash ≥20,000 or ≥24,000 only as a one-time bundle comparison. |
| Opportunity cost | Archive spend, closing cash, weeks closing below 650, weeks closing at zero, orchard affordability and actual purchase, all building dates, first homebred victory, deepest winner, generation ≥3 success, hires, auction spend, replacements, other collecting, starts, rest, training, base purse per minute and late weekly cash. Track displacement of other purchases and first divergence from the paired control. |

When recording the sporting standard, do not use `requirement` alone. It also checks availability and retirement. Check results for the settling runner before relying on the next week’s state. Evaluate the next week’s opportunities only when that decision exists. In the nonbreeder script, failing to take an observed legal Cup opportunity needs a recorded reason. Audit each declared nonbreeder against its replayed origin sources and command sequence.

### Analysis rules

- Match on batch, pair, both founder IDs, seed, riding, policy and collecting mode. Compare **guarded minus never** within each matched career before aggregating. For reserve effects compare eager minus guarded on the fixed overlapping seed subset. Use one row per key and deadline. For off/on interactions, also vary the collecting factor as specified above. A changed acquisition path after spending is part of the effect. Never select only actual buyers for the primary comparison.
- Require exactly the planned key set, no duplicates, three snapshots and a verified final JSON round trip per career. An unqualified, broke, retired or winless career is a valid outcome. Keep it in the denominator. Give each deadline’s reached, missed and total counts, rates and paired changes in percentage points. Leave missing dates null. Show conditional medians and P10–P90 with their reached count. For comparisons of waiting time at horizon H, use the event week or H+1 if unreached and label it as capped wait. Do not substitute a successful week for a miss.
- A crash, timeout, incomplete checkpoint, accounting failure, invalid job or failed replay is a technical error. Preserve the key and error, stop acceptance, repair and rerun that exact job or its affected grid. Never silently exclude it or redraw a seed. Zero racing seconds make the corresponding purse rate undefined. Keep those careers for the other metrics.
- Retain [Phase 1 report conventions](tools/economy/report.mjs), including linear interpolation at `(n − 1) × p`, late weekly cash per career `(cash240 − cash120) / 120` and base purse per minute excluding bonuses. Reconcile `cash = opening + earned − spent` and category totals. Attribute the difference between paired closing balances to changed earnings, changed non-archive spending and archive debits. Do not equate the balance difference with the sticker price.
- For each policy and riding stratum publish per-seed rates and paired effects, median, range, worst seed and pooled estimates. For primary decision metrics resample **whole seed blocks**, retaining all 36 pairs and matched arms, with replacement 32 times per replicate for 5,000 replicates. Use a separate deterministic stream from SHA-256 of `heirloom-downs/phase2/bootstrap/v1/` plus successive decimal draw indices starting at 0. Use the first byte modulo 32 as the zero-based seed position. Apply the same draws to all primary strata. Recompute estimates from each resample and report the interpolated 2.5th and 97.5th percentiles. Give the point estimates too. These intervals describe sensitivity to selected estate streams, without representing human uncertainty or independent race rolls. Use descriptive comparisons only for the five- and eight-seed samples.

## Decision gates

The cutoffs below are **proposed design tolerances**. The access floors aim for a broadly achievable goal. The affordability floors allow the archive to stay a late luxury. The two-week and five-point limits protect early access and long-run breeding. Evaluate the fresh primary sample separately for each riding preset. Report the old-grid comparison alongside it. A strong paced result cannot cancel a weak casual result.

| Decision at week 240 unless stated | Pass condition | Action if missed |
| --- | --- | --- |
| Correctness and free access | 100% of required checks, preserved reference rows and hashes, every planned job verified, zero lost records, accidental orders, duplicate charges, negative funds or replay mismatches | Block affected work. A defect in the paid portion need not prevent a separately verified free release. |
| Family access | ≥80% of never-buy breeders earn a family display | Inspect founder evidence, line inheritance and policy behaviour before revising the rule. |
| Racing-only access | ≥70% of never-buy nonbreeders reach the sporting standard | Evaluate one graded podium and three career wins from the recorded alternatives. Do not change racing rewards. A victory-only gate needs at least the same access floor and a separate review. |
| Wing viability | By decision week 240, ≥30% of guarded breeders commission a family display and ≥50% of guarded nonbreeders commission a racing display, each out of all careers in that stratum | Separate failed qualification, price shortfall, reserve and policy deferral. Reject the current offer for wider rollout and test one variable in a subsequent proposal. |
| Second bay | ≥10% of all guarded careers in **each** of the breeder and nonbreeder groups commission two distinct subjects | Hold the 5,000 expansion for review. Check the second-subject constraint and time available after the wing before inferring a price problem. |
| Early game | Casual guarded vs never median paired capped wait for both orchard affordability and purchase increases by ≤2 weeks. Purchase incidence by week 120 falls by ≤5 percentage points. | Investigate displaced purchases. Affordability alone is a weak safeguard because the wing costs more than the orchard. |
| Breeding | Guarded vs never breeder generation-three-or-later winner incidence and first-homebred-win incidence each fall by ≤5 percentage points | Reject this spending policy or tariff. Compare each arm to its own matched controls, alongside Phase 1’s 146/180 reference. |
| Recoverability | No blocked career. In each primary policy, the share ever closing a week below 650 increases by ≤5 percentage points under guarded orders. Free rest, open starts when fit and rescue remain possible. | Inspect reserves and lost recruitment. Report eager-arm harm independently. |

A point estimate beyond a limit fails that gate. If the point passes but the primary seed interval crosses a limit, mark the decision inconclusive and seek more independent evidence before rollout. For binary safety checks, one failure blocks review regardless of averages. Report voluntary interest separately. Never compensate for a miss by retuning payouts, choosing convenient seeds, changing the baseline or hiding a stratum.

## Implementation and verification plan

All commands referring to `tools/archive.mjs` are proposed interfaces. Keep this runner and new Node modules outside the browser. The original `matrix()` admits only the five reference seeds. Do not widen its default domain, add a ninth default policy or add zero-valued fields to its snapshots. Use a dedicated job generator, policy adapter, expense classifier and report schema. Reuse the exact game actions and Phase 1 riding and milestone sequence. Any shared extraction requires byte-identical results from the original commands.

| Proposed command | Required behaviour |
| --- | --- |
| `node tools/archive.mjs quick` | Pair 1, seed 1, breeder and nonbreeder, both riding presets, collecting off, three arms. Recompute 12 careers and 36 snapshots. |
| `node tools/archive.mjs bridge` | Run or resume the historical crossing. Diff the original no-order fields against the corresponding full reports. |
| `node tools/archive.mjs primary` | Run or resume the fresh paired grid. Support canonical subsets by seed, pair, policy, riding, collecting and arm. |
| `node tools/archive.mjs stress` | Run the extra eager cells, then require the matching primary keys before comparison. |

- Isolate `.economy/archive-v1/<batch>/` from historical outputs. Include protocol, batch, exact seed, pair and IDs, policy, riding, collecting, order arm, pricing version, runtime and all relevant source hashes in checkpoint identity. Include any new imported game module in the reference runner’s fingerprint as well. Keep checkpoints only for complete, verified careers. Publish atomically, preserve failed check references, support `--fresh`, `--workers`, `--out` and resumable canonical subsets.
- Write a manifest with expected and completed keys, revision, runtime, source digest, seed digest, job factors, errors and elapsed time. Keep ordered per-career summaries and cumulative snapshots, action-week observations and matched reports separate. Give the archive its own expense category split into wing and bays. Include zero-debit rejections, actual price, cash before and after, reserve and reason for deferral. Preserve source order across worker counts. Keep runtime and elapsed metadata outside byte-comparison payloads.
- Run the quick slice and one bridge seed before committing machine time. Measure throughput and storage first. Split full work by complete seed blocks with separate output paths for concurrent runs. Only aggregate after reconciling the complete manifest. A partial run is exploratory. Record exact missing keys, reproducible commands and the tested commit in [HANDOFF.md](HANDOFF.md). Never claim the entire experiment from a quick run.

### Verification before review

Add `node:test` and `node:assert/strict` cases to [tests.mjs](tests.mjs). Use real inputs and a replayable career for end-to-end results. Synthetic objects can test isolated predicates or arithmetic, never measured outcomes.

| Area | Minimum acceptance cases |
| --- | --- |
| Identity and history | All 36 starting pairs, multiple generations, inherited and later-founded lines, multiple paths to one ancestor, siblings, unrelated winners, hired sire, auction, rescue, waiting foal, retired subjects, repeated and reused names, original and current aliases, no talent leaks, inconsistent Legacy estimates, post-migration grade evidence and long generated names. Exercise a deep graph and the 5,000-horse limit without recursion failure. |
| Qualification | Two podiums including a graded one, three without a graded one, three with one, spread across two horses, a hosted win, a graded result before retirement, off-card status, unfit week 24, legal declined entry, loss, win and a champion other than the selected horse. Test a result older than the last 50 and distinguish Crown Fire from the Cup. |
| Purchase and accounting | 14,999 / 15,000 and 4,999 / 5,000, first display included, both types first, repeat key, stale slot, double tap, different founders, different subjects, same-week purchases, invalid IDs, cancelled preview and quota failure. Check exact funds, yearlies, 80-entry rollover, trophy count, stars, unchanged RNG, week, art and race state. |
| Survival and replay | v1–4 Legacy and v5 rules 1–3 reference saves, migration twice, same-week rename before and after commission, first rules 4 action, later orders, next workout and birth across each cutoff, retirement, reload, export, verify and import. Mutate action order, extra keys, type, ID, fee, ledger, name, date, future win, origins, rule or slot one at a time. Require rejection of impossible histories and no replacement of the current stable. |
| Simulation | Matrix counts, seed digest, zero breeding, bid failure and rescue, weekly advancement, same-week milestones, event order, clock rollover, no purchase after week 240, capped waits, null rates, independent recomputation of counts and paired estimates, no missing or duplicate jobs, changed source invalidation, corrupted cache, repeated failed in-place check, identical fresh and resumed reports with different workers. |
| UI and tour | Archive stop only when owned, stable ordering across all facility masks, no loss of Legends or Fountain, one active bay, no scene growth after repeated visits, correct focus and names, no state change after preview or browsing. |

Run `npm test`, `node tools/fixtures/economy-pilot.mjs 1 1`, `npm run economy:check` and the original full and sensitivity gates. Confirm 18 pilot and 48 quick rows. Check the separate archive quick run twice. Compare a sample of raw action traces and debits against independent ledger calculations. Require successful JSON verification for every experimental career.

**Private browser validation.** After implementation only, run `node src/build.cjs --test` (private `src/test.html`) and `npm run build` in an isolated checkout for a production-equivalent offline check. The normal build writes the tracked Pages entry. Do not publish it, commit the test page or hand-edit generated HTML. Keep any release artifact decision separate. Check bundle inputs for Node tooling and verify no network dependency. Use an isolated browser profile and synthetic saves, never the live site or a player’s stored career.

- Exercise a WebGL 2 desktop at 1440×900 with keyboard and pointer, a touch phone at 360×800 and 800×360, and a tablet at 768×1024. Check a real mobile browser and label emulation separately. Record browser, device, viewport, revision and any untested hardware. Use reduced motion, large text, narrow screens and the longest allowed names.
- Start from empty, underfunded, eligible, Legacy, retired, long-history and many-bay stables. Find Family from the main menu and a horse, follow a line, preview at zero funds, cancel, purchase once, rename, retire, visit and reload. Export, check via CLI, reimport into a clean profile, cancel a long replay and reject a tampered file. Exercise storage failure and recovery.
- Verify both orientations, touch and keyboard focus, scroll restoration, legible captions, no clipped controls, no accidental charges and no console errors. Repeat the gallery loop 20 times and check disposal and stable resource counts after warm-up. Smoke-test Clover Sprint, ledger, estate tour and Legends afterward. Capture private desktop and mobile screenshots and the pass/fail log for review.

### Player evidence

If Matt separately authorizes a private playtest, recruit 12 volunteers, six interested in breeding and six in racing. Balance desktop and touch within each group. Let each explore an earned career with a real tradeoff between keeping funds, a useful alternative and the display. Record the first unprompted decision before asking anyone to preview or commission. Then ask them to find a retired horse’s record, explain what remains free and quote the balance after commissioning. Rotate the order of the later tasks. Ask why they bought or declined.

Report exposures, finds, previews, declines, confirmations, reversals requested and voluntary return visits with denominators by group. Require at least 10/12 to find free records unaided and explain the price and permanence, with zero accidental purchases. If fewer than 3/12 voluntarily choose a display, hold paid expansion and investigate value and presentation. Passing this small screen warrants further testing only. A task-driven purchase, scripted purchase, stated preference or test-save choice cannot establish population demand. Without a player trial, mark interest **unknown**. Do not contact anyone, add analytics or publish a build under this plan.
