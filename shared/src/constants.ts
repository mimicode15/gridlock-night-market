export const TILE = 16;
export const MAP_W = 36;
export const MAP_H = 28;
export const WORLD_W = MAP_W * TILE;
export const WORLD_H = MAP_H * TILE;

export const TICK_HZ = 20;
export const TICK_DT = 1 / TICK_HZ;

export const SHIFT_SECONDS = 240;
export const ACT2_AT = 165; // 2:45 remaining
export const ACT3_AT = 45; // 0:45 remaining
export const START_CASH = 40;
export const WIN_CASH = 100;
export const LOAN_CASH = 15;
export const LOAN_REPAY = 22;
export const WIRE_LIMIT = 10;
export const WIRE_SECONDS = 6;
export const OPEN_HOLD = 1.5;
export const SCOUT_HOLD = 1.2;
export const RECONNECT_SECONDS = 30;

export const PRICE_MIN = 2;
export const PRICE_MAX = 8;
export const PRICE_STEP = 0.5;

export const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const Tile = {
  FLOOR: 0,
  WALL: 1,
  WATER: 2,
  STALL: 3,
  CRATE: 4,
  PAD: 5,
  GATE: 6,
  PALLET: 7,
  DEPOT: 8,
  TRUCK: 9,
  READY: 10,
  SCRAP: 11,
  LOAN: 12,
  VEX: 13,
  COUNTER: 14,
  FENCE: 15,
} as const;

export type TileId = (typeof Tile)[keyof typeof Tile];

export const WALKABLE: number[] = [
  Tile.FLOOR,
  Tile.PAD,
  Tile.GATE,
  Tile.READY,
  Tile.PALLET,
  Tile.SCRAP,
];

export type Role = "maya" | "dev";
export type Phase = "lobby" | "gate" | "build" | "service" | "shock" | "ended";
export type Shock = "none" | "blackout" | "monsoon" | "dump";
export type FrameKind = "none" | "scrap" | "alloy";
export type PowerKind = "none" | "ice" | "cryo";
export type StockKind = "none" | "surplus" | "bulk";
export type AddonKind = "none" | "neon" | "turbo" | "capacitor";
export type CarryKind =
  | "none"
  | "scrap"
  | "alloy"
  | "ice"
  | "cryo"
  | "surplus"
  | "bulk"
  | "neon"
  | "turbo"
  | "capacitor";

export type Dir = "down" | "up" | "left" | "right";

export interface ItemDef {
  id: CarryKind;
  name: string;
  cost: number;
  slot: "frame" | "power" | "stock" | "addon";
}

export const ITEMS: Record<Exclude<CarryKind, "none">, ItemDef> = {
  scrap: { id: "scrap", name: "Salvaged Pallet Rig", cost: 0, slot: "frame" },
  alloy: { id: "alloy", name: "Reinforced Alloy Pod", cost: 12, slot: "frame" },
  ice: { id: "ice", name: "Ice Box", cost: 8, slot: "power" },
  cryo: { id: "cryo", name: "Cryo-Battery Unit", cost: 16, slot: "power" },
  surplus: { id: "surplus", name: "Alley Surplus Crate", cost: 6, slot: "stock" },
  bulk: { id: "bulk", name: "Depot Bulk Crate", cost: 15, slot: "stock" },
  neon: { id: "neon", name: "Neon Hologram Sign", cost: 10, slot: "addon" },
  turbo: { id: "turbo", name: "Turbo Grill", cost: 12, slot: "addon" },
  capacitor: { id: "capacitor", name: "Backup Capacitor", cost: 9, slot: "addon" },
};

export const PINGS = ["", "DEAL FOUND!", "RESTOCK!", "DROP PRICE!", "WIRE CASH!"] as const;

export function money(n: number): string {
  return `$${n.toFixed(2)}`;
}

export function clampPrice(n: number): number {
  const stepped = Math.round(n / PRICE_STEP) * PRICE_STEP;
  return Math.min(PRICE_MAX, Math.max(PRICE_MIN, Number(stepped.toFixed(2))));
}

export function makeRoomCode(): string {
  let out = "";
  for (let i = 0; i < 4; i++) {
    out += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return out;
}

export function tileCenter(tx: number, ty: number): { x: number; y: number } {
  return { x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 };
}

export function worldToTile(x: number, y: number): { tx: number; ty: number } {
  return {
    tx: Math.max(0, Math.min(MAP_W - 1, Math.floor(x / TILE))),
    ty: Math.max(0, Math.min(MAP_H - 1, Math.floor(y / TILE))),
  };
}
