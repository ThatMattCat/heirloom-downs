# Career balance

The first generation should be able to win races, establish bloodlines and fund a better start for its foals. A horse can do all three with development points left at retirement. Spending every point is a longer-term goal for a favourite horse. Each horse has a total budget below the sum of its four ceilings, so players still choose where to specialise.

## Founding horses

A new stable starts with one mare and one stallion. Each of the twelve candidates has a different hidden race talent. Starting attribute totals range from 270 to 275 and development budgets from 336 to 340. The pair shares the same calendar and starting balance across all 36 choices. Compatibility uses the breeding barn formula, so a pair with complementary strengths can improve the foal’s ceilings.

## What a win buys

A new estate starts with 2,500 coins. The first Clover Sprint win pays 850, plus 250 for a first win at that event and 250 each for On the board and First ribbon. That leaves **4,100 coins**. The old prices covered two permanent buildings immediately. The new prices let the player buy the orchard or save toward a larger investment.

| Building | Previous | Current | Reason |
| --- | ---: | ---: | --- |
| Orchard | 1,600 | 4,000 | An early option for players who buy feed. Fatigue still needs recovery. |
| Recovery barn | 3,200 | 6,500 | Both rest and idle recovery improve. Rotating horses makes use of the benefit every week. |
| Training gallop | 2,500 | 8,000 | Every generation inherits the 12% training boost. Saving for it competes with buying a prospect. |
| All three | 7,300 | 18,500 | The 250 Grand estate trophy pays **after** the last purchase. |

Staff prices and purses stay the same. Four six-week contracts cost 5,800 for the physiotherapist, 6,600 for the exercise rider or 8,400 for the travelling groom. An occasional hire can help before the stable can afford a building. Free rest, open races, drills for any finish and a replacement mare when all runners retire keep an empty wallet playable.

In an earlier 24-week Clover Sprint check with the original three-horse roster with no spending, grooming or training, alternating Copper Sky with rest yielded 11 wins in 12 starts and a balance of 13,403. Rotating all three horses yielded 22 wins in 24 starts and 23,136. That rotation could afford all buildings after week 19, previously week 6. This is a check on easy race income. Graded purses and the 6,000 Triple Crown bonus can bring purchases forward.

## Training one horse

In the Copper Sky check below, raising the gallop price alone moved full development from week 42 to week 45. Alternating skills still avoided the repetition penalty. To slow concentrated training, the game now also counts each horse’s workouts in the five weeks before the current week, across season and year boundaries.

* With fewer than two previous workouts in that window, the usual gain applies.
* Otherwise, keep the first two points and halve the excess. A projected +4 becomes +3. A +1.5 stays +1.5. Apply this after timing, age, fatigue, intensity, skill repetition, rider and gallop, then enforce the skill ceiling and remaining budget and round to tenths.
* A race or a week spent on another horse advances the clock. Changing skills alone cannot clear the history. Training remains available even during the slowdown.

This targets rapid gains while leaving small improvements on highly developed or older horses intact. The Training yard shows the resulting gain for perfect timing and the number of weeks without training needed to clear the slowdown.

## Racing careers and bloodlines

Most horses retire on their seventh birthday. Enduring horses retire at eight. Late Developer adds another 24 weeks. Midnight starts at age four on the Early curve with **72 weeks** left. Copper Sky and Pearl Mist start at three with **96 weeks**. A two-year-old starts with **120 weeks**, or **144** if Enduring. All horses age together.

Horses pass on genetic potential. Training a parent does not change that potential. Three wins let each parent found a line in its profile. Each distinct line passes on three starting points in the chosen skill, up to six per skill within genetic limits. In later generations a winner can add another line alongside inherited ones. After two speed lines, for example, a stamina line offers more than another speed line. Pairing unrelated families also avoids the shared-ancestry penalty.

## Parental development

Each parent’s development equals the total points gained since joining the stable divided by the difference between the horse’s shared limit and its starting total. Copper Sky starts at 273 with a limit of 340. Earning 46.9 of those 67 points reaches the 70% target. A foal’s inherited starting points are already included in its own baseline. Hired studs contribute zero.

Divide each parent’s development by 70% and cap the result at 1. Call those values `dam` and `sire`. The starting bonus is `2 × dam + 2 × sire + 4 × min(dam, sire)`, rounded to the nearest whole point. The eighth point requires both parents to reach 70%. This rewards a balanced training schedule even if one horse retires early.

