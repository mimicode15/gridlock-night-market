import {
  ACT3_AT,
  clampPrice,
  ITEMS,
  LOAN_CASH,
  LOAN_REPAY,
  MAP_H,
  MAP_W,
  OPEN_HOLD,
  PRICE_MAX,
  PRICE_MIN,
  SCOUT_HOLD,
  SHIFT_SECONDS,
  START_CASH,
  TILE,
  Tile,
  WIRE_LIMIT,
  WIRE_SECONDS,
  WIN_CASH,
  tileCenter,
  worldToTile,
  type CarryKind,
  type Dir,
  type Role,
  type Shock,
} from "./constants.js";
import {
  buildMarketMap,
  facingTile,
  isWalkable,
  type MarketMap,
} from "./map.js";
import { MarketPathfinder } from "./pathfinding.js";
import type {
  CustomerSnap,
  GameEvent,
  GameSnapshot,
  PlayerInput,
  PlayerSnap,
} from "./types.js";
import { emptyInput } from "./types.js";

interface Body {
  id: string;
  role: Role;
  x: number;
  y: number;
  dir: Dir;
  moving: boolean;
  carrying: CarryKind;
  actionHold: number;
  connected: boolean;
  ping: number;
  ready: boolean;
  input: PlayerInput;
  scrapTaps: number;
}

interface Customer {
  id: number;
  x: number;
  y: number;
  tx: number;
  ty: number;
  path: { x: number; y: number }[];
  pathI: number;
  target: "player" | "vex" | "leave";
  bubble: string;
  queued: boolean;
  served: boolean;
  wait: number;
  repath: number;
}

const SPEED = 62;
const CUSTOMER_SPEED = 38;

export class GameSim {
  readonly code: string;
  readonly solo: boolean;
  map: MarketMap;
  pathfinder: MarketPathfinder;
  phase: GameSnapshot["phase"] = "lobby";
  clock = SHIFT_SECONDS;
  paused = false;
  shock: Shock = "none";
  weather = "Clear neon night";
  price = 4;
  vexPrice = 4;
  demand = 1;
  hype = 1;
  surplusUnlocked = false;
  scoutHold = 0;
  gateOpen = false;
  comic = 0;
  rank = "";
  takeaway = "";
  cash = START_CASH;
  gross = 0;
  capex = 0;
  cogs = 0;
  spoilageCost = 0;
  debt = 0;
  loanTaken = false;
  vexCash = 0;
  booth = {
    frame: "none" as GameSnapshot["booth"]["frame"],
    power: "none" as GameSnapshot["booth"]["power"],
    stock: "none" as GameSnapshot["booth"]["stock"],
    addon: "none" as GameSnapshot["booth"]["addon"],
    stockUnits: 0,
    open: false,
    openHold: 0,
    cooking: 0,
    neon: false,
  };
  wire = {
    active: false,
    item: "none" as CarryKind,
    cost: 0,
    requester: "" as Role | "",
    remaining: 0,
  };
  players = new Map<string, Body>();
  customers: Customer[] = [];
  crates: { tx: number; ty: number; hp: number }[] = [];
  pallets: { tx: number; ty: number; taken: boolean }[] = [];
  events: GameEvent[] = [];
  private nextCustomer = 1;
  private spawnTimer = 1.2;
  private spoilTimer = 18;
  private vexCook = 0;
  private heat = false;
  private ended = false;
  private priceLatch = new Map<string, number>();

  constructor(code: string, solo = false) {
    this.code = code;
    this.solo = solo;
    this.map = buildMarketMap();
    this.pathfinder = new MarketPathfinder(this.map);
    this.resetWorldObjects();
  }

