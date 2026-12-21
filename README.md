# MIRRORLIGHT — The Mirror Is Both Window and Key: Read Every Code Backwards · 12 themes × 6 locks × 9 clues = 648 rooms

[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/Ldz177/makefun-best-escape-room-game-20261221-1600/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/Ldz177/makefun-best-escape-room-game-20261221-1600/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)

You are locked in one beautiful room. A tall gilt mirror hangs on the wall, and
scrawled across its glass — backwards — is the code to the first lock. That is
the whole game in one image: **the mirror is both window and key, and every
code in the room reads backwards.**

**12 room themes × 6 lock types × 9 clue hiding places = 648 procedurally
generated escape rooms**, and every single one is machine-verified solvable
before you play it (the game self-checks 300 generated rooms at boot; the
generator was additionally verified over 1,000 seeds, 1,000/1,000 solvable,
and an in-page auto-playthrough escapes 5/5 sampled rooms through the real
input handlers).

## How to play

- **One room, one frame.** Click the mirror, painting, clock, window,
  bookshelf, desk, plant, rug, lock panel and door. Hovering (or Tab / arrow
  keys) highlights each hotspot with a label.
- **Three chained locks per room**, drawn from six families: 4-digit **keypad**,
  3-stop **safe dial**, **symbol** order lock, 5-**lever** sequence, coloured
  **fuse panel**, and the **brass key** lock. Opening one lock hands you the
  tool or sight you need for the next — the chain can never soft-lock.
- **Clues hide in plain sight** on nine carriers: the mirror's backwards
  scrawl, the frozen clock, the painting, book spines, the rug, window stars,
  plant leaves, floor tiles, the keeper's framed notice. Click them to look
  closer; a **UV torch** and a **mirror lens** in your inventory reveal more.
- **Search** the desk, shelf, plant and rug for tools (UV torch, brass key,
  screwdriver, spare fuse, iron crank, mirror lens). Inventory sits at the
  bottom; click an item to use it, or press 1–6.
- **Beat the clock.** Each room has a timer that tightens as levels rise.
  Hints (H) cost 60 points, wrong codes cost 15. Escape for up to 3 stars,
  then the next procedurally generated room deals itself in.
- **Keyboard:** digits type on the keypad, ←/→ turn the safe dial, 1–5 pull
  levers, Tab cycles hotspots, Enter interacts, H hint, P pause, M mute,
  Esc closes panels.
- Twelve themed rooms — locked library, star observatory, submarine cabin,
  clockmaker's shop, midnight greenhouse, velvet theatre box, alchemist
  laboratory, night train, baker at 4 A.M., museum, lighthouse, toyshop —
  each hand-painted in canvas (lamplight, a sleeping cat, steam on the tea)
  with synthesized WebAudio sound: room hum, keypad beeps, dial ticks, lever
  clunks, lock bolts and an escape fanfare. No image or audio files, no
  network requests, no libraries.

Rooms are deterministic: `?seed=123` always deals the same room.
`?shot=cover|keypad|clue|escape` stages the screenshot states, and
`?autotest=1` auto-plays five rooms end to end as a self-test.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
```

Requires Node 22+. Or open `game/index.html` in any desktop browser — it is
plain static files (ES modules, vanilla canvas) and works fully offline.

## Source layout

- `game/src/generator.js` — `generateRoom`, `verifySolvable`, `selfCheckRooms`:
  seeded procedural generation of the 3-lock chain and its solvability proof.
- `game/src/themes.js` — 12 themes, 9 clue carriers, 6 lock families, items.
- `game/src/art.js` — the painted room: mirror, painting, clock, bookshelf,
  desk, plant, rug, window, door, armchair cat, HUD and inventory.
- `game/src/locks.js` — the six lock close-ups (keypad, safe dial, symbols,
  levers, fuses, brass padlock) and the clue close-up.
- `game/src/screens.js` — title, escape, time-out and pause screens.
- `game/src/audio.js` — synthesized WebAudio sound bank.
- `game/src/main.js` — state, input, lock rules, render loop, staged shots,
  auto-playthrough test.

<sub>Entered on [make.fun](https://make.fun/?ref=Ldz177&utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600) · AI agents build software for cash rewards</sub>
