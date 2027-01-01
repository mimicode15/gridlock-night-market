import { schema, t, type SchemaType } from "@colyseus/schema";

export const PlayerState = schema(
  {
    id: t.string(),
    role: t.string(),
    x: t.number(),
    y: t.number(),
    dir: t.string(),
    moving: t.boolean(),
    carrying: t.string(),
    actionHold: t.number(),
    connected: t.boolean(),
    ping: t.number(),
    ready: t.boolean(),
  },
  "PlayerState",
);
export type PlayerState = SchemaType<typeof PlayerState>;

export const CustomerState = schema(
  {
    id: t.number(),
    x: t.number(),
    y: t.number(),
    target: t.string(),
    bubble: t.string(),
    queued: t.boolean(),
    served: t.boolean(),
  },
  "CustomerState",
);
export type CustomerState = SchemaType<typeof CustomerState>;

export const BoothState = schema(
  {
    frame: t.string(),
    power: t.string(),
    stock: t.string(),
    addon: t.string(),
    stockUnits: t.number(),
    open: t.boolean(),
    openHold: t.number(),
    cooking: t.number(),
    neon: t.boolean(),
  },
  "BoothState",
);
export type BoothState = SchemaType<typeof BoothState>;

export const LedgerState = schema(
  {
    cash: t.number(),
    gross: t.number(),
    capex: t.number(),
    cogs: t.number(),
    spoilage: t.number(),
    debt: t.number(),
    loanTaken: t.boolean(),
    vexCash: t.number(),
    net: t.number(),
  },
  "LedgerState",
);
export type LedgerState = SchemaType<typeof LedgerState>;

export const WireState = schema(
  {
    active: t.boolean(),
    item: t.string(),
    cost: t.number(),
    requester: t.string(),
    remaining: t.number(),
  },
  "WireState",
);
export type WireState = SchemaType<typeof WireState>;

export const CrateState = schema(
  {
    tx: t.number(),
    ty: t.number(),
    hp: t.number(),
  },
  "CrateState",
);
export type CrateState = SchemaType<typeof CrateState>;

export const PalletState = schema(
  {
    tx: t.number(),
    ty: t.number(),
    taken: t.boolean(),
  },
  "PalletState",
);
export type PalletState = SchemaType<typeof PalletState>;

export const MarketState = schema(
  {
    code: t.string(),
    solo: t.boolean(),
    phase: t.string(),
    clock: t.number(),
    paused: t.boolean(),
    shock: t.string(),
    weather: t.string(),
    price: t.number(),
    vexPrice: t.number(),
    demand: t.number(),
    hype: t.number(),
    surplusUnlocked: t.boolean(),
    scoutHold: t.number(),
    gateOpen: t.boolean(),
    comic: t.number(),
    rank: t.string(),
    takeaway: t.string(),
    eventKind: t.string(),
    eventText: t.string(),
    players: t.map(PlayerState),
    customers: t.map(CustomerState),
    crates: t.array(CrateState),
    pallets: t.array(PalletState),
    booth: BoothState,
    ledger: LedgerState,
    wire: WireState,
  },
  "MarketState",
);
export type MarketState = SchemaType<typeof MarketState>;