  addPlayer(id: string, role: Role): void {
    const spawn = role === "maya" ? this.map.spawnMaya : this.map.spawnDev;
    const pos = tileCenter(spawn.tx, spawn.ty);
    this.players.set(id, {
      id,
      role,
      x: pos.x,
      y: pos.y,
      dir: "up",
      moving: false,
      carrying: "none",
      actionHold: 0,
      connected: true,
      ping: 0,
      ready: false,
      input: emptyInput(),
      scrapTaps: 0,
    });
    if (this.solo && this.players.size >= 2 && this.phase === "lobby") {
      this.beginGate();
    } else if (!this.solo && this.players.size >= 2 && this.phase === "lobby") {
      this.beginGate();
    }
  }

  setConnected(id: string, connected: boolean): void {
    const p = this.players.get(id);
    if (p) p.connected = connected;
    this.paused = [...this.players.values()].some((pl) => !pl.connected) && this.phase !== "lobby" && this.phase !== "ended";
  }

  setInput(id: string, input: PlayerInput): void {
    const p = this.players.get(id);
    if (!p) return;
    p.input = { ...input };
  }

  playAgain(): void {
    const ids = [...this.players.entries()].map(([id, p]) => ({ id, role: p.role }));
    this.phase = "lobby";
    this.clock = SHIFT_SECONDS;
    this.paused = false;
    this.shock = "none";
    this.weather = "Clear neon night";
    this.price = 4;
    this.vexPrice = 4;
    this.demand = 1;
    this.hype = 1;
    this.surplusUnlocked = false;
    this.scoutHold = 0;
    this.gateOpen = false;
    this.comic = 0;
    this.rank = "";
    this.takeaway = "";
    this.cash = START_CASH;
    this.gross = 0;
    this.capex = 0;
    this.cogs = 0;
    this.spoilageCost = 0;
    this.debt = 0;
    this.loanTaken = false;
    this.vexCash = 0;
    this.booth = {
      frame: "none",
      power: "none",
      stock: "none",
      addon: "none",
      stockUnits: 0,
      open: false,
      openHold: 0,
      cooking: 0,
      neon: false,
    };
    this.wire = { active: false, item: "none", cost: 0, requester: "", remaining: 0 };
    this.customers = [];
    this.events = [];
    this.nextCustomer = 1;
    this.spawnTimer = 1.2;
    this.spoilTimer = 18;
    this.vexCook = 0;
    this.heat = false;
    this.ended = false;
    this.map = buildMarketMap();
    this.pathfinder = new MarketPathfinder(this.map);
    this.resetWorldObjects();
    this.players.clear();
    for (const entry of ids) this.addPlayer(entry.id, entry.role);
  }

  tick(dt: number): void {
    this.events = [];
    if (this.phase === "lobby") return;

    if (this.phase === "gate") {
      this.comic = Math.min(2, this.comic + dt * 0.45);
      this.movePlayers(dt);
      this.updateReady();
      return;
    }

    if (this.paused || this.ended) {
      this.movePlayers(dt);
      return;
    }

    if (this.phase !== "ended") {
      this.clock = Math.max(0, this.clock - dt);
    }

    this.movePlayers(dt);
    this.handleActions(dt);
    this.updateWire(dt);
    this.updateHype();

    if (this.booth.open) {
      this.spawnCustomers(dt);
      this.updateCustomers(dt);
      this.serve(dt);
      this.spoil(dt);
      this.vexServe(dt);
    }

    if (this.clock <= ACT3_AT && this.shock === "none" && this.booth.open) {
      this.triggerShock();
    }

    if (this.clock <= 0 && !this.ended) this.finish();
  }

  snapshot(): GameSnapshot {
    const net = this.netCash();
    return {
      code: this.code,
      solo: this.solo,
      phase: this.phase,
      clock: this.clock,
      paused: this.paused,
      shock: this.shock,
      weather: this.weather,
      price: this.price,
      vexPrice: this.vexPrice,
      demand: this.demand,
      hype: this.hype,
      surplusUnlocked: this.surplusUnlocked,
      scoutHold: this.scoutHold,
      players: [...this.players.values()].map((p) => this.playerSnap(p)),
      customers: this.customers.map((c) => this.customerSnap(c)),
      booth: { ...this.booth },
      ledger: {
        cash: this.cash,
        gross: this.gross,
        capex: this.capex,
        cogs: this.cogs,
        spoilage: this.spoilageCost,
        debt: this.debt,
        loanTaken: this.loanTaken,
        vexCash: this.vexCash,
        net,
      },
      wire: { ...this.wire },
      crates: this.crates.map((c) => ({ ...c })),
      pallets: this.pallets.map((p) => ({ ...p })),
      gateOpen: this.gateOpen,
      comic: this.comic,
      rank: this.rank,
      takeaway: this.takeaway,
      events: this.events.slice(),
    };
  }

