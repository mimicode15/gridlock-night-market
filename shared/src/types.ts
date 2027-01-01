import type {
  AddonKind,
  CarryKind,
  Dir,
  FrameKind,
  Phase,
  PowerKind,
  Role,
  Shock,
  StockKind,
} from "./constants.js";

export interface PlayerInput {
  dx: number;
  dy: number;
  action: boolean;
  actionPressed: boolean;
  priceDir: number;
  ping: number;
  confirmWire: boolean;
  takeLoan: boolean;
}

export interface PlayerSnap {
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
}

export interface CustomerSnap {
  id: number;
  x: number;
  y: number;
  target: "player" | "vex" | "leave";
  bubble: string;
  queued: boolean;
  served: boolean;
}

export interface BoothSnap {
  frame: FrameKind;
  power: PowerKind;
  stock: StockKind;
  addon: AddonKind;
  stockUnits: number;
  open: boolean;
  openHold: number;
  cooking: number;
  neon: boolean;
}

export interface LedgerSnap {
  cash: number;
  gross: number;
  capex: number;
  cogs: number;
  spoilage: number;
  debt: number;
  loanTaken: boolean;
  vexCash: number;
  net: number;
}

export interface WireSnap {
  active: boolean;
  item: CarryKind;
  cost: number;
  requester: Role | "";
  remaining: number;
}

export interface GameEvent {
  kind: string;
  x?: number;
  y?: number;
  text?: string;
  value?: number;
}

export interface GameSnapshot {
  code: string;
  solo: boolean;
  phase: Phase;
  clock: number;
  paused: boolean;
  shock: Shock;
  weather: string;
  price: number;
  vexPrice: number;
  demand: number;
  hype: number;
  surplusUnlocked: boolean;
  scoutHold: number;
  players: PlayerSnap[];
  customers: CustomerSnap[];
  booth: BoothSnap;
  ledger: LedgerSnap;
  wire: WireSnap;
  crates: { tx: number; ty: number; hp: number }[];
  pallets: { tx: number; ty: number; taken: boolean }[];
  gateOpen: boolean;
  comic: number;
  rank: string;
  takeaway: string;
  events: GameEvent[];
}

export function emptyInput(): PlayerInput {
  return {
    dx: 0,
    dy: 0,
    action: false,
    actionPressed: false,
    priceDir: 0,
    ping: 0,
    confirmWire: false,
    takeLoan: false,
  };
}
