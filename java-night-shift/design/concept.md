# Concept — Night Shift Line (야간 라인)

Reference: genre automation / programming puzzle; mechanism "write, run, watch a worker execute, fix, shorten";
teardowns `production-chain.md` and `logic-puzzle.md`; comparison moment in `../brief.md`.

## Activity first

- Who uses Java? A software engineer who automates machines. Best verb: write a short program, run it, watch it act.
- Stakes per attempt: the crates on this run. Per shift: the night's order quota and the energy budget. Per game: the robot roster you keep.
- Knowledge that changes the outcome: the JLS rules in `sources.md`. Each misconception is a visible novice mistake on the line.
- Existing genre that is already this activity: automation programming puzzles scored on size and speed.
- Collection: the blueprint shelf — every method and class you write becomes a reusable part for later bays (methods and classes as tools, not as vocabulary).

## Calibration (the obvious design must fail)

"A Java snippet appears; pick its output from four answers; a correct answer moves the robot one step."

| # | Score | Why |
|---|---|---|
| 1 | 0 | "learn Java" adjectives only |
| 2 | 0 | no dynamic |
| 3 | 0 | one right answer per turn, shown among four |
| 4 | 0 | knowledge is a quiz |
| 5 | 1 | robot moves, but consequence is "correct/incorrect" text |
| 6 | 1 | backdrop robot |
| 7 | 0 | nothing to follow |
| 8 | 0 | same questions |

Total 2/16, dimension 3 = 0 → fails as required. The scorer is not too generous.

## Concept 1 — Night Shift Line (chosen)

**Pitch.** You are the night-shift engineer of an automated depot. Each bay has a robot arm whose behaviour is a Java method you write. Orders roll in on the conveyor; press Run and the line plays your code one statement at a time. Hit the quota before the shift clock ends, with as little code and energy as you can.

**Experience target (moment).** "My loop swept the belt and the last crate slid off the end — the arm slammed the line stop because I wrote `i <= bays.length`. I changed one character, re-ran, and the whole night ran clean with three energy cells left."

**Dynamics → behaviour you could film.**
- Tension of the run: the player watches the arm approach the edge case (last bay, empty slot) and leans in. Filmed: the highlighted line marching in step with the arm.
- Generalise or hard-code: visible test crates tempt hard-coded indices; the night truck later brings unseen orders (different counts, null slots, runtime-printed labels). Filmed: hard-coded code winning the practice run, then failing on the truck.
- Compression: after it works, the player rewrites with a method or a class to cut lines and energy. Filmed: the size meter dropping, the arm doing the same work in fewer steps.

**Mechanics.**
- Each executed statement costs one energy step; each source line counts toward size. Two meters, one quota.
- Bays (6 per shift, ~90 s each): copy/route crates (arrays, bounds), split loads (int division, %), repack via a helper method (pass-by-value), route by label (== vs equals), shared counter robots (static vs instance), crate kinds as a sealed interface with records and an exhaustive switch.
- Run, step, pause and rewind; the failing line and the arm's position are shown together.
- Blocks and text edit one AST; blocks are real Java statements.

**Real decisions (dimension 3).** Every bay offers at least three working solutions with different size/energy trade-offs (unrolled, loop, helper method, class). The cheapest-looking one (hard-code the visible crates, == on labels that happen to be literals) passes the practice run and fails on the night truck. Spending a method now costs lines in this bay but pays back in later bays through the blueprint shelf.

**Knowledge in the rules (dimension 4).** Swap test: if indices were 1-based, division rounded, arrays passed by copy or == compared text, the winning solutions change and the trap orders stop being traps. The best strategy depends on JLS behaviour.

**First minute.** The opening bay shows one robot, one crate, one empty line under `void work(Crate[] bays)`. The code panel sits beside the robot; the first block `arm.pick(bays[0]);` glows on the shelf once. Run → the arm lifts the crate → the next crate arrives and the line is clearly too short.

**Place and cast.** A neon-lit depot at 02:00. Cast: the foreman Yun (radio voice, reacts to stalls and clean runs), the truck driver who waits at the dock and honks when late, and the robots, each with a nameplate and status lamp. First screenshot: dark depot, glowing conveyor, robot over bay 1, code panel with one blank line, quota 0/24. Payoff shot: all six bays lit green, the truck pulling away, size and energy medals.

**Replay.** Seeded night orders vary counts, null slots and label sources; medals for size and energy per bay; the shelf lets later bays be solved several ways. A second shift is worth playing to cut size.

### Scores (separate weakest-dimension pass)

| # | Score | Quoted evidence |
|---|---|---|
| 1 Experience target | 2 | "the arm slammed the line stop because I wrote `i <= bays.length`" |
| 2 Dynamics chain | 2 | "hard-coded code winning the practice run, then failing on the truck" |
| 3 Real decisions | 2 | "at least three working solutions with different size/energy trade-offs… the cheapest-looking one… fails on the night truck" |
| 4 Knowledge in rules | 2 | "if indices were 1-based… the winning solutions change" |
| 5 Feedback, first minute | 2 | "the failing line and the arm's position are shown together"; first block at the robot |
| 6 Place, cast, screenshot | 1 | Cast is mostly a radio voice; weakest dimension. Fix in greybox: Yun appears on a monitor beside the line and the driver at the dock reacts per bay. |
| 7 Fun to watch | 2 | a watcher can shout "less-than, not less-or-equal!" before the arm reaches the edge |
| 8 Replay | 2 | seeded night orders and size/energy medals |

**Total 15/16, no zero, dimension 3 = 2 → pass.** A separate reviewer (fresh session or person) has not scored it yet; that review is pending and will be added here.

## Concept 2 — Repair Patrol (dropped)

You walk a running line where pre-written code is broken and patch it with the fewest edits and runs.

| 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | Total |
|---|---|---|---|---|---|---|---|---|
| 2 | 1 | 1 | 2 | 2 | 1 | 1 | 1 | 11 |

Fails (dimension 3 = 1: each bug usually has one right patch). Its best part — reading failures on the line — is already in Concept 1.

## Template choice (after style approval)

No genre template carries a code editor and interpreter. Plan: start from the plain engine starter, keep the kernel's deterministic `window.__GA__` and headless environment, and borrow the production-chain template's belt and station staging. Recorded here for the owner; confirmed after the style checkpoint.

## RL capability

Skill: finish the same bay orders with shorter correct code. Actions: choose and place a statement block (legal edits only), run. Measure: orders correct on held-out seeds and program size. Baselines: random edits vs informed policy.
