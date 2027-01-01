# GRIDLOCK: NIGHT MARKET

Two partners. One $40 bankroll. Four minutes to build a neon street-food booth, survive the night-market rush, and clear $100 net cash before the City Inspector bell — while out-earning Vex Corp across the alley.

Maya hauls, welds, and cooks. Dev prices the menu, scouts Vex, and wires big purchases. The shift is won at $100.00 net cash after any loan-shark repayment.

## Requirements

- Node.js 20 or newer
- npm 10 or newer

## Run locally

From this folder:

```bash
npm install
npm run dev
```

Then open:

- Game: [http://localhost:5173](http://localhost:5173)
- Match server health: [http://localhost:2567/health](http://localhost:2567/health)

`npm run dev` starts the Colyseus match server on port 2567 and the Vite client on port 5173.

## How to test

### 1-screen test (fastest)

1. Open [http://localhost:5173](http://localhost:5173)
2. Click **1-SCREEN TEST MODE**
3. Both partners spawn at the south gate
4. Walk Maya with **WASD** and Dev with **Arrow keys** onto the glowing READY pads
5. After the comic beat, the gate opens and the 4:00 clock starts

Controls in 1-screen mode:

| Partner | Move | Act | Extra |
| --- | --- | --- | --- |
| Maya | WASD | E or Space | Break crates, lift scrap, cook |
| Dev | Arrow keys | Enter | Q / R change price, scout Vex truck |

### Two-window co-op

1. Window 1: click **CREATE BOOTH** and note the 4-letter code in the HUD
2. Window 2: type that code and click **JOIN**
3. Maya is Window 1, Dev is Window 2
4. Both stand on READY to start the clock

Purchases over $10 need a dual-key wire: one partner requests, the other confirms within 6 seconds.

If a window refreshes, the seat is held for 30 seconds and the clock pauses.

## Shift loop

1. **Build (4:00–2:45):** fill Frame, Power, and Stock on the gold Plaza Pad, then both hold act for 1.5s to open
2. **Service:** customers pathfind to the better deal of price vs hype; cook by holding act at the counter
3. **0:45 shock:** District Blackout, Flash Monsoon, or a Vex price dump
4. **0:00:** itemized P&L, S/A/B/C rank, Play Again in the same room

Win condition: **$100.00 net cash** after the bell. Below that, the booth is foreclosed.

Free scrap lives in the west yard (tap the pallet three times). Depot gear is on the north counter. Dev can hold act at Vex's truck for 1.2s to unlock the $6 surplus crate.

If cash hits $0, the loan shark on the southwest lane offers +$15 now and −$22 at the bell.

## Typecheck

```bash
npm run typecheck
```

## Production build

```bash
npm run build
```

## Push to your own GitHub repo

This workspace is intentionally not initialized as a git repo. When you are ready:

```bash
git init
git add .
git commit -m "Ship GRIDLOCK: NIGHT MARKET"
git branch -M main
git remote add origin https://github.com/<you>/<repo>.git
git push -u origin main
```

Replace the remote URL with your repository.
