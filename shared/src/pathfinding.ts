import EasyStar from "easystarjs";
import type { MarketMap } from "./map.js";

function createEasyStar() {
  const mod = EasyStar as unknown as {
    js?: new () => {
      setAcceptableTiles(tiles: number[] | number): void;
      enableSync(): void;
      setGrid(grid: number[][]): void;
      setIterationsPerCalculation(iterations: number): void;
      findPath(
        startX: number,
        startY: number,
        endX: number,
        endY: number,
        callback: (path: { x: number; y: number }[] | null) => void,
      ): number;
      calculate(): void;
    };
    default?: { js: new () => never };
  };
  const Ctor = mod.js ?? (EasyStar as unknown as { default: typeof mod }).default?.js;
  if (!Ctor) throw new Error("easystarjs failed to load");
  return new Ctor();
}

export class MarketPathfinder {
  private readonly star: ReturnType<typeof createEasyStar>;

  constructor(map: MarketMap) {
    this.star = createEasyStar();
    this.star.setGrid(map.walk.map((row) => row.slice()));
    this.star.setAcceptableTiles([0]);
    this.star.enableSync();
    this.star.setIterationsPerCalculation(2000);
  }

  refresh(map: MarketMap): void {
    this.star.setGrid(map.walk.map((row) => row.slice()));
  }

  find(sx: number, sy: number, ex: number, ey: number): { x: number; y: number }[] {
    let result: { x: number; y: number }[] = [];
    this.star.findPath(sx, sy, ex, ey, (path) => {
      result = path ?? [];
    });
    this.star.calculate();
    return result;
  }
}
