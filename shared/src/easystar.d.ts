declare module "easystarjs" {
  export interface EasyStarInstance {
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
  }

  const EasyStar: {
    js: new () => EasyStarInstance;
  };

  export default EasyStar;
}
