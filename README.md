# Emberfall Duel 🏮

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/shiyingusa/ember-duel-20261218/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/shiyingusa/ember-duel-20261218/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A lantern-lit, turn-based card duel against **the Lantern Keeper**, built as
static files that play offline in a desktop browser. No network requests, no
build step, no dependencies.

## How to play

- Both duelists start at **32 life**. Shield absorbs damage first —
  **shatter** cards pierce straight through it.
- Spend **ember** 🔥 to play cards. Ember starts at 3 and grows by 1 each
  round, up to 6. You draw 1 card at the start of your turn (hand limit 7).
- Four suits — Ember 🔥, Tide 🌊, Leaf 🍃, Star ✨ — and eight kinds of card:
  strike, shatter, drain, shield, ward, mend, draw and surge.
- **Resonance ✨:** play two cards of the same suit in a row during your turn
  and the second gains **+2 power**. Resonant cards in your hand are badged.
- Run out of deck and **fatigue** starts biting: 1, then 2, then 3… damage
  for every card you cannot draw.
- The Keeper plays to win: it takes lethal when it sees it, mends when hurt,
  and chases resonance of its own. Its hand is face-up — read it and plan.

### Controls

| Input | Action |
|---|---|
| Click a card / keys `1`–`7` | Play that card |
| **End Turn** button / `E` / `Enter` | End your turn |
| `M` | Mute / unmute sound |
| `R` | Start a new duel |

## Run it

Open `game/index.html` directly, or serve it:

```sh
node serve.ts          # http://localhost:8124/
```

Screenshot presets for reviewers: `?shot=title`, `?shot=table`,
`?shot=win`, `?shot=loss` render deterministic states.

## Layout

- `game/` — `index.html`, `style.css`, `cards.js` (card pool + decks),
  `app.js` (rules, AI, rendering, sound)
- `main.ts` — copies `game/` + `screenshots/` to `MAKEFUN_OUTPUT_DIR`
  (default `/output`) and writes `dossier.json`
- `vendor/makefun-game.ts` — vendored dossier builder, unchanged
- `screenshots/` — title, table, victory and defeat renders

## License

MIT — see [LICENSE](LICENSE).
