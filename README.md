# Pasar Malam Grand Prix — 12 Karts, 3 Laps, 9 Power-Ups, 6 Circuits, 19 Feats, Championship, Bengkel

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/banakaba619-pecut/pasar-malam-grand-prix/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/banakaba619-pecut/pasar-malam-grand-prix/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

A pseudo-3D kart racer through an Indonesian night market: 12 karts on
the grid, 3 laps, 9 power-ups, and 6 circuits (Pasar Malam, Dermaga
Fajar, Kebun Teh, Gunung Bara, Sawah Emas, Kota Lentera) unlocked by
podium finishes, plus a 3-race championship with points standings. Built for
[Make the best kart racer game](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
on make.fun.

## The signature mechanic: JADWAL PASAR

The shortcut gate runs on a published schedule, forecast on the HUD
from the first second — never random:

- **Lap 1** — gate closed (hit it and you slow down)
- **Lap 2** — shortcut open in the right lane: cut the market alley
- **Lap 3** — the dragon gate wakes: a serpent arch over the road, eyes glowing, fire breath — its boost lane is in the right lane

The forecast panel always shows what is next and the exact countdown
to the gate, so you plan your racing line a lap ahead.

## The 9 power-ups

Position-weighted, so the back of the field gets the comeback tools:
🌶 Sambal Boost · ☂ Payung Shield · 🍌 Pisang Slip · ◆ Ketupat Magnet ·
🧋 Es Teh Slow Field · ✦ Petasan Stun · 🪁 Layangan Draft ·
◐ Batik Ghost · ◎ Gong Comeback (positions 9–12 only).

Plus drift-to-boost (hold Shift while steering, release for fire),
boost pads, rubber-banding AI with its own items, a live
LAP/POS counter, a 12-kart progress strip with the gate marked, and a
saved racing licence: podium stamps, best laps, wins, circuit
unlocks and 19 licence feats persist in localStorage. Coins from
finishes, falling-lantern pickups and a daily festival mission feed
the bengkel: 3 upgrade lines × 3 levels (engine top speed, tires
steer/drift, item-bag boost) with price and effect shown before you
buy, plus gold/silver/bronze time-trial medals per circuit. A
hot-air balloon and the market train cross the sky while you race. A pit-pasar
lane (left, 30% into every lap) swaps your item and sends you out
boosted, and every race names a rival you duel for position. Live standings
with exact gaps, a minimap with every kart, a best-lap ghost kart,
festival events per lap (fireworks lap 2, the waking dragon gate + kite crosswind lap 3), painterly dusk layers over three mountain depths and
live race commentary keep the whole story readable in one frame.
Just before the gate, every lap, a barongsai lion-dance troupe
performs on the left verge — sweep past close on the left and the
drumbeat boosts you (+6 coins), the left-line answer to the
right-lane shortcut. Rival karts carry readable number plates and name tags, and item effects
read at screenshot scale: payung shield domes with ribs, petasan stun
stars orbiting a spinning rival, and sambal boost flames.

## Controls

- **A/D or ←/→** steer (mouse also steers) · auto-gas, **S/↓** brake
- **Shift** drift → release for boost · **E / Enter / click** use item
- **1–6** pick circuit on the title · **C** championship (3 races, points) · **G** bengkel upgrades (1/2/3 buy) · **P** pause · **M** mute · **R** restart

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or open `game/index.html` directly in desktop Chrome. Static files
only, no build step, no network requests, no libraries — every sprite
is drawn in code and every sound is procedural WebAudio.

## Source layout

One job per file under `game/src/`: `config.js` (circuits, karts,
items), `track.js` (road building + gate schedule), `karts.js` (AI +
kart art), `items.js` (the 9 power-ups), `render.js` (sky, road,
sprites), `hud.js` (counter, forecast, standings, minimap, licence, podium),
`events.js` (festival laps, commentary, ghost pace), `festival.js` (painterly dusk, dragon gate, boost feel), `garage.js`
(bengkel upgrades, medals, daily mission), `audio.js`,
`save.js`, and a lean `main.js` race loop.