  private playerSnap(p: Body): PlayerSnap {
    return {
      id: p.id,
      role: p.role,
      x: p.x,
      y: p.y,
      dir: p.dir,
      moving: p.moving,
      carrying: p.carrying,
      actionHold: p.actionHold,
      connected: p.connected,
      ping: p.ping,
      ready: p.ready,
    };
  }

  private customerSnap(c: Customer): CustomerSnap {
    return {
      id: c.id,
      x: c.x,
      y: c.y,
      target: c.target,
      bubble: c.bubble,
      queued: c.queued,
      served: c.served,
    };
  }

  private resetWorldObjects(): void {
    this.crates = [];
    this.pallets = [];
    for (let ty = 0; ty < MAP_H; ty++) {
      for (let tx = 0; tx < MAP_W; tx++) {
        if (this.map.grid[ty][tx] === Tile.CRATE) this.crates.push({ tx, ty, hp: 2 });
        if (this.map.grid[ty][tx] === Tile.PALLET || this.map.grid[ty][tx] === Tile.SCRAP) {
          this.pallets.push({ tx, ty, taken: false });
        }
      }
    }
  }

  private beginGate(): void {
    this.phase = "gate";
    this.comic = 0;
    this.pushEvent("comic", "Four minutes to hit $100? Enjoy bankruptcy, rookies.");
  }

  private updateReady(): void {
    const maya = this.byRole("maya");
    const dev = this.byRole("dev");
    if (!maya || !dev) return;
    maya.ready = this.onTile(maya, this.map.readyMaya.tx, this.map.readyMaya.ty);
    dev.ready = this.onTile(dev, this.map.readyDev.tx, this.map.readyDev.ty);
    if (maya.ready && dev.ready) {
      this.gateOpen = true;
      this.map.grid[this.map.gate.ty][15] = Tile.FLOOR;
      this.map.grid[this.map.gate.ty][16] = Tile.FLOOR;
      this.map.grid[this.map.gate.ty][17] = Tile.FLOOR;
      this.map.grid[this.map.gate.ty][18] = Tile.FLOOR;
      this.map.grid[this.map.gate.ty][19] = Tile.FLOOR;
      this.map.grid[this.map.gate.ty][20] = Tile.FLOOR;
      this.map.walk[this.map.gate.ty][15] = 0;
      this.map.walk[this.map.gate.ty][16] = 0;
      this.map.walk[this.map.gate.ty][17] = 0;
      this.map.walk[this.map.gate.ty][18] = 0;
      this.map.walk[this.map.gate.ty][19] = 0;
      this.map.walk[this.map.gate.ty][20] = 0;
      this.pathfinder.refresh(this.map);
      this.phase = "build";
      this.clock = SHIFT_SECONDS;
      this.pushEvent("gate", "OPEN");
    }
  }

