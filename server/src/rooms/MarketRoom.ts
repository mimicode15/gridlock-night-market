import { Client, CloseCode, Room } from "colyseus";
import {
  GameSim,
  RECONNECT_SECONDS,
  TICK_DT,
  makeRoomCode,
  type GameSnapshot,
  type PlayerInput,
  type Role,
} from "@gridlock/shared";
import {
  BoothState,
  CrateState,
  CustomerState,
  LedgerState,
  MarketState,
  PalletState,
  PlayerState,
  WireState,
} from "../schema/MarketState.js";

interface JoinOptions {
  code?: string;
  solo?: boolean;
  role?: Role;
}

export const boothIndex = new Map<string, string>();

export class MarketRoom extends Room<{ state: MarketState }> {
  state = new MarketState();
  maxClients = 2;
  private sim!: GameSim;
  private playerInputs = new Map<string, PlayerInput>();

  onCreate(options: JoinOptions): void {
    const solo = Boolean(options.solo);
    const code = (options.code || makeRoomCode()).toUpperCase();
    this.sim = new GameSim(code, solo);
    this.maxClients = solo ? 1 : 2;
    this.state.code = code;
    this.state.solo = solo;
    boothIndex.set(code, this.roomId);
    this.setMetadata({ code, solo });
    this.syncFromSim(this.sim.snapshot());

    this.onMessage("input", (client, payload: PlayerInput & { role?: Role }) => {
      const id = this.inputId(client, payload.role);
      this.playerInputs.set(id, payload);
      this.sim.setInput(id, payload);
    });

    this.onMessage("play-again", () => {
      this.sim.playAgain();
      this.playerInputs.clear();
      this.syncFromSim(this.sim.snapshot());
    });

    this.setTimestep(() => {
      this.sim.tick(TICK_DT);
      this.syncFromSim(this.sim.snapshot());
    }, 1000 / 20);
  }

  onJoin(client: Client, options: JoinOptions): void {
    if (this.sim.solo) {
      this.sim.addPlayer("maya", "maya");
      this.sim.addPlayer("dev", "dev");
    } else {
      const role: Role = this.sim.players.size === 0 ? "maya" : "dev";
      this.sim.addPlayer(client.sessionId, options.role ?? role);
    }
    if (!this.sim.solo && this.clients.length >= 2) this.lock();
    this.syncFromSim(this.sim.snapshot());
  }

  onDrop(client: Client): void {
    const id = this.sim.solo ? "maya" : client.sessionId;
    this.sim.setConnected(id, false);
    if (this.sim.solo) this.sim.setConnected("dev", false);
    this.allowReconnection(client, RECONNECT_SECONDS);
  }

  onReconnect(client: Client): void {
    const id = this.sim.solo ? "maya" : client.sessionId;
    this.sim.setConnected(id, true);
    if (this.sim.solo) this.sim.setConnected("dev", true);
  }

  onLeave(client: Client, _code: CloseCode): void {
    if (this.sim.solo) {
      this.sim.players.clear();
    } else {
      this.sim.players.delete(client.sessionId);
      this.state.players.delete(client.sessionId);
    }
  }

  onDispose(): void {
    boothIndex.delete(this.state.code);
  }

  private inputId(client: Client, role?: Role): string {
    if (this.sim.solo) return role === "dev" ? "dev" : "maya";
    return client.sessionId;
  }

