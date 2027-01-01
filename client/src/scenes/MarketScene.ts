import Phaser from "phaser";
import {
  MAP_H,
  MAP_W,
  TILE,
  Tile,
  WORLD_H,
  WORLD_W,
  buildMarketMap,
  emptyInput,
  type GameSnapshot,
  type PlayerInput,
} from "@gridlock/shared";
import { SoundFX, startMusic, unlockAudio } from "../audio/SoundFX";
import { floorKey, placeMarketDecor, tileTexture } from "../gfx/PixelTextureFactory";
import type { Session } from "../net/Session";
import { el, formatClock, money, show } from "../ui/overlay";

interface SceneData {
  session: Session;
}

export class MarketScene extends Phaser.Scene {
  private session!: Session;
  private snap!: GameSnapshot;
  private map = buildMarketMap();
  private tiles: Phaser.GameObjects.Image[][] = [];
  private playerSprites = new Map<string, Phaser.GameObjects.Sprite>();
  private playerShadows = new Map<string, Phaser.GameObjects.Image>();
  private carrySprites = new Map<string, Phaser.GameObjects.Image>();
  private customerSprites = new Map<number, Phaser.GameObjects.Sprite>();
  private customerShadows = new Map<number, Phaser.GameObjects.Image>();
  private customerPrev = new Map<number, { x: number; y: number }>();
  private bubbleTexts = new Map<number, Phaser.GameObjects.Text>();
  private booth!: Phaser.GameObjects.Image;
  private vex!: Phaser.GameObjects.Sprite;
  private rain!: Phaser.GameObjects.Particles.ParticleEmitter;
  private sparks!: Phaser.GameObjects.Particles.ParticleEmitter;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private lastActionMaya = false;
  private lastActionDev = false;
  private lastEvents = "";
  private waterTick = 0;
  private follow?: Phaser.GameObjects.Sprite;
  private compass!: Phaser.GameObjects.Text;
  private holdRing!: Phaser.GameObjects.Graphics;
  private steam!: Phaser.GameObjects.Particles.ParticleEmitter;

  constructor() {
    super("market");
  }

  init(data: SceneData): void {
    this.session = data.session;
  }

  create(): void {
    unlockAudio();
    startMusic();
    this.map = buildMarketMap();
    this.snap = this.session.snapshot();
    this.drawMap();
    placeMarketDecor(this);
    this.booth = this.add.image(17 * TILE + 8, 19 * TILE, "booth_none_none_0_0").setDepth(6);
    if (this.renderer.type === Phaser.WEBGL) {
      this.booth.enableFilters();
      this.booth.filters?.internal.addGlow(0xffb703, 2, 0, 1).setPaddingOverride(null);
    }
    this.add.image(31 * TILE, 13 * TILE, "shadow").setDepth(7);
    this.vex = this.add.sprite(31 * TILE, 12 * TILE, "vex").setDepth(8);
    this.holdRing = this.add.graphics().setDepth(30);

    this.rain = this.add.particles(0, 0, "rain", {
      x: { min: 0, max: WORLD_W },
      y: -10,
      lifespan: 1600,
      speedY: { min: 50, max: 90 },
      quantity: 1,
      frequency: 46,
      alpha: { start: 0.32, end: 0 },
    });
    this.rain.setDepth(40);

    this.steam = this.add.particles(0, 0, "steam", {
      lifespan: 700,
      speedY: { min: -18, max: -8 },
      speedX: { min: -6, max: 6 },
      scale: { start: 0.7, end: 1.4 },
      alpha: { start: 0.7, end: 0 },
      frequency: 140,
      emitting: false,
    });
    this.steam.setDepth(14);

    this.sparks = this.add.particles(0, 0, "spark", {
      lifespan: 280,
      speed: { min: 20, max: 70 },
      scale: { start: 1, end: 0 },
      emitting: false,
    });
    this.sparks.setDepth(35);

    this.compass = this.add
      .text(0, 0, "", {
        fontFamily: "Silkscreen",
        fontSize: "8px",
        color: "#F7F1E1",
        backgroundColor: "#14111D",
      })
      .setScrollFactor(0)
      .setDepth(50);

    this.cameras.main.setBounds(0, 0, WORLD_W, WORLD_H);
    this.cameras.main.setZoom(3);
    this.cameras.main.setBackgroundColor("#2C354D");
    if (this.renderer.type === Phaser.WEBGL) {
      this.cameras.main.filters.internal.addVignette(0.5, 0.5, 0.95, 0.16);
    }

    const kb = this.input.keyboard!;
    this.cursors = kb.createCursorKeys();
    this.keys = kb.addKeys("W,A,S,D,E,Q,R,P,SPACE,ENTER,ONE,TWO,THREE,FOUR") as Record<
      string,
      Phaser.Input.Keyboard.Key
    >;

    this.session.onChange((snap) => {
      this.snap = snap;
    });

    show("lobby", false);
    show("hud", true);
    show("receipt", false);
    this.bindHud();
  }