  private movePlayers(dt: number): void {
    for (const p of this.players.values()) {
      if (!p.connected) {
        p.moving = false;
        continue;
      }
      const ix = Math.sign(p.input.dx);
      const iy = Math.sign(p.input.dy);
      p.moving = ix !== 0 || iy !== 0;
      if (ix < 0) p.dir = "left";
      else if (ix > 0) p.dir = "right";
      else if (iy < 0) p.dir = "up";
      else if (iy > 0) p.dir = "down";

      const step = SPEED * dt * (p.carrying !== "none" ? 0.86 : 1);
      this.tryMove(p, ix * step, 0);
      this.tryMove(p, 0, iy * step);

      if (p.input.ping >= 1 && p.input.ping <= 4) {
        p.ping = p.input.ping;
        this.pushEvent("ping", PING_TEXT(p.input.ping), p.x, p.y);
      }

      if (p.role === "dev" || this.solo) {
        const latch = this.priceLatch.get(p.id) ?? 0;
        if (p.input.priceDir !== 0 && latch === 0 && this.booth.open) {
          this.price = clampPrice(this.price + p.input.priceDir * 0.5);
          this.pushEvent("price", `Menu ${this.price.toFixed(2)}`);
        }
        this.priceLatch.set(p.id, p.input.priceDir);
      }

      if (p.input.takeLoan) this.tryLoan(p);
    }
  }

  private tryMove(p: Body, dx: number, dy: number): void {
    const nx = p.x + dx;
    const ny = p.y + dy;
    if (this.canStand(nx, ny, p.id)) {
      p.x = nx;
      p.y = ny;
    }
  }

  private canStand(x: number, y: number, selfId: string): boolean {
    const hw = 5;
    const hh = 4;
    const points = [
      [x - hw, y + 6],
      [x + hw, y + 6],
      [x - hw, y + 10],
      [x + hw, y + 10],
    ];
    for (const [px, py] of points) {
      const { tx, ty } = worldToTile(px, py);
      if (!isWalkable(this.map, tx, ty) && this.map.grid[ty]?.[tx] !== Tile.GATE) return false;
      if (this.map.grid[ty]?.[tx] === Tile.GATE && !this.gateOpen) return false;
    }
    for (const other of this.players.values()) {
      if (other.id === selfId) continue;
      if (Math.abs(other.x - x) < 8 && Math.abs(other.y - y) < 8) return false;
    }
    return x > 8 && y > 8 && x < MAP_W * TILE - 8 && y < MAP_H * TILE - 8;
  }

  private handleActions(dt: number): void {
    for (const p of this.players.values()) {
      if (!p.connected) continue;
      if (p.input.action) p.actionHold += dt;
      else p.actionHold = 0;

      if (p.input.confirmWire) this.confirmWire(p);

      if (p.input.actionPressed) this.tapAction(p);
      if (p.input.action) this.holdAction(p, dt);
    }
    this.tryOpenBooth(dt);
  }

  private tapAction(p: Body): void {
    const face = facingTile(p.x, p.y, p.dir);
    const tile = this.map.grid[face.ty]?.[face.tx];

    if (p.carrying !== "none") {
      this.tryPlaceOrDrop(p);
      return;
    }

    if (tile === Tile.CRATE) {
      this.hitCrate(p, face.tx, face.ty);
      return;
    }

    const pallet = this.pallets.find((pl) => pl.tx === face.tx && pl.ty === face.ty && !pl.taken);
    if (pallet && this.booth.frame === "none") {
      p.scrapTaps += 1;
      this.pushEvent("salvage", `${p.scrapTaps}/3`, p.x, p.y);
      if (p.scrapTaps >= 3) {
        pallet.taken = true;
        p.carrying = "scrap";
        p.scrapTaps = 0;
        this.pushEvent("lift", "Salvaged Pallet Rig", p.x, p.y);
      }
      return;
    }

    if (tile === Tile.DEPOT || this.near(p, this.map.depot, 28)) {
      this.tryBuyDepot(p);
      return;
    }

    if ((tile === Tile.TRUCK || this.near(p, this.map.vexTruck, 26)) && this.surplusUnlocked) {
      this.tryBuySurplus(p);
      return;
    }

    if (tile === Tile.LOAN || this.near(p, this.map.loanShark, 24)) {
      this.tryLoan(p);
    }
  }

