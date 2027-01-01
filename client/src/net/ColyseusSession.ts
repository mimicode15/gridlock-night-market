import { Client, type Room } from "@colyseus/sdk";
import {
  makeRoomCode,
  type CarryKind,
  type Dir,
  type GameSnapshot,
  type Phase,
  type PlayerInput,
  type Role,
  type Shock,
} from "@gridlock/shared";
import { serverUrl, type Session } from "./Session";

interface NetState {
  code: string;
  solo: boolean;
  phase: string;
  clock: number;
  paused: boolean;
  shock: string;
  weather: string;
  price: number;
  vexPrice: number;
  demand: number;
  hype: number;
  surplusUnlocked: boolean;
  scoutHold: number;
  gateOpen: boolean;
  comic: number;
  rank: string;
  takeaway: string;
  eventKind: string;
  eventText: string;
  players: Map<string, Record<string, unknown>> | { forEach: Function; get: Function };
  customers: Map<string, Record<string, unknown>> | { forEach: Function };
  crates: Array<{ tx: number; ty: number; hp: number }>;
  pallets: Array<{ tx: number; ty: number; taken: boolean }>;
  booth: GameSnapshot["booth"];
  ledger: GameSnapshot["ledger"];
  wire: GameSnapshot["wire"];
}

function asArray<T>(col: { forEach?: (cb: (v: T) => void) => void } | T[] | undefined): T[] {
  if (!col) return [];
  if (Array.isArray(col)) return col;
  const out: T[] = [];
  col.forEach?.((v) => out.push(v));
  return out;
}

function readMap<T>(map: { forEach?: (cb: (v: T, k: string) => void) => void } | undefined): T[] {
  const out: T[] = [];
  map?.forEach?.((v) => out.push(v));
  return out;
}

async function waitForState(room: Room): Promise<void> {
  const started = Date.now();
  while (Date.now() - started < 3000) {
    const state = room.state as { clock?: number; code?: string } | undefined;
    if (state && typeof state.clock === "number" && state.code) return;
    await new Promise((r) => setTimeout(r, 40));
  }
}

export class ColyseusSession implements Session {
  readonly kind = "net" as const;
  readonly solo: boolean;
  readonly localRole: Role;
  code: string;
  private room: Room;
  private listeners: Array<(snap: GameSnapshot) => void> = [];
  private lastEvent = "";

  private constructor(room: Room, role: Role, solo: boolean) {
    this.room = room;
    this.localRole = role;
    this.solo = solo;
    this.code = String((room.state as NetState).code || "");
    room.onStateChange(() => {
      const snap = this.snapshot();
      this.code = snap.code;
      for (const cb of this.listeners) cb(snap);
    });
    const token = room.reconnectionToken;
    sessionStorage.setItem("gridlock-reconnect", token);
    sessionStorage.setItem("gridlock-role", role);
    sessionStorage.setItem("gridlock-code", this.code);
  }

  static async createBooth(): Promise<ColyseusSession> {
    const client = new Client(serverUrl());
    const code = makeRoomCode();
    const room = await client.create("market", { code, solo: false });
    await waitForState(room);
    return new ColyseusSession(room, "maya", false);
  }

  static async joinBooth(code: string): Promise<ColyseusSession> {
    const client = new Client(serverUrl());
    const res = await fetch(`${serverUrl()}/booth/${code.toUpperCase()}`);
    if (!res.ok) throw new Error("No booth with that code");
    const data = (await res.json()) as { roomId: string };
    const room = await client.joinById(data.roomId, { code: code.toUpperCase() });
    await waitForState(room);
    return new ColyseusSession(room, "dev", false);
  }

  static async createSoloNet(): Promise<ColyseusSession> {
    const client = new Client(serverUrl());
    const code = makeRoomCode();
    const room = await client.create("market", { code, solo: true });
    return new ColyseusSession(room, "maya", true);
  }

  static async tryReconnect(): Promise<ColyseusSession | null> {
    const token = sessionStorage.getItem("gridlock-reconnect");
    const role = (sessionStorage.getItem("gridlock-role") as Role) || "maya";
    if (!token) return null;
    try {
      const client = new Client(serverUrl());
      const room = await client.reconnect(token);
      return new ColyseusSession(room, role, Boolean((room.state as NetState).solo));
    } catch {
      sessionStorage.removeItem("gridlock-reconnect");
      return null;
    }
  }

