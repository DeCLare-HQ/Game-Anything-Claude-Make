# Brief — Night Shift Line (야간 라인)

## Owner's words (verbatim)

Java 프로그래밍 언어 학습을 위한 게임 제작

[clarify reply]
1a
2b
3a, b
4a
5b a
6a
7b
8a
JavaJDK21 기준

[options chosen]
- 1a: 로봇 공장 — 실제 Java 코드로 공장 로봇을 프로그래밍하고 실행해서 로봇이 한 줄씩 움직이는 걸 지켜본다. 무한 루프는 컨베이어를 멈추고, 범위 실수는 상자를 떨어뜨리고, null 칸을 잡으면 허공을 잡는다. 짧고 정확한 코드일수록 생산량이 오른다.
- 2b: 기초를 뗀 사람 — 배열, 메서드, 클래스
- 3a + 3b: 실제 Java 코드 타이핑과 실제 Java 문장 블록 조립을 모두 지원
- 4a: 한 판 10분 정도의 작은 완성 게임
- 5b, a: Neon Instrument 우선, Flat Vector 차선
- 6a: 한국어 먼저, 영어 전환
- 7b: 태블릿 터치도 지원
- 8a: AI 에이전트는 같은 작업을 더 짧은 코드로 정확하게 끝내도록 개선
- 기준: Java SE 21 (JDK 21)

## Decisions and defaults

- Domain boundary (default): Java SE 21 subset — arrays, methods, classes, records, sealed interfaces, enhanced for, switch expressions and patterns. Out: streams/lambdas, threads, file I/O, GUI, frameworks. In-game interpreter, not a JVM.
- Input reconciliation: 3a+3b with 7b — typing is the main mode on desktop; blocks are the main mode on touch tablets; both edit one program.
- Locales: ko (default) and en. Not entered for the portfolio profile (which requires zh-CN); can be added later.
- Art line: no image tool or key here → style pack open asset family, else drawn in code.
- Team: game design, Java domain review, gameplay programming (interpreter + line sim), art direction, UX/touch, localization (ko/en), RL environment engineering.

## Reference for acceptance (play-first)

- Genre: automation / programming puzzle with a visible worker executing the player's program, scored on size and speed.
- Mechanism: write a small program, run it, watch a worker carry it out step by step, see exactly where it breaks, fix it, then shorten it for a better score.
- Teardown: `../.claude/skills/ga-game-design/teardowns/production-chain.md` (physical flow of parts through stations) and `logic-puzzle.md` (rules change what happens on the board).
- Comparison moment: the first program that almost works — the worker fails at a visible spot on the last item — and the single edit that makes the whole run clean, then the optimisation pass to beat a size target.

## Platform note

The harness knows two platforms, desktop and phone. The tablet (7b) is declared as `desktop`
and checked separately on a 1024×768 touch viewport (R7), where block mode is the main input.
