import { MAP_H, MAP_W, Tile, WALKABLE } from "./constants.js";

export interface Landmark {
  tx: number;
  ty: number;
}

export interface MarketMap {
  grid: number[][];
  walk: number[][];
  scrapyard: Landmark;
  depot: Landmark;
  vexPod: Landmark;
  vexTruck: Landmark;
  vexCounter: Landmark;
  buildPad: Landmark;
  playerCounter: Landmark;
  gate: Landmark;
  readyMaya: Landmark;
  readyDev: Landmark;
  loanShark: Landmark;
  spawnMaya: Landmark;
  spawnDev: Landmark;
  customerSpawns: Landmark[];
}

function fill(grid: number[][], x: number, y: number, w: number, h: number, tile: number): void {
  for (let ty = y; ty < y + h; ty++) {
    for (let tx = x; tx < x + w; tx++) {
      if (tx >= 0 && ty >= 0 && tx < MAP_W && ty < MAP_H) grid[ty][tx] = tile;
    }
  }
}

export function buildMarketMap(): MarketMap {
  const grid: number[][] = Array.from({ length: MAP_H }, () => Array(MAP_W).fill(Tile.FLOOR));

  fill(grid, 0, 0, MAP_W, 1, Tile.WALL);
  fill(grid, 0, MAP_H - 1, MAP_W, 1, Tile.WALL);
  fill(grid, 0, 0, 1, MAP_H, Tile.WALL);
  fill(grid, MAP_W - 1, 0, 1, MAP_H, Tile.WALL);

  // North wholesale depot
  fill(grid, 13, 1, 10, 4, Tile.WALL);
  fill(grid, 14, 2, 8, 2, Tile.DEPOT);
  grid[4][17] = Tile.FLOOR;
  grid[4][18] = Tile.FLOOR;

  // West scrapyard
  fill(grid, 1, 8, 8, 9, Tile.FENCE);
  fill(grid, 2, 9, 6, 7, Tile.FLOOR);
  grid[12][8] = Tile.FLOOR;
  grid[13][8] = Tile.FLOOR;
  grid[10][3] = Tile.CRATE;
  grid[10][4] = Tile.CRATE;
  grid[11][3] = Tile.SCRAP;
  grid[14][5] = Tile.CRATE;
  grid[15][4] = Tile.PALLET;
  grid[15][5] = Tile.PALLET;

  // Decorative pond
  fill(grid, 11, 10, 3, 2, Tile.WATER);

  // Ambient stalls
  fill(grid, 12, 6, 2, 2, Tile.STALL);
  fill(grid, 21, 6, 2, 2, Tile.STALL);
  fill(grid, 12, 16, 2, 2, Tile.STALL);

  // South plaza build pad
  fill(grid, 15, 18, 6, 3, Tile.PAD);
  fill(grid, 16, 21, 4, 1, Tile.COUNTER);

  // East Vex alley
  fill(grid, 27, 8, 8, 9, Tile.WALL);
  fill(grid, 28, 9, 6, 7, Tile.FLOOR);
  grid[12][27] = Tile.FLOOR;
  grid[13][27] = Tile.FLOOR;
  fill(grid, 29, 10, 4, 2, Tile.VEX);
  grid[12][31] = Tile.VEX;
  grid[14][32] = Tile.CRATE;
  grid[15][32] = Tile.CRATE;
  grid[15][33] = Tile.TRUCK;
  grid[14][33] = Tile.TRUCK;

  // Loan shark booth
  fill(grid, 3, 20, 3, 2, Tile.LOAN);
  grid[21][4] = Tile.FLOOR;

  // South gate
  fill(grid, 15, 24, 6, 1, Tile.GATE);
  grid[25][16] = Tile.READY;
  grid[25][19] = Tile.READY;
  grid[26][17] = Tile.FLOOR;
  grid[26][18] = Tile.FLOOR;
  fill(grid, 14, 24, 1, 3, Tile.WALL);
  fill(grid, 21, 24, 1, 3, Tile.WALL);

  const walk = grid.map((row) =>
    row.map((tile) => (WALKABLE.includes(tile) ? 0 : 1)),
  );

  return {
    grid,
    walk,
    scrapyard: { tx: 4, ty: 12 },
    depot: { tx: 17, ty: 5 },
    vexPod: { tx: 31, ty: 11 },
    vexTruck: { tx: 32, ty: 14 },
    vexCounter: { tx: 28, ty: 13 },
    buildPad: { tx: 17, ty: 19 },
    playerCounter: { tx: 17, ty: 22 },
    gate: { tx: 17, ty: 24 },
    readyMaya: { tx: 16, ty: 25 },
    readyDev: { tx: 19, ty: 25 },
    loanShark: { tx: 4, ty: 22 },
    spawnMaya: { tx: 16, ty: 26 },
    spawnDev: { tx: 19, ty: 26 },
    customerSpawns: [
      { tx: 17, ty: 5 },
      { tx: 10, ty: 13 },
      { tx: 25, ty: 13 },
      { tx: 17, ty: 23 },
      { tx: 8, ty: 18 },
      { tx: 26, ty: 18 },
    ],
  };
}

export function isWalkable(map: MarketMap, tx: number, ty: number): boolean {
  if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) return false;
  return map.walk[ty][tx] === 0;
}

export function facingTile(x: number, y: number, dir: string): { tx: number; ty: number } {
  const tx = Math.floor(x / 16);
  const ty = Math.floor(y / 16);
  if (dir === "up") return { tx, ty: ty - 1 };
  if (dir === "down") return { tx, ty: ty + 1 };
  if (dir === "left") return { tx: tx - 1, ty };
  return { tx: tx + 1, ty };
}