  private holdAction(p: Body, dt: number): void {
    const face = facingTile(p.x, p.y, p.dir);
    const tile = this.map.grid[face.ty]?.[face.tx];
    if ((tile === Tile.TRUCK || this.near(p, this.map.vexTruck, 28)) && !this.surplusUnlocked) {
      this.scoutHold = Math.min(SCOUT_HOLD, this.scoutHold + dt);
      if (this.scoutHold >= SCOUT_HOLD) {
        this.surplusUnlocked = true;
        this.pushEvent("fanfare", "Surplus crate unlocked — $6", p.x, p.y);
        const scout = this.byRole("dev") ?? p;
        scout.ping = 1;
      }
    } else if (!p.input.action) {
      this.scoutHold = Math.max(0, this.scoutHold - dt);
    }

    if (this.booth.open && this.nearBooth(p) && this.booth.stockUnits > 0) {
      const cookNeed = this.cookTime();
      this.booth.cooking = Math.min(cookNeed, this.booth.cooking + dt);
    }
  }

  private tryOpenBooth(dt: number): void {
    if (this.booth.open) return;
    if (this.booth.frame === "none" || this.booth.power === "none" || this.booth.stock === "none") {
      this.booth.openHold = 0;
      return;
    }
    const maya = this.byRole("maya");
    const dev = this.byRole("dev");
    if (!maya || !dev) return;
    const bothNear = this.nearBooth(maya) && this.nearBooth(dev);
    const bothHold = maya.input.action && dev.input.action;
    if (bothNear && bothHold) {
      this.booth.openHold += dt;
      if (this.booth.openHold >= OPEN_HOLD) {
        this.booth.open = true;
        this.booth.neon = this.booth.power === "cryo" || this.booth.addon === "neon";
        this.phase = "service";
        this.pushEvent("open", "Night Market open");
      }
    } else {
      this.booth.openHold = Math.max(0, this.booth.openHold - dt);
    }
  }

  private hitCrate(p: Body, tx: number, ty: number): void {
    const crate = this.crates.find((c) => c.tx === tx && c.ty === ty && c.hp > 0);
    if (!crate) return;
    crate.hp -= 1;
    this.pushEvent("break", "crate", tx * TILE + 8, ty * TILE + 8);
    if (crate.hp <= 0) {
      this.map.grid[ty][tx] = Tile.FLOOR;
      this.map.walk[ty][tx] = 0;
      this.pathfinder.refresh(this.map);
    }
  }

  private tryBuyDepot(p: Body): void {
    let pick: CarryKind = "none";
    if (this.booth.frame === "none") pick = "alloy";
    else if (this.booth.power === "none") pick = this.cash >= 16 ? "cryo" : "ice";
    else if (this.booth.stock === "none" || (this.booth.open && this.booth.stockUnits <= 2)) pick = "bulk";
    else if (this.booth.open && this.booth.addon === "none") {
      if (this.shock === "blackout") pick = "capacitor";
      else if (this.cash >= 12) pick = "turbo";
      else pick = "neon";
    }
    if (pick === "none") return;
    this.requestPurchase(p, pick);
  }

  private tryBuySurplus(p: Body): void {
    if (!this.surplusUnlocked) return;
    this.requestPurchase(p, "surplus");
  }

  private requestPurchase(p: Body, item: Exclude<CarryKind, "none"> | CarryKind): void {
    if (item === "none") return;
    const def = ITEMS[item];
    if (this.cash < def.cost) {
      this.pushEvent("deny", "Not enough cash", p.x, p.y);
      return;
    }
    if (def.cost > WIRE_LIMIT) {
      this.wire = {
        active: true,
        item,
        cost: def.cost,
        requester: p.role,
        remaining: WIRE_SECONDS,
      };
      this.pushEvent("wire", `${p.role === "maya" ? "Maya" : "Dev"} requests ${def.name} -$${def.cost}`);
      return;
    }
    this.completePurchase(p, item);
  }

  private confirmWire(p: Body): void {
    if (!this.wire.active) return;
    if (!this.solo && p.role === this.wire.requester) return;
    const item = this.wire.item;
    if (item === "none") return;
    this.completePurchase(p, item);
    this.wire.active = false;
  }

