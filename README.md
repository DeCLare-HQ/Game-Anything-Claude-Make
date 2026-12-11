# Game-Anything 학습 게임 작업실

[HKUDS/Game-Anything](https://github.com/HKUDS/Game-Anything)로 학습 게임을 만드는 작업 공간입니다.

## 처음 설정

```sh
bash scripts/setup.sh
```

- Game-Anything를 받아서 이 폴더에 `ga` CLI와 스킬을 설치합니다.
- Node.js 20.10 이상이 필요합니다.
- 내 컴퓨터에서는 설치 후 `npx --no-install playwright install chromium`도 실행하세요.

## 게임 만들기

Claude Code에서 이렇게 말하면 됩니다: `ga-start로 "광합성 과정을 배우는 게임" 만들어줘`

| 명령 | 하는 일 |
|---|---|
| `npx --no-install ga serve <폴더>` | 게임 미리보기 주소 |
| `npx --no-install ga verify <폴더>` | 6가지 품질 검사 |
| `npx --no-install ga init <폴더> --id <id> --title "<제목>" --template room-management` | 템플릿으로 새 게임 |

## 폴더 규칙

게임마다 `/home/user/Game-Anything-Claude-Make/<게임-id>/` 폴더를 하나씩 만듭니다 (예: `first-game/`, `photosynthesis/`).

## 들어 있는 것

- `first-game/` – 빵집 템플릿으로 만든 테스트 게임
- `.mcp.json` – Serena, Context7 MCP 서버 (처음 열 때 승인 필요)
- `추천목록.md` – 함께 쓰면 좋은 도구 목록