Each parent directs its own contribution and half the shared contribution in proportion to its gains in each skill. Allocate whole points to the largest remaining share first, breaking ties in skill order. Apply the bonus after bloodlines, leaving at least four points below each ceiling and respecting the shared limit. The bonus consumes no random rolls. The foal’s genetic potential and development rate stay unchanged.

## Late training

Founders earn the usual gains until they reach the 70% breeding target. The remaining 30% of their available points train at **75% of the usual rate**. For Copper Sky, the last 20.1 of her 67 points train more slowly. If she needs one point to reach the target and a drill would earn three, she gets the first point in full and 1.5 of the remaining two.

All other horses, including auction and rescue horses, earn the usual gains until 32 points remain in the shared budget. Multiply any gain beyond that boundary by 15% plus 8 percentage points per distinct inherited bloodline, capped at 100%. A horse’s own line only helps future descendants.

Both rules apply after the six-week slowdown and before the minimum gain, ceilings and rounding to tenths. Keeping fractional gains lets horses continue to progress when a late workout earns less than one point.

## Repeatable checks

Run `npm test`. The `develop` routine in [tests.mjs](tests.mjs) grooms the selected horse, buys the gallop as soon as funds permit, and uses intensive drills on the lowest available skill while avoiding immediate repeats. Below 38 fatigue it trains with at least 30 energy or runs Clover with no drills and at least 88 energy. Otherwise it rests. No feed or staff. Races use the game seed, 1/60-second steps, straight steering, continuous urging and bursts at steps 310, 1110 and 2190. Trophy income counts.

These scripted examples illustrate one routine. Actual players may progress faster or slower. Weeks count from the start of each horse’s schedule. A shortfall is the unspent budget at retirement.

| Horse given every week | Previous, perfect timing | Current, perfect timing | Current, two of three hits |
| --- | ---: | ---: | ---: |
| Copper Sky | 57 weeks | 65 weeks | 80 weeks |
| Midnight | 3.3 short | 5.7 short | 13 short |
| Pearl Mist | 62 weeks | 65 weeks | 75 weeks |
| Bracken | 55 weeks | 62 weeks | 82 weeks |
| Nova, Early foal from Copper Sky and Midnight, only Midnight trained, one speed line and gallop | 8.2 short | 8.2 short | 13.6 short |

The previous column uses the same routine before the founder slowdown. In two separate verified runs, Night Song helped fund a gallop and exercise rider for Bracken by week 7. With perfect timing and rotating skills, an aggressive schedule moved from week 32 to week 43. Keeping every workout fresh and limiting training to two drills in six weeks moved the finish from week 38 to week 49. Other schedules may finish earlier.

With **two parents sharing the calendar**, alternate Copper Sky and Midnight beginning with Copper Sky. Give Copper Sky the remaining weeks after Midnight retires. Both win three races by the end of year one in this check. At perfect timing Copper Sky finishes in week 83 and Midnight retires 18.7 short. At two hits they retire 5.6 and 25.2 short respectively. With the same breeding roll (seed 6), Nova’s total budget stays 346.

| Parent training | Bonus | Starting speed without lines | One speed line | Two speed lines |
| --- | ---: | ---: | ---: | ---: |
| Only Midnight, perfect or two hits | +2 | 73 | 76 | — |
| Both parents, two hits | +7 | 74 | 77 | 80 |
| Both parents, perfect timing | +8 | 75 | 78 | 81 |

Before the final 32 points changed, all 100 Copper Sky × Midnight foals with one speed line finished in 40–75 weeks with two hits. The table isolates bloodlines with no parental training bonus. It repeats breeding seeds 1–100 with the gallop already built, the entire calendar devoted to the foal and third place assigned for every race. Each finish grants the same drills. Entries count horses that spent their full budget before retirement.

| Inherited lines | Final rate | Perfect timing | Two hits |
| --- | ---: | ---: | ---: |
| None | 15% | 0 | 0 |
| Speed | 23% | 0 | 0 |
| Speed and stamina | 31% | 4 | 0 |

The third-generation test combines two unrelated families carrying five lines in total. With perfect timing that runner finishes with at least 12 racing weeks left. Other pairings, staff, feed and recovery upgrades can change these results.

## Save compatibility

Existing horses keep their stats, ceilings, budgets and retirement dates. Version 5 careers record the week they upgrade to rules 3 so verification can replay earlier founder workouts at their original rate. The new slowdown applies to future workouts in all careers.