  private syncFromSim(snap: GameSnapshot): void {
    this.state.phase = snap.phase;
    this.state.clock = snap.clock;
    this.state.paused = snap.paused;
    this.state.shock = snap.shock;
    this.state.weather = snap.weather;
    this.state.price = snap.price;
    this.state.vexPrice = snap.vexPrice;
    this.state.demand = snap.demand;
    this.state.hype = snap.hype;
    this.state.surplusUnlocked = snap.surplusUnlocked;
    this.state.scoutHold = snap.scoutHold;
    this.state.gateOpen = snap.gateOpen;
    this.state.comic = snap.comic;
    this.state.rank = snap.rank;
    this.state.takeaway = snap.takeaway;
    const ev = snap.events[0];
    this.state.eventKind = ev?.kind ?? "";
    this.state.eventText = ev?.text ?? "";

    const seenPlayers = new Set<string>();
    for (const p of snap.players) {
      seenPlayers.add(p.id);
      let row = this.state.players.get(p.id);
      if (!row) {
        row = new PlayerState();
        this.state.players.set(p.id, row);
      }
      row.id = p.id;
      row.role = p.role;
      row.x = p.x;
      row.y = p.y;
      row.dir = p.dir;
      row.moving = p.moving;
      row.carrying = p.carrying;
      row.actionHold = p.actionHold;
      row.connected = p.connected;
      row.ping = p.ping;
      row.ready = p.ready;
    }
    for (const key of [...this.state.players.keys()]) {
      if (!seenPlayers.has(key)) this.state.players.delete(key);
    }

    const seenCustomers = new Set<string>();
    for (const c of snap.customers) {
      const key = String(c.id);
      seenCustomers.add(key);
      let row = this.state.customers.get(key);
      if (!row) {
        row = new CustomerState();
        this.state.customers.set(key, row);
      }
      row.id = c.id;
      row.x = c.x;
      row.y = c.y;
      row.target = c.target;
      row.bubble = c.bubble;
      row.queued = c.queued;
      row.served = c.served;
    }
    for (const key of [...this.state.customers.keys()]) {
      if (!seenCustomers.has(key)) this.state.customers.delete(key);
    }

    this.state.crates.clear();
    for (const c of snap.crates) {
      const row = new CrateState();
      row.tx = c.tx;
      row.ty = c.ty;
      row.hp = c.hp;
      this.state.crates.push(row);
    }
    this.state.pallets.clear();
    for (const p of snap.pallets) {
      const row = new PalletState();
      row.tx = p.tx;
      row.ty = p.ty;
      row.taken = p.taken;
      this.state.pallets.push(row);
    }

    this.copyBooth(snap);
    this.copyLedger(snap);
    this.copyWire(snap);
  }

  private copyBooth(snap: GameSnapshot): void {
    if (!this.state.booth) this.state.booth = new BoothState();
    this.state.booth.frame = snap.booth.frame;
    this.state.booth.power = snap.booth.power;
    this.state.booth.stock = snap.booth.stock;
    this.state.booth.addon = snap.booth.addon;
    this.state.booth.stockUnits = snap.booth.stockUnits;
    this.state.booth.open = snap.booth.open;
    this.state.booth.openHold = snap.booth.openHold;
    this.state.booth.cooking = snap.booth.cooking;
    this.state.booth.neon = snap.booth.neon;
  }

  private copyLedger(snap: GameSnapshot): void {
    if (!this.state.ledger) this.state.ledger = new LedgerState();
    this.state.ledger.cash = snap.ledger.cash;
    this.state.ledger.gross = snap.ledger.gross;
    this.state.ledger.capex = snap.ledger.capex;
    this.state.ledger.cogs = snap.ledger.cogs;
    this.state.ledger.spoilage = snap.ledger.spoilage;
    this.state.ledger.debt = snap.ledger.debt;
    this.state.ledger.loanTaken = snap.ledger.loanTaken;
    this.state.ledger.vexCash = snap.ledger.vexCash;
    this.state.ledger.net = snap.ledger.net;
  }

  private copyWire(snap: GameSnapshot): void {
    if (!this.state.wire) this.state.wire = new WireState();
    this.state.wire.active = snap.wire.active;
    this.state.wire.item = snap.wire.item;
    this.state.wire.cost = snap.wire.cost;
    this.state.wire.requester = snap.wire.requester;
    this.state.wire.remaining = snap.wire.remaining;
  }
}