  private updateWire(dt: number): void {
    if (!this.wire.active) return;
    this.wire.remaining -= dt;
    if (this.wire.remaining <= 0) {
      this.wire.active = false;
      this.pushEvent("deny", "Wire timed out");
    }
  }

  private completePurchase(p: Body, item: CarryKind): void {
    if (item === "none") return;
    const def = ITEMS[item];
    if (this.cash < def.cost) return;
    this.cash -= def.cost;
    if (def.slot === "stock") this.cogs += def.cost;
    else this.capex += def.cost;
    if (def.slot === "stock" && this.booth.open) {
      this.booth.stockUnits += item === "bulk" ? 16 : 8;
      this.pushEvent("restock", `+stock`, p.x, p.y);
      return;
    }
    p.carrying = item;
    this.pushEvent("lift", def.name, p.x, p.y);
  }

  private tryPlaceOrDrop(p: Body): void {
    if (this.onPad(p) && p.carrying !== "none") {
      this.install(p.carrying);
      p.carrying = "none";
      return;
    }
    p.carrying = "none";
  }

  private install(item: CarryKind): void {
    if (item === "none") return;
    const def = ITEMS[item];
    if (def.slot === "frame" && this.booth.frame === "none") {
      this.booth.frame = item === "alloy" ? "alloy" : "scrap";
    } else if (def.slot === "power" && this.booth.power === "none") {
      this.booth.power = item === "cryo" ? "cryo" : "ice";
    } else if (def.slot === "stock") {
      this.booth.stock = item === "bulk" ? "bulk" : "surplus";
      this.booth.stockUnits += item === "bulk" ? 16 : 8;
    } else if (def.slot === "addon" && this.booth.addon === "none") {
      this.booth.addon = item === "neon" ? "neon" : item === "turbo" ? "turbo" : "capacitor";
      if (item === "neon") this.booth.neon = true;
    }
    this.pushEvent("build", def.name, this.map.buildPad.tx * TILE, this.map.buildPad.ty * TILE);
  }

  private tryLoan(p: Body): void {
    if (this.loanTaken) return;
    if (this.cash > 0 && this.booth.stockUnits > 0) return;
    this.loanTaken = true;
    this.cash += LOAN_CASH;
    this.debt = LOAN_REPAY;
    this.pushEvent("loan", "Loan shark wire +$15 / -$22 at bell", p.x, p.y);
  }

  private spawnCustomers(dt: number): void {
    const max = this.shock === "monsoon" ? 8 : 16;
    this.spawnTimer -= dt * this.demand;
    if (this.spawnTimer > 0 || this.customers.length >= max) return;
    this.spawnTimer = this.shock === "monsoon" ? 2.4 : 1.15;
    const spawn = this.map.customerSpawns[this.nextCustomer % this.map.customerSpawns.length];
    const pos = tileCenter(spawn.tx, spawn.ty);
    const customer: Customer = {
      id: this.nextCustomer++,
      x: pos.x,
      y: pos.y,
      tx: spawn.tx,
      ty: spawn.ty,
      path: [],
      pathI: 0,
      target: "player",
      bubble: "",
      queued: false,
      served: false,
      wait: 0,
      repath: 0,
    };
    this.chooseTarget(customer);
    this.customers.push(customer);
  }

  private chooseTarget(c: Customer): void {
    const playerScore = this.boothScore();
    const vexScore = this.vexScore();
    const pickPlayer = playerScore >= vexScore;
    c.target = pickPlayer ? "player" : "vex";
    if (!pickPlayer && this.price > this.vexPrice + 0.4) c.bubble = "💸❌";
    else if (pickPlayer && this.price + 0.4 < this.vexPrice) c.bubble = "★";
    else c.bubble = "";
    const dest = pickPlayer ? this.map.playerCounter : this.map.vexCounter;
    const path = this.pathfinder.find(c.tx, c.ty, dest.tx, dest.ty);
    c.path = path;
    c.pathI = 0;
    c.queued = false;
  }