Version 4 stores the last two workout dates per horse. Older saves start with an empty history and keep purchased buildings. For version 2 and 3 runners, the game takes the later of the new retirement date and 12 weeks after migration, capped at the old retirement date. It stores any extension as a fixed week so reloads cannot renew it. Already retired horses stay retired. Version 1 keeps its original development conversion and a minimum of 12 weeks before retirement.

## Ten-year economy benchmark

Use Node 24.24.0 to reproduce the Phase 1 reference. The benchmark runs headlessly from [tools/economy.mjs](tools/economy.mjs). It imports the unmodified career, race and verification modules. Its dependencies are built into Node. The regular test suite also needs the project's pinned Three.js package.

```sh
npm test
node tools/fixtures/economy-pilot.mjs 1 1
npm run economy:quick
npm run economy:check
npm run economy:full
```

- **Quick** plays Copper Sky × Midnight, estate seed 1, eight policies and both collecting settings from scratch. **Check** repeats that run and fails on the first difference from [the 48 reference rows](tools/fixtures/economy-quick.csv). Inspect the difference before accepting any new baseline. The historical check in `npm test` also compares the permanent runner with [all 18 default pilot rows](tools/fixtures/economy-default.csv), including race times to hundredths.
- **Full** plays 36 founder pairs × 5 estate seeds (1, 6, 25, 57, 177) × 8 policies × 2 collecting settings. Each riding preset has 2,880 careers and 8,640 cumulative snapshots. In [founding stock order](src/career.js), the mare varies fastest, then the stallion. The pilot tied the seed to the pair. These runs give every pair the same five estate rolls.
- The default output directories are `.economy/quick` and `.economy/full`. Use `--out` with an empty directory or one previously created by this tool. Full runs resume after interruption. Only verified, complete careers are checkpointed. A checksum binds each checkpoint to its settings, engine and simulation sources, Node version, platform and architecture. A missing, stale or damaged checkpoint runs again. Use `--fresh` to disregard all selected checkpoints. Quick always recomputes.
- To split a long run, use the same output directory for successive subsets, then request the entire matrix there. Each invocation replaces the reports with just its selected sample and retains other checkpoints. Use separate directories for concurrent runs or to keep previous reports. By default the runner uses up to eight workers. Output order follows the matrix even when workers finish out of order.

```sh
npm run economy:full -- --pairs 1,2 --seeds 1,6 --policies graded,farmer,purse --collecting off --workers 2
npm run economy:full
npm run economy:quick -- --riding casual --out .economy/casual-quick
npm run economy:full -- --riding casual --policies farmer,purse,graded --collecting off --seeds 1 --out .economy/riding
```

Use `metrics.csv` for a spreadsheet or pass a prior run's file with `--check path/to/metrics.csv` to compare the same selection. `snapshots.jsonl` preserves full precision, trophy dates and event-by-place breakdowns. `summary.json` includes distributions, milestone denominators, paired differences, finish totals, the simulator fingerprint and the SHA-256 of the ordered snapshots. The tool records observations during play because the save retains only 50 results and 80 transactions in its short histories. Generated runs stay outside Git and the browser bundle.

A failed CSV comparison leaves the three previous reports in place, even when the reference is the output directory's own `metrics.csv`. Verified checkpoints can still advance. To inspect a changed run, use a separate `--out` without `--check`. The CSV rounds race time to hundredths and omits the detailed event and trophy records. Compare the snapshot hash for exact reproduction on the reference runtime.

### What the scripts do

All eight [decision scripts](tools/economy/policies.mjs) start with `newSave`. Each week can include grooming, building, other purchases and one action that advances time. Milestones are awarded after every successful action, even within a week. [The runner](tools/economy/career.mjs) plays each race through `makeRace`, `ride` at 60 Hz and `finishRace`. It checks funds after actions, reconciles the accounts at each snapshot, and requires `verifyCareer` to reproduce the final save after a JSON round trip. Weeks 24, 120 and 240 come from the same career.

| Policy | Decisions with collecting off |
| --- | --- |
| `casual` | Two runners, intermittent grooming, two-hit training, open races, annual building decisions and periodic rest. The grooming random stream always starts at 1. |
| `experienced` | Target three runners, train frequently, try to hire both rider and physio every six weeks, inspect and bid on replacements when wealthy. |
| `noStaff` | Same routine as experienced, with both hires disabled. |
| `selective` | Save for the gallop first. Offer one six-week rider block per eligible prospect with at least two banked drills, eight points of headroom and six weeks left. Prioritize those drills and buy race feed only for the selected runner. |
| `breeder` | Develop the least-trained prospects, found lines and rank pairings by lines, development, potential, relatedness, generation and fee. Hire the rider when affordable. |
| `farmer` | Rotate three runners, skip training, prioritize open races with a surface preference. Buy the barn and orchard. |
| `purse` | Same stable management as farmer, choosing the largest eligible advertised purse, including age events. |
| `graded` | Same stable management as farmer, prioritizing scheduled Grade I–III races and the Final, then opens. Favor the larger purse when graded fixtures overlap. |

