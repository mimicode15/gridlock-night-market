import Phaser from "phaser";
import { MAP_H, MAP_W, TILE, Tile, buildMarketMap } from "@gridlock/shared";
import { floorKey, placeMarketDecor, tileTexture } from "../gfx/PixelTextureFactory";

export class LobbyScene extends Phaser.Scene {
  private rain?: Phaser.GameObjects.Particles.ParticleEmitter;
  private walkers: Phaser.GameObjects.Sprite[] = [];
  private waterFrame = 0;
  private tiles: Phaser.GameObjects.Image[][] = [];
  private map = buildMarketMap();

  constructor() {
    super("lobby");
  }

  create(): void {
    this.map = buildMarketMap();
    this.tiles = [];
    for (let ty = 0; ty < MAP_H; ty++) {
      this.tiles[ty] = [];
      for (let tx = 0; tx < MAP_W; tx++) {
        const tile = this.map.grid[ty][tx];
        const key = tile === Tile.FLOOR ? floorKey(tx, ty) : tileTexture(tile, false, 0, 2, tx, ty);
        const img = this.add.image(tx * TILE + 8, ty * TILE + 8, key);
        img.setDepth(tile === Tile.WALL || tile === Tile.FENCE ? 3 : 1);
        img.setVertexRoundMode("fullAuto");
        this.tiles[ty][tx] = img;
      }
    }

    placeMarketDecor(this);

    this.add.image(16 * TILE, 26 * TILE, "shadow").setDepth(7);
    this.add.image(19 * TILE, 26 * TILE, "shadow").setDepth(7);
    this.add.sprite(16 * TILE, 25 * TILE, "maya_down_0").setDepth(8);
    this.add.sprite(19 * TILE, 25 * TILE, "dev_down_0").setDepth(8);
    this.add.image(31 * TILE, 12 * TILE, "shadow").setDepth(7);
    this.add.sprite(31 * TILE, 11 * TILE, "vex").setDepth(8);
    this.add.image(17 * TILE + 8, 19 * TILE, "booth_none_none_0_0").setDepth(6);

    for (let i = 0; i < 8; i++) {
      const spr = this.add.sprite(40 + i * 50, 180 + (i % 3) * 24, `cust_${i % 4}_0`).setDepth(7);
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
      quantity: 1,
      frequency: 50,
      alpha: { start: 0.35, end: 0 },
    });
    this.rain.setDepth(20);

    this.cameras.main.setZoom(2.5);
    this.cameras.main.centerOn((MAP_W * TILE) / 2, (MAP_H * TILE) / 2);
    this.cameras.main.setBackgroundColor("#2C354D");

    if (this.renderer.type === Phaser.WEBGL) {
      this.cameras.main.filters.internal.addVignette(0.5, 0.5, 0.95, 0.18);
    }
  }

  update(_t: number, dt: number): void {
    this.waterFrame += dt;
    const water = Math.floor(this.waterFrame / 400) % 2;
    const step = Math.floor(this.time.now / 180) % 2;
    for (let ty = 0; ty < MAP_H; ty++) {
      for (let tx = 0; tx < MAP_W; tx++) {
        if (this.map.grid[ty][tx] === Tile.WATER) {
          this.tiles[ty][tx].setTexture(tileTexture(Tile.WATER, false, water, 2, tx, ty));
        }
      }
    }
    for (let i = 0; i < this.walkers.length; i++) {
      const spr = this.walkers[i];
      spr.setTexture(`cust_${i % 4}_${step}`);
      spr.y = 180 + (i % 3) * 24 + (step ? 1 : 0);
    }
  }
}
