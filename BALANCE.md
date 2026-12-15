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

This gives a player a reason to race both parents, even if they never use their full budgets. Young horses benefit from extra time, inherited starting points and buildings already paid for. A higher genetic budget can also leave more points to earn. There is no automatic training multiplier for generation number.

## The final 32 development points

Every founding horse keeps the original starters’ training pace. All other horses have a longer stretch of advanced training, including auction and rescue horses. A drill earns the usual gain until 32 points remain in the shared budget. Multiply any gain beyond that boundary by 15% plus 8 percentage points per distinct inherited bloodline, capped at 100%. Apply this after the six-week slowdown and before the minimum gain, ceilings and rounding. A horse’s own line only helps future descendants.

This applies to future workouts in existing careers. Earned stats, ceilings, budgets and retirement dates stay intact.

## Repeatable checks

Run `npm test`. The `develop` routine in [tests.mjs](tests.mjs) grooms the selected horse, buys the gallop as soon as funds permit, and uses intensive drills on the lowest available skill while avoiding immediate repeats. Below 38 fatigue it trains with at least 30 energy or runs Clover with no drills and at least 88 energy. Otherwise it rests. No feed or staff. Races use the game seed, 1/60-second steps, straight steering, continuous urging and bursts at steps 310, 1110 and 2190. Trophy income counts.

These scripted examples illustrate one routine. Actual players may progress faster or slower. Weeks count from the start of each horse’s schedule. A shortfall is the unspent budget at retirement.

| Horse given every week | Previous, perfect timing | Current, perfect timing | Current, two of three hits |
| --- | ---: | ---: | ---: |
| Copper Sky | 42 weeks | 57 weeks | 67 weeks |
| Midnight | 67 weeks | 3.3 short | 10.7 short |
| Pearl Mist | 45 weeks | 62 weeks | 70 weeks |
| Nova, Early foal from Copper Sky and Midnight, one speed line and gallop | 42 / 52 weeks¹ | 8.7 short | 13.9 short |

¹ Nova’s previous times use perfect timing and two hits respectively, before the final 32 points changed.

With **two parents sharing the calendar**, alternate Copper Sky and Midnight beginning with Copper Sky. Give Copper Sky the remaining weeks after Midnight retires. Both win three races by the end of year one in this check. At perfect timing Copper Sky finishes in week 74 and Midnight retires 18.6 short. At two hits they retire 0.6 and 25.2 short respectively. With the same breeding roll (seed 6), Nova starts with 73 speed without lines, 76 with one speed line and 79 with two. The total budget stays 346.

Before the final 32 points changed, all 100 Copper Sky × Midnight foals with one speed line finished in 40–75 weeks with two hits. The table repeats breeding seeds 1–100 with the gallop already built, the entire calendar devoted to the foal and third place assigned for every race. Each finish grants the same drills. Entries count horses that spent their full budget before retirement.

| Inherited lines | Final rate | Perfect timing | Two hits |
| --- | ---: | ---: | ---: |
| None | 15% | 0 | 0 |
| Speed | 23% | 0 | 0 |
| Speed and stamina | 31% | 4 | 0 |

The third-generation test combines two unrelated families carrying five lines in total. With perfect timing that runner finishes with at least 12 racing weeks left. Other pairings, staff, feed and recovery upgrades can change these results.

## Save compatibility

Version 4 stores the last two workout dates per horse. Older saves start with an empty history and keep purchased buildings. For version 2 and 3 runners, the game takes the later of the new retirement date and 12 weeks after migration, capped at the old retirement date. It stores any extension as a fixed week so reloads cannot renew it. Already retired horses stay retired. Version 1 keeps its original development conversion and a minimum of 12 weeks before retirement.
