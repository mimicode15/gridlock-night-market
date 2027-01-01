import Phaser from "phaser";
import { MAP_H, MAP_W, TILE, Tile, buildMarketMap } from "@gridlock/shared";
import { tileTexture } from "../gfx/PixelTextureFactory";

export class LobbyScene extends Phaser.Scene {
  private rain?: Phaser.GameObjects.Particles.ParticleEmitter;
  private walkers: Phaser.GameObjects.Sprite[] = [];
  private waterFrame = 0;

  constructor() {
    super("lobby");
  }

  create(): void {
    const map = buildMarketMap();
    for (let ty = 0; ty < MAP_H; ty++) {
      for (let tx = 0; tx < MAP_W; tx++) {
        const tile = map.grid[ty][tx];
        const key =
          tile === Tile.FLOOR
            ? `tile_floor_${(tx + ty) % 3}`
            : tileTexture(tile, false, 0);
        this.add.image(tx * TILE + 8, ty * TILE + 8, key).setDepth(tile === Tile.WALL ? 4 : 0);
      }
    }

    this.add.image(31 * TILE, 11 * TILE, "vex").setDepth(8);
    this.add.image(17 * TILE, 19 * TILE, "booth_none_none_0_0").setDepth(6);

    for (let i = 0; i < 8; i++) {
      const spr = this.add.sprite(40 + i * 50, 180 + (i % 3) * 24, `cust_${i % 4}`).setDepth(7);
      this.walkers.push(spr);
      this.tweens.add({
        targets: spr,
        x: spr.x + 80 + (i % 2) * 40,
        duration: 4000 + i * 300,
        yoyo: true,
        repeat: -1,
      });
    }

    this.rain = this.add.particles(0, 0, "rain", {
      x: { min: 0, max: MAP_W * TILE },
      y: -8,
      lifespan: 1800,
      speedY: { min: 40, max: 80 },
      speedX: { min: -8, max: 4 },
      quantity: 2,
      frequency: 40,
      alpha: { start: 0.55, end: 0 },
    });
    this.rain.setDepth(20);

    this.cameras.main.setZoom(2);
    this.cameras.main.centerOn((MAP_W * TILE) / 2, (MAP_H * TILE) / 2);
    this.cameras.main.setBackgroundColor("#14111D");

    if (this.renderer.type === Phaser.WEBGL) {
      this.cameras.main.filters.internal.addVignette(0.5, 0.5, 0.9, 0.35);
    }
  }

  update(_t: number, dt: number): void {
    this.waterFrame += dt;
    void this.walkers;
  }
}