  snapshot(): GameSnapshot {
    const s = this.room.state as unknown as NetState;
    const players = readMap<Record<string, unknown>>(s.players as { forEach?: (cb: (v: Record<string, unknown>, k: string) => void) => void }).map((p) => ({
      id: String(p.id),
      role: p.role as Role,
      x: Number(p.x),
      y: Number(p.y),
      dir: p.dir as Dir,
      moving: Boolean(p.moving),
      carrying: p.carrying as CarryKind,
      actionHold: Number(p.actionHold),
      connected: Boolean(p.connected),
      ping: Number(p.ping),
      ready: Boolean(p.ready),
    }));
    const customers = readMap<Record<string, unknown>>(s.customers as { forEach?: (cb: (v: Record<string, unknown>, k: string) => void) => void }).map((c) => ({
      id: Number(c.id),
      x: Number(c.x),
      y: Number(c.y),
      target: c.target as "player" | "vex" | "leave",
      bubble: String(c.bubble || ""),
      queued: Boolean(c.queued),
      served: Boolean(c.served),
    }));
    const eventKey = `${s.eventKind}:${s.eventText}:${Number(s.clock ?? 0).toFixed(1)}`;
    const events =
      s.eventKind && eventKey !== this.lastEvent
        ? [{ kind: s.eventKind, text: s.eventText }]
        : [];
    if (s.eventKind) this.lastEvent = eventKey;

    return {
      code: s.code,
      solo: s.solo,
      phase: s.phase as Phase,
      clock: s.clock,
      paused: s.paused,
      shock: s.shock as Shock,
      weather: s.weather,
      price: s.price,
      vexPrice: s.vexPrice,
      demand: s.demand,
      hype: s.hype,
      surplusUnlocked: s.surplusUnlocked,
      scoutHold: s.scoutHold,
      players,
      customers,
      booth: {
        frame: (s.booth?.frame ?? "none") as GameSnapshot["booth"]["frame"],
        power: (s.booth?.power ?? "none") as GameSnapshot["booth"]["power"],
        stock: (s.booth?.stock ?? "none") as GameSnapshot["booth"]["stock"],
        addon: (s.booth?.addon ?? "none") as GameSnapshot["booth"]["addon"],
        stockUnits: s.booth?.stockUnits ?? 0,
        open: Boolean(s.booth?.open),
        openHold: s.booth?.openHold ?? 0,
        cooking: s.booth?.cooking ?? 0,
        neon: Boolean(s.booth?.neon),
      },
      ledger: {
        cash: s.ledger?.cash ?? 40,
        gross: s.ledger?.gross ?? 0,
        capex: s.ledger?.capex ?? 0,
        cogs: s.ledger?.cogs ?? 0,
        spoilage: s.ledger?.spoilage ?? 0,
        debt: s.ledger?.debt ?? 0,
        loanTaken: Boolean(s.ledger?.loanTaken),
        vexCash: s.ledger?.vexCash ?? 0,
        net: s.ledger?.net ?? 40,
      },
      wire: {
        active: Boolean(s.wire?.active),
        item: (s.wire?.item ?? "none") as CarryKind,
        cost: s.wire?.cost ?? 0,
        requester: (s.wire?.requester || "") as Role | "",
        remaining: s.wire?.remaining ?? 0,
      },
      crates: asArray(s.crates),
      pallets: asArray(s.pallets),
      gateOpen: s.gateOpen,
      comic: s.comic,
      rank: s.rank,
      takeaway: s.takeaway,
      events,
    };
  }

  send(role: Role, input: PlayerInput): void {
    this.room.send("input", { ...input, role });
  }

  playAgain(): void {
    this.room.send("play-again", {});
  }

  leave(): void {
    sessionStorage.removeItem("gridlock-reconnect");
    void this.room.leave();
  }

  onChange(cb: (snap: GameSnapshot) => void): void {
    this.listeners.push(cb);
  }
}