  private boothScore(): number {
    if (!this.canServe()) return -99;
    const wait = this.customers.filter((c) => c.target === "player" && !c.served).length * 0.35;
    const perceived = this.price - (this.booth.addon === "neon" ? 2.5 : 0);
    return this.hype * 6 + this.demand * 2 - perceived - wait;
  }

  private vexScore(): number {
    if (this.shock === "blackout") return -50;
    const wait = this.customers.filter((c) => c.target === "vex" && !c.served).length * 0.3;
    return 5.2 - this.vexPrice - wait;
  }

  private canServe(): boolean {
    if (!this.booth.open || this.booth.stockUnits <= 0) return false;
    if (this.shock === "blackout" && this.booth.addon !== "capacitor" && this.booth.power !== "cryo") {
      return this.booth.frame === "alloy";
    }
    return true;
  }

  private updateCustomers(dt: number): void {
    for (const c of this.customers) {
      if (c.served) continue;
      c.repath -= dt;
      if (c.repath <= 0) {
        c.repath = 1.4;
        this.chooseTarget(c);
      }
      if (c.pathI < c.path.length) {
        const node = c.path[c.pathI];
        const tx = node.x * TILE + TILE / 2;
        const ty = node.y * TILE + TILE / 2;
        const dx = tx - c.x;
        const dy = ty - c.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 2) c.pathI += 1;
        else {
          c.x += (dx / dist) * CUSTOMER_SPEED * dt;
          c.y += (dy / dist) * CUSTOMER_SPEED * dt;
        }
        const tile = worldToTile(c.x, c.y);
        c.tx = tile.tx;
        c.ty = tile.ty;
      } else {
        c.queued = true;
        c.wait += dt;
      }
    }
    this.customers = this.customers.filter((c) => !c.served || c.wait < 1.2);
    for (const c of this.customers) if (c.served) c.wait += dt;
  }

  private serve(dt: number): void {
    if (!this.canServe()) {
      this.booth.cooking = 0;
      return;
    }
    const cookNeed = this.cookTime();
    const cookers = [...this.players.values()].filter((p) => p.input.action && this.nearBooth(p));
    if (cookers.length === 0) {
      this.booth.cooking = Math.max(0, this.booth.cooking - dt * 0.6);
      return;
    }
    if (this.booth.cooking < cookNeed) return;
    const next = this.customers.find((c) => c.target === "player" && c.queued && !c.served);
    if (!next) return;
    this.booth.cooking = 0;
    this.booth.stockUnits -= 1;
    this.cash += this.price;
    this.gross += this.price;
    next.served = true;
    next.bubble = "❤";
    next.wait = 0;
    this.pushEvent("sale", `+${this.price.toFixed(2)}`, next.x, next.y, this.price);
  }

  private vexServe(dt: number): void {
    if (this.shock === "blackout") return;
    this.vexCook += dt;
    const need = 1.5;
    if (this.vexCook < need) return;
    const next = this.customers.find((c) => c.target === "vex" && c.queued && !c.served);
    if (!next) return;
    this.vexCook = 0;
    this.vexCash += this.vexPrice;
    next.served = true;
    next.bubble = "•";
    next.wait = 0;
  }

  private spoil(dt: number): void {
    if (this.booth.power !== "ice") return;
    if (!this.heat && this.shock !== "monsoon") return;
    this.spoilTimer -= dt;
    if (this.spoilTimer <= 0) {
      this.spoilTimer = 18;
      if (this.booth.stockUnits > 0) {
        this.booth.stockUnits -= 1;
        this.spoilageCost += 1.5;
        this.pushEvent("spoil", "Ice box lost 1 stock");
      }
    }
  }

  private triggerShock(): void {
    const roll = Math.floor(Math.random() * 3);
    this.phase = "shock";
    if (roll === 0) {
      this.shock = "blackout";
      this.weather = "DISTRICT BLACKOUT";
      this.vexPrice = 9;
      this.heat = false;
    } else if (roll === 1) {
      this.shock = "monsoon";
      this.weather = "FLASH MONSOON";
      this.demand = 0.4;
      this.heat = true;
    } else {
      this.shock = "dump";
      this.weather = "VEX PREDATORY DUMP";
      this.vexPrice = 2;
    }
    this.pushEvent("shock", this.weather);
  }

  private finish(): void {
    this.ended = true;
    this.phase = "ended";
    if (this.shock === "monsoon") {
      this.spoilageCost += this.booth.stockUnits * 1.25;
      this.booth.stockUnits = 0;
    }
    if (this.loanTaken) this.cash -= LOAN_REPAY;
    const net = this.netCash();
    if (net >= 130 && net > this.vexCash) this.rank = "S";
    else if (net >= WIN_CASH && net > this.vexCash) this.rank = "A";
    else if (net >= WIN_CASH) this.rank = "B";
    else this.rank = "C";
    this.takeaway = this.makeTakeaway(net);
    this.pushEvent("bell", this.rank);
  }

  private makeTakeaway(net: number): string {
    if (this.shock === "blackout" && this.price >= 7 && net >= WIN_CASH) {
      return `MONOPOLY MASTER: You capitalized on the 0:45 blackout with surge pricing to clear ${net.toFixed(2)}.`;
    }
    if (this.shock === "monsoon" && this.price <= 2.5) {
      return `SUNK-COST CUT: You slashed prices in the monsoon and salvaged ${net.toFixed(2)} net.`;
    }
    if (this.loanTaken) {
      return `DEBT LESSON: The $15 wire cost $22 at the bell. Final net ${net.toFixed(2)}.`;
    }
    if (net >= WIN_CASH) {
      return `LICENSE SECURED: Night Market booth cleared ${net.toFixed(2)} against a $100.00 note.`;
    }
    return `FORECLOSED: Net cash ${net.toFixed(2)} missed the $100.00 inspector line.`;
  }

  private netCash(): number {
    return Number(this.cash.toFixed(2));
  }

  private updateHype(): void {
    this.hype = 1;
    if (this.booth.addon === "neon" || this.booth.neon) this.hype += 0.8;
    if (this.booth.frame === "alloy") this.hype += 0.25;
    if (this.booth.power === "cryo") this.hype += 0.2;
    if (this.shock === "blackout" && this.canServe()) this.hype += 1.4;
    if (this.price > PRICE_MAX) this.price = PRICE_MAX;
    if (this.price < PRICE_MIN) this.price = PRICE_MIN;
    if (this.clock < 120 && this.clock > ACT3_AT) this.heat = true;
  }

  private cookTime(): number {
    let t = this.booth.frame === "alloy" ? 1.15 : 1.8;
    if (this.booth.addon === "turbo") t *= 0.5;
    return t;
  }

  private byRole(role: Role): Body | undefined {
    return [...this.players.values()].find((p) => p.role === role);
  }

  private onTile(p: Body, tx: number, ty: number): boolean {
    const here = worldToTile(p.x, p.y + 8);
    return here.tx === tx && here.ty === ty;
  }

  private onPad(p: Body): boolean {
    const here = worldToTile(p.x, p.y + 8);
    return this.map.grid[here.ty]?.[here.tx] === Tile.PAD || this.near(p, this.map.buildPad, 28);
  }

  private nearBooth(p: Body): boolean {
    return this.near(p, this.map.playerCounter, 30) || this.near(p, this.map.buildPad, 30);
  }

  private near(p: Body, mark: { tx: number; ty: number }, dist: number): boolean {
    const c = tileCenter(mark.tx, mark.ty);
    return Math.hypot(p.x - c.x, p.y - c.y) <= dist;
  }

  private pushEvent(kind: string, text?: string, x?: number, y?: number, value?: number): void {
    this.events.push({ kind, text, x, y, value });
  }
}

function PING_TEXT(n: number): string {
  return ["", "DEAL FOUND!", "RESTOCK!", "DROP PRICE!", "WIRE CASH!"][n] ?? "";
}
