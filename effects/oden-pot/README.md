# 오뎅 전골 냄비 (pixelfx `fire/oden-pot`)

휴대용 가스버너 위에서 끓는 일본식 오뎅 전골 픽셀아트 루프 이펙트입니다.

- 136×136 px, 3초 루프, 30 fps, 원점 = 바닥 중앙 (68, 126)
- 내용물: 무, 달걀, 치쿠와, 곤약(꼬치), 아츠아게, 다시마 매듭, 어묵볼 꼬치
- 움직임: 재료가 살짝 들썩임, 국물 기포가 올라와 터짐, 파란 가스불이 일렁임, 김이 피어오름

| 파일 | 용도 |
|---|---|
| `oden-pot.js` | pixelfx 이펙트 소스 (`src/fx/fire/`에 넣어 사용) |
| `oden-pot.png` + `oden-pot.json` | 스프라이트 시트 (Aseprite 형식 JSON, 모든 엔진용) |
| `anim.gif` | 미리보기 애니메이션 |
| `contact.png` | 프레임 컨택트 시트 |

옵션: `palette`(국물 색 8단계), `flame`(불꽃 5단계), `pot`(냄비 유약 7단계), `seed`.
예) 빨간 불꽃: `node tools/render.mjs fire/oden-pot --opts '{"flame":["#400","#a10","#f40","#fa4","#fff"]}'`