  update(_t: number, dt: number): void {
    this.waterTick += dt;
    this.sendInputs();
    this.snap = this.session.snapshot();
    if (this.snap.gateOpen) {
      this.map.grid[24][15] = Tile.FLOOR;
      this.map.grid[24][16] = Tile.FLOOR;
      this.map.grid[24][17] = Tile.FLOOR;
      this.map.grid[24][18] = Tile.FLOOR;
      this.map.grid[24][19] = Tile.FLOOR;
      this.map.grid[24][20] = Tile.FLOOR;
    }
    this.syncWorld();
    this.syncHud();
    this.playEvents();
  }

  private drawMap(): void {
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
  }

  private sendInputs(): void {
    const solo = this.session.solo;
    const maya = this.readMaya();
    const dev = this.readDev();
    if (solo) {
      this.session.send("maya", maya);
      this.session.send("dev", dev);
    } else if (this.session.localRole === "maya") {
      this.session.send("maya", maya);
    } else {
      this.session.send("dev", this.readDevAsLocal());
    }
  }

  private readMaya(): PlayerInput {
    const input = emptyInput();
    input.dx = (this.keys.D.isDown ? 1 : 0) - (this.keys.A.isDown ? 1 : 0);
    input.dy = (this.keys.S.isDown ? 1 : 0) - (this.keys.W.isDown ? 1 : 0);
    const action = this.keys.E.isDown || this.keys.SPACE.isDown;
    input.action = action;
    input.actionPressed = action && !this.lastActionMaya;
    this.lastActionMaya = action;
    input.confirmWire = Phaser.Input.Keyboard.JustDown(this.keys.E) && this.snap.wire.active;
    if (this.session.solo) {
      input.priceDir = 0;
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.ONE)) input.ping = 1;
    if (Phaser.Input.Keyboard.JustDown(this.keys.TWO)) input.ping = 2;
    return input;
  }

  private readDev(): PlayerInput {
    const input = emptyInput();
    input.dx = (this.cursors.right?.isDown ? 1 : 0) - (this.cursors.left?.isDown ? 1 : 0);
    input.dy = (this.cursors.down?.isDown ? 1 : 0) - (this.cursors.up?.isDown ? 1 : 0);
    const action = Boolean(this.keys.ENTER.isDown);
    input.action = action;
    input.actionPressed = action && !this.lastActionDev;
    this.lastActionDev = action;
    if (Phaser.Input.Keyboard.JustDown(this.keys.Q)) input.priceDir = -1;
    if (Phaser.Input.Keyboard.JustDown(this.keys.R) || Phaser.Input.Keyboard.JustDown(this.keys.P)) input.priceDir = 1;
    input.confirmWire = Phaser.Input.Keyboard.JustDown(this.keys.ENTER) && this.snap.wire.active;
    input.takeLoan = Phaser.Input.Keyboard.JustDown(this.keys.FOUR);
    if (Phaser.Input.Keyboard.JustDown(this.keys.THREE)) input.ping = 3;
    return input;
  }

  private readDevAsLocal(): PlayerInput {
    const arrows = this.readDev();
    const wasd = this.readMaya();
    if (wasd.dx || wasd.dy || wasd.action) {
      wasd.priceDir = arrows.priceDir;
      wasd.confirmWire = wasd.confirmWire || arrows.confirmWire;
      wasd.takeLoan = arrows.takeLoan;
      if (Phaser.Input.Keyboard.JustDown(this.keys.Q)) wasd.priceDir = -1;
      if (Phaser.Input.Keyboard.JustDown(this.keys.R)) wasd.priceDir = 1;
      return wasd;
    }
    return arrows;
  }

  private syncWorld(): void {
    const water = Math.floor(this.waterTick / 400) % 2;
    for (let ty = 0; ty < MAP_H; ty++) {
      for (let tx = 0; tx < MAP_W; tx++) {
        let tile = this.map.grid[ty][tx];
        const crate = this.snap.crates.find((c) => c.tx === tx && c.ty === ty);
        if (crate && crate.hp <= 0) tile = Tile.FLOOR;
        const pallet = this.snap.pallets.find((p) => p.tx === tx && p.ty === ty);
        if (pallet?.taken) tile = Tile.FLOOR;
        const key =
          tile === Tile.FLOOR
            ? floorKey(tx, ty)
            : tileTexture(tile, this.snap.gateOpen, water, crate?.hp ?? 2, tx, ty);
        this.tiles[ty][tx].setTexture(key);
      }
    }

    const boothKey = `booth_${this.snap.booth.frame}_${this.snap.booth.power}_${this.snap.booth.open ? 1 : 0}_${this.snap.booth.neon ? 1 : 0}`;
    if (this.textures.exists(boothKey)) this.booth.setTexture(boothKey);
    this.booth.setVisible(this.snap.booth.frame !== "none" || this.snap.booth.open);
    if (this.snap.booth.open) {
      this.steam.startFollow(this.booth, 0, -18);
      if (!this.steam.emitting) this.steam.start();
    } else if (this.steam.emitting) {
      this.steam.stop();
    }

    const walkFrame = Math.floor(this.time.now / 160) % 2;
    for (const p of this.snap.players) {
      let spr = this.playerSprites.get(p.id);
      const stride = p.moving ? walkFrame : 0;
      const frame =
        p.carrying !== "none" ? `${p.role}_${p.dir}_lift` : `${p.role}_${p.dir}_${stride}`;
      if (!spr) {
        spr = this.add.sprite(p.x, p.y, frame).setDepth(10);
        this.playerSprites.set(p.id, spr);
        this.playerShadows.set(p.id, this.add.image(p.x, p.y + 10, "shadow").setDepth(8));
      }
      spr.setTexture(this.textures.exists(frame) ? frame : `${p.role}_down_0`);
      const bob = p.moving && stride === 1 ? 1 : 0;
      spr.setPosition(p.x, p.y - bob);
      spr.setAlpha(p.connected ? 1 : 0.4);
      this.playerShadows.get(p.id)?.setPosition(p.x, p.y + 10);
      if (p.carrying !== "none") {
        let item = this.carrySprites.get(p.id);
        if (!item) {
          item = this.add.image(p.x, p.y - 20, `item_${p.carrying}`).setDepth(12);
          this.carrySprites.set(p.id, item);
        }
        item.setTexture(`item_${p.carrying}`);
        item.setPosition(p.x, p.y - 20 - bob);
        item.setVisible(true);
      } else {
        this.carrySprites.get(p.id)?.setVisible(false);
      }
      const local = this.session.solo ? p.role === "maya" : p.role === this.session.localRole;
      if (local && this.follow !== spr) {
        this.follow = spr;
        this.cameras.main.startFollow(spr, true, 0.12, 0.12);
      }
    }

    const seen = new Set<number>();
    for (const c of this.snap.customers) {
      seen.add(c.id);
      let spr = this.customerSprites.get(c.id);
      if (!spr) {
        spr = this.add.sprite(c.x, c.y, `cust_${c.id % 4}_0`).setDepth(9);
        this.customerSprites.set(c.id, spr);
        this.customerShadows.set(c.id, this.add.image(c.x, c.y + 10, "shadow").setDepth(8));
        const bubble = this.add
          .text(c.x, c.y - 16, "", { fontFamily: "Pixelify Sans", fontSize: "10px", color: "#F7F1E1" })
          .setOrigin(0.5)
          .setDepth(20);
        this.bubbleTexts.set(c.id, bubble);
      }
      const prev = this.customerPrev.get(c.id);
      const dx = prev ? c.x - prev.x : 0;
      const moving = Boolean(prev && (Math.abs(c.x - prev.x) > 0.2 || Math.abs(c.y - prev.y) > 0.2));
      this.customerPrev.set(c.id, { x: c.x, y: c.y });
      const facing = dx < -0.2 ? "left" : dx > 0.2 ? "right" : "";
      const stride = moving ? walkFrame : 0;
      const key = facing ? `cust_${c.id % 4}_${facing}_${stride}` : `cust_${c.id % 4}_${stride}`;
      spr.setTexture(this.textures.exists(key) ? key : `cust_${c.id % 4}_0`);
      spr.setPosition(c.x, c.y - (moving && stride === 1 ? 1 : 0));
      this.customerShadows.get(c.id)?.setPosition(c.x, c.y + 10);
      const bubble = this.bubbleTexts.get(c.id)!;
      bubble.setPosition(c.x, c.y - 18);
      bubble.setText(c.bubble);
    }
    for (const [id, spr] of this.customerSprites) {
      if (!seen.has(id)) {
        spr.destroy();
        this.customerShadows.get(id)?.destroy();
        this.bubbleTexts.get(id)?.destroy();
        this.customerSprites.delete(id);
        this.customerShadows.delete(id);
        this.customerPrev.delete(id);
        this.bubbleTexts.delete(id);
      }
    }

    this.vex.setTexture(Math.floor(this.time.now / 420) % 2 ? "vex_1" : "vex");

    this.holdRing.clear();
    const scout = this.snap.scoutHold;
    if (scout > 0 && !this.snap.surplusUnlocked) {
      this.holdRing.lineStyle(2, 0xffb703, 1);
      this.holdRing.beginPath();
      this.holdRing.arc(32 * TILE, 14 * TILE, 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (scout / 1.2));
      this.holdRing.strokePath();
    }

    this.updateCompass();
    this.vex.setAlpha(this.snap.shock === "blackout" ? 0.45 : 1);
  }

  private updateCompass(): void {
    if (this.snap.players.length < 2) {
      this.compass.setVisible(false);
      return;
    }
    const me = this.snap.players.find((p) =>
      this.session.solo ? p.role === "maya" : p.role === this.session.localRole,
    );
    const partner = this.snap.players.find((p) => p !== me);
    if (!me || !partner) return;
    const cam = this.cameras.main;
    const sx = (partner.x - cam.worldView.x) * cam.zoom;
    const sy = (partner.y - cam.worldView.y) * cam.zoom;
    const onScreen = sx > 20 && sy > 20 && sx < this.scale.width - 20 && sy < this.scale.height - 20;
    this.compass.setVisible(!onScreen);
    if (!onScreen) {
      const dist = Math.round(Math.hypot(partner.x - me.x, partner.y - me.y) / TILE);
      const ping = partner.ping ? `  [${partner.ping}]` : "";
      this.compass.setText(`${partner.role.toUpperCase()} ${dist}m${ping}`);
      this.compass.setPosition(
        Phaser.Math.Clamp(sx, 12, this.scale.width - 90),
        Phaser.Math.Clamp(sy, 28, this.scale.height - 20),
      );
    }
  }

  private playEvents(): void {
    const key = this.snap.events.map((e) => e.kind + (e.text ?? "")).join("|");
    if (!key || key === this.lastEvents) return;
    this.lastEvents = key;
    for (const ev of this.snap.events) {
      if (ev.kind === "sale") {
        SoundFX.coin();
        SoundFX.register();
        if (ev.x && ev.y) this.floatCoin(ev.x, ev.y);
      } else if (ev.kind === "break") SoundFX.break();
      else if (ev.kind === "lift") SoundFX.lift();
      else if (ev.kind === "build" || ev.kind === "salvage") {
        SoundFX.weld();
        this.sparks.explode(10, ev.x ?? this.booth.x, ev.y ?? this.booth.y);
        this.tweens.add({ targets: this.booth, scaleX: 1.08, scaleY: 0.92, yoyo: true, duration: 90 });
      } else if (ev.kind === "fanfare") SoundFX.fanfare();
      else if (ev.kind === "shock") {
        SoundFX.alarm();
        this.cameras.main.shake(400, 0.01);
      } else if (ev.kind === "open" || ev.kind === "gate") SoundFX.bell();
      else if (ev.kind === "deny") SoundFX.deny();
      else if (ev.kind === "bell") {
        SoundFX.bell();
        if (this.snap.ledger.net >= 100) SoundFX.victory();
        else SoundFX.lose();
      }
    }
  }

  private floatCoin(x: number, y: number): void {
    const coin = this.add.image(x, y, "coin").setDepth(25);
    const heart = this.add.image(x, y - 8, "heart").setDepth(25);
    this.tweens.add({
      targets: coin,
      x: this.follow?.x ?? x,
      y: (this.follow?.y ?? y) - 20,
      duration: 420,
      ease: "Cubic.easeOut",
      onComplete: () => coin.destroy(),
    });
    this.tweens.add({
      targets: heart,
      y: y - 22,
      alpha: 0,
      duration: 500,
      onComplete: () => heart.destroy(),
    });
  }

  private bindHud(): void {
    el<HTMLButtonElement>("price-down").onclick = () => {
      const input = emptyInput();
      input.priceDir = -1;
      this.session.send("dev", input);
    };
    el<HTMLButtonElement>("price-up").onclick = () => {
      const input = emptyInput();
      input.priceDir = 1;
      this.session.send("dev", input);
    };
    el<HTMLButtonElement>("wire-btn").onclick = () => {
      const input = emptyInput();
      input.confirmWire = true;
      this.session.send(this.session.solo ? "dev" : this.session.localRole, input);
    };
    el<HTMLButtonElement>("loan-btn").onclick = () => {
      const input = emptyInput();
      input.takeLoan = true;
      this.session.send("maya", input);
    };
    el<HTMLButtonElement>("again-btn").onclick = () => {
      this.session.playAgain();
      show("receipt", false);
    };
  }

  private syncHud(): void {
    const s = this.snap;
    el("hud-code").textContent = s.solo ? "DEMO" : s.code;
    el("hud-cash").textContent = money(s.ledger.cash);
    el("hud-clock").textContent = formatClock(s.clock);
    el("hud-price").textContent = money(s.price);
    el("hud-vex").textContent = money(s.vexPrice);
    el("hud-stock").textContent = String(s.booth.stockUnits);
    el("hud-weather").textContent = s.paused ? "CLOCK PAUSED — partner reconnecting" : s.weather;
    el("hud-role").textContent = s.solo
      ? "1-SCREEN  Maya WASD+E   Dev ARROWS+ENTER   Q/R price"
      : this.session.localRole === "maya"
        ? "MAYA  ·  WASD move  ·  E / SPACE act"
        : "DEV  ·  WASD or ARROWS  ·  E / ENTER act  ·  Q/R price";
    if (!s.solo && s.phase === "lobby") {
      el("hud-weather").textContent = `Waiting for partner — booth ${s.code}`;
    }

    const comic = el("comic");
    if (s.phase === "gate") {
      comic.classList.remove("hidden");
      comic.textContent =
        s.comic < 1
          ? 'VEX: "Four minutes to hit $100? Enjoy bankruptcy, rookies."'
          : 'MAYA & DEV: "Build fast. Price smart. Take his crowd."';
    } else {
      comic.classList.add("hidden");
    }

    const wire = el("wire-banner");
    if (s.wire.active) {
      wire.classList.remove("hidden");
      wire.textContent = `WIRE ${String(s.wire.item || "item").toUpperCase()} -$${Number(s.wire.cost ?? 0).toFixed(0)}  ·  partner confirm  ·  ${Number(s.wire.remaining ?? 0).toFixed(1)}s`;
    } else wire.classList.add("hidden");

    if (s.phase === "ended") {
      show("receipt", true);
      el("receipt-rank").textContent = `RANK ${s.rank}`;
      el("receipt-body").innerHTML = `
        <div>Gross Revenue <b>${money(s.ledger.gross)}</b></div>
        <div>Equipment Capex <b>${money(s.ledger.capex)}</b></div>
        <div>Restock COGS <b>${money(s.ledger.cogs)}</b></div>
        <div>Spoilage / Debt <b>${money(s.ledger.spoilage + s.ledger.debt)}</b></div>
        <div>Vex Corp take <b>${money(s.ledger.vexCash)}</b></div>
        <div class="net">Final Net Cash <b>${money(s.ledger.net)}</b> vs $100.00</div>
        <p>${s.takeaway}</p>
      `;
    }

    if (s.clock <= 15 && s.clock > 0 && Math.floor(s.clock * 2) !== Math.floor((s.clock + 0.05) * 2)) {
      SoundFX.heartbeat();
    }
  }
}
