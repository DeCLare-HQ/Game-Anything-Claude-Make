# Style review — open

| Pack | Target set | Revision |
|---|---|---|
| Neon Instrument (first preference) | production/evidence/target-set-neon.json | b27c989adb335b5d94bd494d6681abab396e8ae12bc3e921c00da02550814317 |
| Flat Vector (second) | production/evidence/target-set-flat.json | f6208f4786b09132a7ffa8f6cea5d92066cdeac64975bbddd1bb28d90f378b2c |

Tablet stills (supplementary, 1024×768 touch, block mode): `production/evidence/style-*-tablet-*.png`.
Mock-up source: `mockup.html?pack=neon|flat&device=desktop|tablet&lang=ko|en` (fonts: Noto Sans KR, IBM Plex Mono, Atkinson Hyperlegible, loaded from a local `fonts/` copy when rendering).

Record the owner's verdict with:
`npx ga checkpoint java-night-shift style --target-set <set> --revision <revision> --verdict approve|revise --note "<owner's exact words>"`
