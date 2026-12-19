# Family records and archive · Phase 2 results

**Decision for review, December 19, 2026. Hold the 15,000 wing and the 5,000 expansion. Review free records separately.** Every never-buy breeder earned a family display and every never-buy racing-only career qualified on both control presets. Under casual riding, only 176 of 1,152 guarded breeders bought a wing and 93 bought a second bay. Both upper interval endpoints fell below the proposed floors. Actual player interest is unknown.

[Registered protocol](ARCHIVE_EXPERIMENT.md) · [Reproduction commands and report fields](tools/archive/README.md) · [Free book commit](https://github.com/ThatMattCat/heirloom-downs/commit/0df249317a2f6cd132d94c085f141adef8c6b17d) · [Browser evidence](#private-browser-checks)

## What the scripts measured

A policy chooses how to manage a stable. A riding preset chooses the controls used in races. A **breeder with casual riding** follows the breeder policy. The separate **casual policy** prioritizes open racing. Every primary cell includes 36 founder pairs × 32 estate seeds, or 1,152 continuous ten-year careers. Results below use all matched careers, including those that never bought anything, unless a conditional denominator is shown.

Guarded buyers check once at the start of each week, before spending, and keep 4,000 coins. Breeders and casual managers wait for a family display first. Nonbreeders only buy racing displays. The script stops at two distinct subjects, one purchase per week. The game has neither limit. A last-week result can earn recognition after the last purchasing decision.

### Primary decisions

Counts are careers. Brackets give the 2.5th and 97.5th percentiles of 5,000 whole-seed resamples. The same 32 draws per replicate were used for each stratum, preserving all 36 pairs and matched arms. These intervals measure sensitivity to the chosen estate streams. Race fixtures and inputs can repeat. They give no estimate of population demand.

| Gate at week 240 | Paced riding | Casual riding | Required |
| --- | ---: | ---: | ---: |
| Family earned, never-buy breeders | 1,152 · 100% [100, 100] | 1,152 · 100% [100, 100] | ≥80% |
| Racing earned, never-buy nonbreeders | 1,152 · 100% [100, 100] | 1,152 · 100% [100, 100] | ≥70% |
| Family wing, guarded breeders | 578 · 50.17% [45.83, 54.51] | **176 · 15.28% [13.54, 17.02]** | ≥30% |
| Second subject, guarded breeders | 335 · 29.08% [25.35, 32.99] | **93 · 8.07% [6.51, 9.64]** | ≥10% |
| Racing wing, guarded nonbreeders | 1,152 · 100% [100, 100] | 1,152 · 100% [100, 100] | ≥50% |
| Second subject, guarded nonbreeders | 1,152 · 100% [100, 100] | 1,152 · 100% [100, 100] | ≥10% |

**26 of 28 quantitative checks passed. Two failed and none were inconclusive.** The lowest breeder wing incidence over individual seeds was 10/36 paced (1667558596) and 2/36 casual (882300364). That same casual block had no second purchases. The lowest paced second-bay block was 3/36 (810375737). Averages do not guarantee access for every seed.

| Guarded minus never on matched careers | Paced riding | Casual riding | Limit |
| --- | ---: | ---: | ---: |
| Casual policy, median capped week change to orchard affordability and to purchase, each | 0 [0, 0] | 0 [0, 0] | ≤2 weeks |
| Casual policy, orchard purchase incidence by week 120 | 0 [0, 0] | 0 [0, 0] | ≥−5 pp |
| Breeder generation-three-or-deeper winner incidence | +0.09 [−0.17, +0.35] | 0 [0, 0] | ≥−5 pp |
| Breeder first homebred victory incidence | 0 [0, 0] | 0 [0, 0] | ≥−5 pp |
| Ever closing a week below 650, each of three policies | 0 [0, 0] | 0 [0, 0] | ≤+5 pp |

Here pp means percentage points. Each wait uses the observed week or 241 for a miss at 240. The casual policy bought the orchard by week 120 in every primary career. Neither primary arm closed a week below 650. Every job advanced 240 times. A separate test covers a broke, all-retired estate using rescue and a free start. Generation-three winners went from 922 to 923 with paced riding and stayed at 743 with casual riding. The Phase 1 paced comparison had 146/180.

### Where the money ran out

| Breeders | Paced | Casual riding |
| --- | ---: | ---: |
| Family earned by week 24, never-buy | 1,028 | 765 |
| Median family qualification week, never-buy | 16 | 19 |
| Family earned by week 120, never-buy | 1,152 | 1,152 |
| Guarded wing orders by week 120 | 0 | 0 |
| Eligible 15,000 offer at a decision, never-buy by week 240 | 827 | 330 |
| Earned but never had a 15,000 offer, guarded | 325 | 822 |
| Reached 15,000 but missed the 4,000 reserve, guarded | 249 | 154 |
| Wing purchase week, conditional median | 221 | 227 |
| Second subject available, among wing owners | 578/578 | 176/176 |
| Second order, among wing owners | 335/578 (58.0%) | 93/176 (52.8%) |
| Second purchase week, conditional median | 227 | 229 |

By week 240, a mandatory named line would have excluded 11 paced and 30 casual-riding never-buy breeders. It would have excluded all 1,152 casual-policy managers in each preset. Requiring a generation-three winner would have excluded 230 paced and 409 casual-riding breeders. Original ancestry gives the broader family route.

All guarded breeders who acquired a wing also had another eligible subject. Under casual riding, 150 owners had a 5,000 second offer and 93 had 9,000. That leaves 57 who could pay only by dipping into the reserve and 26 who never saw an affordable second offer. The conditional purchase rate is much higher than the all-career rate. Wing access and late timing matter before attributing the miss to the extra bay price.

**Next hypothesis, subject to separate approval.** Test just a lower wing price, holding the extra bay, qualification and reserve fixed, on a fresh registered sample. Even without requiring a reserve at the first decision, only 330/1,152 (28.65%) casual-riding breeder controls ever had an eligible offer at the current price. This is an observed opportunity bound for that policy. It does not predict a new tariff's effects. Keep rules 4 immutable for existing orders. Any new live tariff needs a distinct replay rule.

### The racing route

| Never-buy nonbreeders | Paced | Casual riding |
| --- | ---: | ---: |
| Qualified by week 24 | 1,060 | 447 |
| Median qualification week | 20 | 30 |
| Qualified with a legal opportunity and took at least one Cup start by week 120 | 1,152 | 1,152 |
| Legal Cup horse-weeks through week 240 | 17,632 | 15,918 |
| Cup starts | 11,290 | 10,613 |
| Careers with a Cup podium | 171 | 0 |
| Careers winning the Cup | 46 | 0 |
| Cup victories per start | 46/11,290 | 0/10,613 |
| All auction bids won | 6,042/6,042 | 6,020/6,020 |

Three wins, one graded podium and the proposed standard each reached all racing-only controls by year ten. Requiring a victory would exclude 1,106 paced and all 1,152 casual-riding careers. Preserve the separate free Gold Cup rosette. Meeting the permanent standard does not by itself establish entry, placing or victory. As a contrast, every never-buy breeder had a legal opportunity but only 222 paced and 187 casual-riding breeders took a start.

The nonbreeder **always bids the displayed maximum** when the reserve permits. The engine caps a rival at least one increment below it. Every valid affordable such bid wins. Lower losing bids were tested separately. Nonbreeders also differ in training, feeding and race choice from the old graded policy. Zero breeding is a checked constraint, not an isolated treatment effect. Guarded nonbreeders bought their wings at median weeks 89 and 113 and their extra bays at 95 and 128. This scripted success depends on recruitment, scheduling and deterministic controls.

### What changed after spending

Mean changes in coins across 1,152 matched careers per row, rounded independently to one decimal. Closing cash change equals earnings change less ordinary spending change less archive spending. Ordinary divergence counts pairs where the chosen non-archive actions or riding inputs changed at least once. Lower spending can reflect displaced purchases.

| Policy · riding | Earnings Δ | Ordinary spend Δ | Archive | Cash Δ | Ordinary divergence |
| --- | ---: | ---: | ---: | ---: | ---: |
| Casual · paced | 0 | 0 | 19,861.1 | −19,861.1 | 0 |
| Casual · casual | 0 | 0 | 19,861.1 | −19,861.1 | 0 |
| Breeder · paced | −64.0 | −1,027.6 | 8,980.0 | −8,016.5 | 463 |
| Breeder · casual | −16.6 | −271.4 | 2,695.3 | −2,440.5 | 126 |
| Nonbreeder · paced | −2,470.6 | −5,939.5 | 20,000 | −16,531.1 | 984 |
| Nonbreeder · casual | −2,710.6 | −9,419.3 | 20,000 | −13,291.3 | 1,093 |

Guarded nonbreeders spent an average 5,870 fewer coins at auction with paced controls and 9,437 fewer with casual controls. Their median paired base purse per racing minute fell by 10.42 and 19.77 coins respectively. These tradeoffs matter even with no increase in weeks below 650. The casual policy made identical ordinary choices within matched pairs. Across seeds, its never-buy trajectories produced 1,134 distinct input paths paced and 1,147 casual, compared with 1,152 for each of the other two policies in each preset. Input hashes exclude the seed and race results.

## Historical bridge

The 6,480 paced jobs crossed five reference seeds, both collecting modes, the original eight policies plus the nonbreeder and two order arms. All 8,640 original-policy never-buy snapshots matched their historical counterparts on every Phase 1 field. Treat the 180 matches per stratum as descriptive.

With collecting off, every breeder control earned a family display. Guarded breeders bought 92 wings and 50 second bays. Never-buy nonbreeders all qualified, 26 recorded a Cup podium and five won across 1,758 starts. All 180 guarded nonbreeders bought both displays. The casual policy bought 180 wings and 175 extra bays. For these three policies, enabling existing collecting left those order counts unchanged. It changed the mean paired closing cash effect by +1,833.3 coins for breeders, +11,218.6 for nonbreeders and +19,715.1 for casual managers. Each figure subtracts the matched guarded-minus-never effect with collecting off from that with collecting on. Other expenses and earnings changed along with the available budget.

## Reserve stress

The first eight fresh seeds supplied 288 paced careers per policy. Stress added 864 eager trajectories and reused 1,728 matching never and guarded controls. These are descriptive paired comparisons. A row counts careers that ever closed a week below 650, including any that closed at zero. Everyone completed the ten years.

| Policy | Guarded wings → eager | Guarded second bays → eager | Below 650, guarded → eager | Eager minus guarded mean cash |
| --- | ---: | ---: | ---: | ---: |
| Casual | 288 → 288 | 280 → 280 | 0 → 1 | 0 |
| Breeder | 141 → 196 | 80 → 168 | 0 → 131 | −1,633.5 |
| Nonbreeder | 288 → 288 | 288 → 288 | 0 → 169 | −518.0 |

Removing the reserve raised low-balance incidence by 45.49 percentage points among breeders and 58.68 among nonbreeders. One eager breeder also closed a week at zero. Eager nonbreeders bought exactly as many displays as guarded nonbreeders, but bought sooner and changed ordinary decisions in 282 of 288 pairs. Do not treat removing the buffer as a harmless way to improve uptake. This sample uses paced controls only.

## Reproduction and verification

Use [the command sequence](tools/archive/README.md#running-the-experiment) with the [registered analysis](ARCHIVE_EXPERIMENT.md). The primary and stress jobs use [d604e30](https://github.com/ThatMattCat/heirloom-downs/commit/d604e30e6e3de4a6335f3eb181b40f0855f03971). Bridge simulation and the first seed audit used [5cc5516](https://github.com/ThatMattCat/heirloom-downs/commit/5cc55161191b92eacdec3c46109feb7c41b6bfe2). The final bridge resume used d604e30. Only camera, test and documentation changes separate these revisions. Linux x64, Node 24.24.0. The archive simulation digest was `a9800025bb6b2d31df7c8ab2e8defce6bfad5fa74e59e97927b77c6d660440d5`.

- **Freeze.** Before any gameplay or save edits, nine [reference exports](tools/fixtures/family/manifest.json) were frozen from the Phase 1 engine at the documentation-only planning tip. The manifest hashes the entire JSON file including its newline. Legacy shells simulate versions 1–4. The rules 1 and 2 examples use the existing tests' historical inputs and prior values. Two recorded careers exercise later names, purchased items, line inheritance, retirement and results outside the short log.
- **Regression.** 94/94 automated tests on the final code. The updated engine matched all 18 pilot rows and 48 quick snapshots. A fresh nine-worker historical run verified 2,880 careers, 8,640 snapshots and 424,222 starts. All 2,880 resumed on four workers with identical CSV, JSONL and summary. The 108 casual sensitivity careers verified 324 snapshots and 25,323 starts. Both [published snapshot hashes](BALANCE.md#sensitivity-and-reproduction) matched. The original runner's dependency fingerprint includes the new data modules. Policy files, reference data, physics, browser release page and historical report fields are unchanged.
- **Execution.** Two independent quick runs on two and four workers reproduced all four reports. The nine-worker bridge pilot took 820 seconds and used 92 MiB. Its first seed verified 1,296 careers with 184,815 starts, and matched 1,728 historical rows. The full bridge reused this block. A single worker pool consumed the remaining seed blocks in order in each batch, with separate output directories. Worker count changes do not reorder reports. Every counted career passed a JSON round-trip replay using the real 60 Hz engine.
- **Inspection.** Each batch has an exact key manifest and compressed career checkpoints under `.economy/archive-v1/`. The summary contains seed-level rates, distributions, paired changes, decision-path counts, denominators, conditional dates, alternatives, Cup finishes and the worst seed for each gate. Use snapshots to inspect individual careers. The action and decision trace schema is [documented here](tools/archive/README.md#compact-traces). Reports are local, regenerated from source and excluded from Git. Runtime and duration live outside deterministic payloads.

| Sample | Careers | Snapshots | Starts | Ordered snapshots SHA-256 |
| --- | ---: | ---: | ---: | --- |
| Historical paced | 2,880 | 8,640 | 424,222 | `5c11ade849f8892921ae56f581027df7b5e5933f53d8a49e63f858ae614797c2` |
| Historical casual | 108 | 324 | 25,323 | `438ad9c830ed7b7fbaa1c456785e2e877994181e21fc4812634431d06a914bc8` |
| Archive quick | 12 | 36 | 1,098 | `e51f429476daf8198b23b46c21789200e285872b2a5c90f191944f3387893bfb` |
| First bridge seed | 1,296 | 3,888 | 184,815 | `856bc88c1d37ed8f86f4506cdb5a621a7bb1152620250ec994ee7734fa762f70` |
| Bridge | 6,480 | 19,440 | 922,706 | `ceb3c326a761f8ca8d0660ea5d4e0775eaa890b0b46e61b2349fdcc9498a5165` |
| Primary | 13,824 | 41,472 | 1,438,625 | `d8cd4acb555eb163a018822e338773268fbabba5477aab8d54465bfae40b8965` |
| Stress | 864 | 2,592 | 89,165 | `ce7e7d8b36923a7ca78f1ad073abed8ea96ba579dcaba42fa5ab57ce9165e6ee` |

The three experimental batches total **21,168 verified careers, 63,504 cumulative snapshots and 2,450,496 starts**. The quick, first-seed, historical and reused control rows are excluded from that sum. All planned keys were present once with three deadlines each. There were no unverified, missing or failed jobs. All four ordered reports for each experimental batch matched byte for byte after resuming with three workers.

A separate, one-off Python audit reconstructed the protocol keys and paired estimates from the raw rows, including the bootstrap draw sequence, all 28 points and interval endpoints. It also walked all 5,080,320 decision weeks and 23,218,771 recorded actions across the experimental batches. It reconciled opening cash, debits, milestone-inclusive earnings, closes, race counts, the same-horse podium rule and credited Cup results against the cumulative snapshots. It checked orders against prior qualification events and distinct subjects. The 8,842 wings and 8,322 extra bays charged 174,240,000 coins in total. This independent arithmetic check complements the engine's replay and the journal-derived tests in [tests-observer.mjs](tests-observer.mjs). The permanent runner is Node-only.

## Private browser checks

Playwright drove Chromium 158.0.8127.0 under Linux x64, WebGL 2 on ANGLE SwiftShader. Contexts were offline with synthetic careers. The private test page came from `node src/build.cjs --test`. The production-equivalent file came from `npm run build` in an isolated copy. No browser test, player save or generated page was added to Git. Only game modules enter the browser bundle.

| Screen and input | Observed results |
| --- | --- |
| 1440×900 desktop, pointer and keyboard | Current and former name search, paging, parents, lines, path, register return, retained foal draft, pair, plan, selection and funds. Reverse and forward tab wrapping, control names in the accessibility tree, Escape, backdrop and Cancel. |
| 360×800 and 800×360 emulated touch, including rotation | Free sample, retired subject, long names, 150% text, family and racing orders, native Back from both review origins, scrolling, focus restoration, zoom, hidden controls and return. The initial crowded tour placed a zoom control over one frame. The corrected camera stacks pairs in portrait and clears the control area in both builds. |
| 768×1024 emulated touch | Offline production build, normal motion, Family to 3D preview, return, review, cancel, confirmation, exact debit and owned-bay focus. Reduced motion exercised in other sessions. |
| Persistence | A simulated quota exception preserved both stored and live data and allowed export. Retry spent 15,000 once, taking 59,710 to 44,710 and moving the journal to rules 4. After renaming, rest into retirement and reload, the original inscription linked to the retired horse. The 128-week export verified in the CLI. |
| Save boundaries | Clean import, cancellation of a long replay, altered inscription rejection, v1 import to v4 Legacy and reload, zero-balance preview, and readable text on simulated portrait failure. Two orders in one week debited 20,000, leaving 52,788 through three unseeded production reloads. |
| Tour and racing | A 360-week stable had 59 horses, 298 starts and 24 bays. Verified ordered navigation, the ledger, Legends, unowned Fountain, all eight stops when built, return and a Clover Sprint start. |

The desktop check and the corrected 360×800 check each repeated **20 full gallery loops after two warm-ups**. Family, racing and grounds respectively held 82/31/41, 79/29/41 and 74/27/39 renderer geometries/textures/programs, with 1/1/0 active bays. All 21 and 12 monitored resources for the respective displays emitted disposal events on removal. Grounds remained at 324 nodes. This tests bounded renderer counts in those sessions, without establishing a memory bound for every browser.

The broad integration checks ran on [5cc5516](https://github.com/ThatMattCat/heirloom-downs/commit/5cc55161191b92eacdec3c46109feb7c41b6bfe2). The camera correction, phone rotation and resource rerun, keyboard and accessibility checks and Legacy import were tested against [d604e30](https://github.com/ThatMattCat/heirloom-downs/commit/d604e30e6e3de4a6335f3eb181b40f0855f03971). Final private test SHA-256 `24e37ad1cca5248b741a6759ce6644503e45ffbcb91ba931fdcda9cf42f3eeea`, isolated production SHA-256 `3bc40dd0fa3f6dbbc3418cb0f4ebcee62367963b767338dbbc72330f08082e4b`.

**Limits.** Some initial screenshot and tap operations timed out with concurrent CPU-heavy jobs. The affected paths passed on retry. One session with a recurring fixture initializer restored the starting fixture on reload. The cause was not established. It did not recur with the initializer removed after first load, or with an explicit import and three reloads in a never-seeded production profile. Recheck persistence on a physical device before release. Phone and tablet checks were emulations. No physical mobile hardware, real screen reader, mobile Safari or player testing was available. No analytics or player contact.