**Management assumptions.** The casual script skips feed. The selective trainer feeds only the chosen starter. The other six scripts may feed several candidates before selecting a starter, even with collecting off. All three racing specialists follow the pilot farmer's routine and breed in week one to fill their third stall. None measures a career that deliberately avoids breeding. The snapshot's `active` count includes immature foals that occupy stalls.

**Collecting on** permits the same optional shopping routine for every policy. Check designs every six weeks above 20,000, consider a bronze sculpture annually above 35,000, and try a hosted race in the fourth week of each season above 25,000. Hosting costs coins and takes a racing week. **Off** disables all three. Feed, facilities, hiring, inspections, purchases and breeding remain policy decisions in both modes. The historical pilot used collecting off for farmer and purse only, and casual riding only for the casual strategy.

**Riding** is independent of the estate seed and policy. Both presets steer straight and tap burst at steps 310, 1110 and 2190. The default `paced` urges throughout races shorter than 1,300 m and for the last 820 m of longer races. The `casual` preset urges for 140 of every 180 steps. Race fields and gates follow the game's calendar and start count. Estate seeds vary breeding and sales, so some careers share identical early races.

**Shared randomness.** The 180 combinations per policy reuse five fixed estate seeds across all 36 pairs. In a separate check, we called `newSave` and bred each untrained founding pair once with the standard service for each seed. All 36 first foals at seed 25 mutated, and none mutated at the other four seeds. Only seed 177 produced mares, for all 36 pairs. These common rolls help match policies, but the 180 cells cannot be treated as independent random draws. Check conclusions on a wider, separately chosen seed sample before tuning breeding or pricing.

**Accounting** uses one-based action weeks. Orchard affordability is the first week cash reaches 4,000, regardless of policy reserve or purchase. Building dates record actual purchases. Missed dates are null, with reached, missed and total counts. Generation three success means at least one winner of generation three or later. Purse figures exclude the 250 first-event bonus, the 6,000 Triple Crown bonus and trophies. The runner checks the prize split against rules 3 and counts inspection fees with auction spending. Update that check explicitly if future payout rules change.

[Reports](tools/economy/report.mjs) linearly interpolate percentiles at rank `(n − 1) × p` from zero. Date percentiles use only careers reaching the milestone. Weekly change is `(cash at 240 − cash at 120) / 120` **within each career**. Purse per minute divides base purse by the simulated minutes to the player's finish, including hosted starts. It excludes stable management, loading and replay time. Paired comparisons subtract within the same founders, seed and riding preset before taking the median. The ranges describe scripted outcomes across the grid. They do not estimate player behavior or sampling confidence.

The terminal's purse/min column covers the whole career. In `summary.json`, use `latePursePerMinute` for years 6–10. A period with no racing time contributes to cash change but has no purse rate. Use each metric's own `n` for its denominator.

### Phase 1 measurements · December 19, 2026

