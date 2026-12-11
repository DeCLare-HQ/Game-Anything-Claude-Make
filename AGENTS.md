# Game-Anything

When someone describes a game, start with the `ga-start` skill. If it is not loaded, read
`harness/skills/ga-start/SKILL.md` in the Game-Anything root: `node_modules/game-anything` in an
installed workspace, or the source checkout.
Use one short round of questions to choose a playable genre template, a look and a team.
Ask the owner to approve the style from a game screen mock-up, then share a short playable round for review.
For browser, image and fresh-session instructions, use your row in `integrations/HOSTS.md` under the same root.

## Game folders

Give every game its own folder directly under the workspace root `/home/user/Game-Anything-Claude-Make/`,
named after the game id (for example `/home/user/Game-Anything-Claude-Make/photosynthesis/`).
Create it with `npx --no-install ga init <game-id> --id <game-id> ...` from the root; never put a game outside the root or inside another game's folder.
