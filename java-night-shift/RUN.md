# Night Shift Line (야간 라인)

## 한국어

작업 폴더 최상위에서 `npx --no-install ga serve java-night-shift`를 실행하고 표시된 주소를 엽니다.
주소 끝에 `?lang=en`을 붙이면 영어, `?lang=ko`(기본)는 한국어입니다. `?seed=7`로 같은 야간 트럭 주문을 다시 볼 수 있습니다.

- 베이마다 단말 위쪽의 **작업 지시서**에 목표, 조건, 입출력 예시가 있습니다. 코드를 넣기 시작하면 접히고, 눌러서 다시 펼칠 수 있습니다.
- 오른쪽 **제어 단말**에서 문장을 골라(블록) 또는 직접 입력해서(코드) 로봇의 Java 메서드를 짭니다.
- **▶ 실행**을 누르면 로봇이 연습 상자로 코드를 한 줄씩 실행하고, 통과하면 야간 트럭 주문 3건으로 다시 실행합니다.
- 멈추면 단말에 멈춘 줄과 이유(Java 예외)가 나옵니다. 고쳐서 다시 실행하세요.
- 실행 한 번에 교대 시간 15분(컴파일 오류는 2분), 블록 하나에 30초, 토큰 하나에 10초가 듭니다.
- 막히면 **힌트**(베이당 3단계, 하나에 −15점)를 보세요. 3단계는 정답 코드와 누를 블록 순서를 보여 줍니다.
- 그래도 어려우면 **패스**(두 번 눌러 확정)로 다음 베이로 넘어갑니다. 그 베이 점수 100점을 잃습니다.
- 점수 = 클리어한 베이 × 100 − 코드 토큰 수 − 힌트 × 15. 두 베이를 모두 통과하면 교대 완료입니다.
- 코드 모드 단축키: Tab은 들여쓰기, Ctrl+Enter는 실행입니다.

## English

From the workspace root run `npx --no-install ga serve java-night-shift` and open the printed URL.
Add `?lang=en` for English (`?lang=ko`, the default, is Korean). `?seed=7` replays the same night truck orders.

- Each bay's **work order** at the top of the terminal states the goal, the rules and an input/output example. It folds once you start coding; tap it to open it again.
- Build the robot's Java method in the **control terminal** on the right, by picking statements (Blocks) or typing (Code).
- **▶ Run** executes the code line by line on the practice crates, then on three night truck orders.
- When it stops, the terminal shows the line and the reason (the Java exception). Fix it and run again.
- A run costs 15 shift minutes (2 for a compile error), a block 30 seconds, a token 10 seconds.
- Stuck? Take a **hint** (three levels per bay, −15 points each). The third shows an answer and the blocks to tap, in order.
- Still stuck? **Pass** (tap twice to confirm) moves on to the next bay and forfeits that bay's 100 points.
- Score = cleared bays × 100 − code tokens − hints × 15. Clear both bays to finish the shift.
- In Code mode, Tab indents and Ctrl+Enter runs.

## Agents

`npx --no-install ga env java-night-shift` serves the same rules headlessly. Difficulty 1 starts from a nearly
finished program, 2 from a started one that may carry a teammate's bug, 3 from an empty terminal with decoys
and typing. The informed baseline is `agents/informed.mjs`. Env tasks measure unaided coding, so they switch
`hint` and `pass` off (`help: false` in the task spec). In normal play they are legal actions: a pass earns
nothing for its bay, and an episode with any pass never counts as a success.