[Benchmark 644ffb7](https://github.com/ThatMattCat/heirloom-downs/commit/644ffb7c9385df9a6306cbf74110a3526c43b589) used [engine f824a24](https://github.com/ThatMattCat/heirloom-downs/commit/f824a24cf5662238a64e4078a89e39bbb7a45d4e), save v5, rules 3, Linux x64 and Node 24.24.0. The complete paced run verified **2,880 of 2,880 careers**, 8,640 snapshots and 424,222 starts. Every cell below has 180 careers. Figures show median cash with the 10th–90th percentiles in parentheses, rounded to whole coins.

| Strategy | Year 1 off | Year 5 off | Year 10 off | Year 10 on |
| --- | ---: | ---: | ---: | ---: |
| `casual` | 14,253 (13,115–14,888) | 37,368 (34,554–38,913) | 90,262 (87,187–93,451) | 24,712 (22,767–25,777) |
| `experienced` | 7,517 (6,360–8,506) | 7,260 (5,837–9,497) | 7,205 (5,746–9,003) | 7,205 (5,746–9,003) |
| `farmer` | 10,988 (10,013–11,575) | 82,835 (80,052–86,100) | 171,173 (166,005–177,971) | 31,009 (28,497–32,620) |
| `breeder` | 6,822 (5,842–8,353) | 8,106 (5,075–10,466) | 18,656 (8,790–26,536) | 17,349 (8,790–22,112) |
| `purse` | 9,762 (8,565–10,357) | 79,532 (70,379–90,557) | 172,907 (151,939–193,861) | 29,850 (27,008–32,399) |
| `noStaff` | 10,369 (4,245–11,629) | 23,833 (19,350–38,429) | 36,399 (22,402–56,339) | 21,853 (18,854–24,669) |
| `selective` | 9,895 (4,197–11,504) | 22,859 (17,583–38,685) | 35,532 (23,368–52,767) | 20,976 (16,145–24,705) |
| `graded` | 8,477 (7,738–9,227) | 74,818 (68,664–81,521) | 170,472 (155,966–186,380) | 30,543 (28,540–32,685) |

**Weekly progress and race time tell different stories.** The table uses collecting off. Each row summarizes 180 individual careers. The last two columns are base purse coins per simulated racing minute.

| Strategy | Median coins/week, years 6–10 | Purse/min, years 6–10 | Purse/min, all years |
| --- | ---: | ---: | ---: |
| Casual | 440.0 | 1,063.0 | 1,022.8 |
| Frequent staff | −1.4 | 1,053.7 | 1,072.9 |
| Open farmer | 734.0 | 1,013.6 | 1,021.0 |
| Breeder | 89.0 | 1,123.2 | 1,067.1 |
| Largest purse | 768.8 | 677.3 | 660.4 |
| No staff | 89.5 | 1,154.1 | 1,126.4 |
| Selective trainer | 88.8 | 1,133.3 | 1,110.7 |
| Graded specialist | 792.9 | 760.1 | 710.1 |

**Matched differences** use the first strategy minus the second, collecting off. A positive weekly result can coexist with less cash at year ten when the first strategy took longer to get going.

| Comparison | Median cash difference at year 10 | Median coins/week difference, years 6–10 (P10–P90) | Higher weekly income | Median purse/min difference, years 6–10 |
| --- | ---: | ---: | ---: | ---: |
| Selective vs frequent | +28,526.5 | +91.3 (−16.9 to +227.3) | 156/180 | +70.6 |
| Selective vs no staff | −455.5 | +2.9 (−92.1 to +94.7) | 91/180 | −14.2 |
| Frequent vs no staff | −29,094.5 | −90.3 (−222.9 to +17.0) | 31/180 | −95.9 |
| Graded vs open | −2,012.5 | +51.6 (−10.3 to +134.5) | 152/180 | −249.3 |
| Graded vs largest purse | −1,822.5 | +14.8 (−18.7 to +65.3) | 129/180 | +75.9 |
| Largest purse vs open | +640.5 | +29.5 (−52.2 to +143.3) | 128/180 | −327.1 |

#### What the results support

- **Access and breeding work under these routines.** All 180 casual estates reached orchard money, with a median of week 1 and P90 of week 4. They bought it in week 25 at the median because the policy shops annually. All 180 earned a homebred win, at median week 100. Breeders won with a homebred at median week 14.5 and 146/180 (81.1%) had a generation-three-or-later winner by year ten. Their median deepest winner was generation five. Keep affordability, actual purchase and generational achievement separate when assessing a change.
- **Habitual hiring consumes the upgrade budget.** Frequent staff cost a median 81,150 against median total earnings of 109,339. Only 60/180 completed the estate and 68/180 never bought the gallop. Selective and zero hiring both completed 180/180 estates, at median weeks 59 and 53. Selective spent median 9,900 on staff and 3,490 on feed versus 0 and 8,735 for no staff. There is little evidence of a consistent cash advantage for selective over no staff. Selective also changes workout priority and feed allocation. Frequent vs no staff is the cleaner hiring comparison. A six-week cost and benefit preview merits a separate test before repricing contracts.
- **Open races are an unusually reliable source of money.** The farmer won 41,385 of 42,206 starts (98.1%) without training. Its late purse per minute beat graded and largest-purse racing in every match. Across the three racing strategies, largest-purse chasing had the highest median closing balance and graded had the fastest late weekly growth. Against the better of open and largest-purse weekly growth within each matched estate, the median graded advantage was only 0.6%, with 0/180 reaching the proposed 15% target. This comparison uses the better observed alternative in hindsight. The separate comparisons above describe routes a player can choose in advance.
- **Low finishes can pay more than open wins.** In the largest-purse group, eighth place supplied 7,182,420 of 36,611,024 base coins (19.6%). Of 1,781 Gold Cup entries, 1,765 finished last. Each paid 1,200, above either open win's base 850 or 900. This script never trains and uses a fixed riding routine. The result identifies a payout incentive and cannot establish the difficulty for a skilled player. Test a performance-based graded series separately from any reductions to open or low-place rewards.
- **Optional spending can absorb most of the racing surplus.** Turning collecting on reduced median paired year-ten cash by 140,015 for open, 139,249 for graded and 142,410.5 for largest purse. All 180 open farmers hosted races, spending a median 89,000 on them. Only 1/180 frequent-hiring and 45/180 breeder careers made any collecting purchase. None of the 1,440 collectors commissioned bronze under the annual 35,000 rule. The measured differences include the opportunities lost to hosting. They say nothing about player demand for those purchases.

#### Sensitivity and reproduction

With casual riding, all 36 pairs at estate seed 1 completed the three racing strategies with collecting off (108 verified careers, 324 snapshots, 25,323 starts). On this matched subset graded beat open in late weekly cash **5/36** times, with a median difference of **−43.5** coins/week. The same cells under paced riding gave **26/36** and **+23.2**. This reversal cautions against setting payouts around a single rider. Only the paced preset ran the full grid. The casual sensitivity check covers one estate seed. The separate 16-career casual quick run overlaps three of its careers and is excluded from these totals.

The default pilot matched all 18 historical snapshots. The paced quick run and fresh check matched byte for byte across three and five workers (16 careers, 48 rows, 2,322 starts). The full run used nine workers and took about 25 minutes here, including concurrent checks. Resuming all 2,880 checkpoints reproduced the exact snapshot and summary files. The SHA-256 of paced `snapshots.jsonl` was `5c11ade849f8892921ae56f581027df7b5e5933f53d8a49e63f858ae614797c2`. For the 108-career casual sensitivity run it was `438ad9c830ed7b7fbaa1c456785e2e877994181e21fc4812634431d06a914bc8`.

#### Independent review

The review reproduced both snapshot hashes above from fresh runs and checked the 16 paced groups and 14 matched comparisons against the raw rows. All three tables reconciled. Resuming all 2,880 checkpoints reproduced the CSV, snapshots and summary byte for byte. The [regression check fix](https://github.com/ThatMattCat/heirloom-downs/commit/d68c9e2f8c92dba11c4685b5bdc2d1bd9f7ed421) changes when reports are published. The simulator, policies and reference rows are unchanged.

- **Seed sensitivity.** With collecting off, breeder careers with a generation-three-or-later winner numbered 29, 29, 23, 32 and 33 out of 36 for seeds 1, 6, 25, 57 and 177 respectively. The pooled 146/180 hides that spread.
- **Rare outcomes.** No paced career earned a Triple Crown. Tests cover the engine payout and the benchmark's bonus split separately. The full grid gives no estimate of how that bonus changes a successful campaign.
- **Archive access.** All 1,440 paced careers with collecting off bred at least one foal and won with a homebred. Only three won the Gold Cup, two with frequent staff and one with no staff. A future test of access without breeding needs a dedicated nonbreeding strategy.

#### Phase 1 recommendation before Phase 2

**Give players free family records and an optional, previewable estate archive.** Test a 15,000-coin wing that displays a founder alongside a winning heir, with a Gold Cup champion route for racing-only estates and 5,000 per extra bay. Breeder success provides a meaningful achievement to display, yet most breeders never reach the current collecting routine. Free records preserve that achievement even when the display is out of reach. These prices and the appeal of the feature are hypotheses. Test uptake, time to first display and the impact on orchard access and generation-three wins on a separate branch. No game rules changed in Phase 1.

## Phase 2 · Family records and the estate archive

**Hold the paid rollout.** The [complete results](ARCHIVE_RESULTS.md) cover 21,168 verified experimental careers, two riding presets in the primary grid, and independent checks of all 28 decision metrics. The [runner guide](tools/archive/README.md) explains the controls, output and reproduction steps.

Every never-buy breeder earned the family display and every never-buy nonbreeder reached the racing standard. Gold Cup victory is a separate free distinction. With the 4,000 reserve and casual riding, guarded breeders commissioned a family wing in 176/1,152 careers and two displays in 93/1,152. That missed the 30% and 10% floors. Keep all history free and review the free book independently. A future experiment could isolate the wing price. These results do not measure human demand.
