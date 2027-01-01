import Phaser from "phaser";

export const PAL = {
  ink: "#14111D",
  night: "#1C1730",
  wet: "#2A2440",
  cobble: "#3A3354",
  grout: "#241E36",
  cream: "#F7F1E1",
  teal: "#2EC4B6",
  tealDk: "#1A7A72",
  cobalt: "#3A86FF",
  cobaltDk: "#1E4FA8",
  green: "#2ECC71",
  crimson: "#FF3B5C",
  gold: "#FFB703",
  amber: "#FB8500",
  wood: "#8C5A32",
  woodDk: "#5A3518",
  steel: "#8D99AE",
  steelDk: "#4A5568",
  rain: "#9BB7D4",
  skin: "#F1C27D",
  skinDk: "#C68642",
  vex: "#6B1020",
  black: "#0B0910",
} as const;

type Ctx = CanvasRenderingContext2D;

function canvas(w: number, h: number): { c: HTMLCanvasElement; ctx: Ctx } {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  return { c, ctx };
}

function px(ctx: Ctx, x: number, y: number, color: string, w = 1, h = 1): void {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function outlineRect(ctx: Ctx, x: number, y: number, w: number, h: number, fill: string): void {
  px(ctx, x, y, PAL.ink, w, h);
  px(ctx, x + 1, y + 1, fill, w - 2, h - 2);
}

function drawMap(ctx: Ctx, rows: string[], colors: Record<string, string>, ox = 0, oy = 0): void {
  for (let y = 0; y < rows.length; y++) {
    for (let x = 0; x < rows[y].length; x++) {
      const ch = rows[y][x];
      if (ch === "." || ch === " ") continue;
      const color = colors[ch];
      if (color) px(ctx, ox + x, oy + y, color);
    }
  }
}

function tileFloor(variant: number): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 16);
  px(ctx, 0, 0, PAL.grout, 16, 16);
  const base = variant % 2 === 0 ? PAL.cobble : PAL.wet;
  px(ctx, 1, 1, base, 14, 14);
  px(ctx, 2, 3, PAL.night, 3, 1);
  px(ctx, 9, 8, PAL.rain, 4, 1);
  px(ctx, 4, 12, "#4A4270", 5, 1);
  if (variant === 2) px(ctx, 11, 4, PAL.gold, 1, 1);
  return c;
}

function tileWall(): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 16);
  px(ctx, 0, 0, PAL.ink, 16, 16);
  px(ctx, 1, 1, "#2B223C", 14, 14);
  px(ctx, 1, 7, "#3A2E52", 14, 2);
  px(ctx, 3, 3, PAL.amber, 2, 2);
  px(ctx, 11, 10, PAL.crimson, 2, 2);
  return c;
}

function tileWater(frame: number): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 16);
  px(ctx, 0, 0, PAL.ink, 16, 16);
  px(ctx, 1, 1, "#16324A", 14, 14);
  px(ctx, 2, 4 + (frame % 3), PAL.rain, 8, 1);
  px(ctx, 6, 10 - (frame % 2), PAL.teal, 6, 1);
  return c;
}

function tileStall(): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 16);
  px(ctx, 0, 0, PAL.ink, 16, 16);
  px(ctx, 1, 6, PAL.wood, 14, 9);
  px(ctx, 0, 3, PAL.crimson, 16, 4);
  px(ctx, 2, 4, PAL.gold, 3, 2);
  px(ctx, 8, 4, PAL.cream, 3, 2);
  px(ctx, 4, 9, PAL.amber, 8, 3);
  return c;
}

function tileCrate(hp: number): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 16);
  outlineRect(ctx, 1, 2, 14, 13, hp > 1 ? PAL.wood : PAL.woodDk);
  px(ctx, 2, 7, PAL.woodDk, 12, 1);
  px(ctx, 7, 3, PAL.woodDk, 1, 11);
  if (hp <= 1) {
    px(ctx, 4, 5, PAL.ink, 3, 1);
    px(ctx, 10, 10, PAL.ink, 3, 1);
  }
  return c;
}

function tilePad(): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 16);
  px(ctx, 0, 0, "#3A2A10", 16, 16);
  px(ctx, 1, 1, "#6A4A12", 14, 14);
  px(ctx, 2, 2, PAL.gold, 12, 12);
  px(ctx, 4, 4, "#FFE08A", 8, 8);
  return c;
}

function tileGate(open: boolean): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 16);
  px(ctx, 0, 0, PAL.grout, 16, 16);
  if (!open) {
    px(ctx, 1, 1, PAL.steelDk, 14, 14);
    px(ctx, 3, 2, PAL.steel, 2, 12);
    px(ctx, 7, 2, PAL.steel, 2, 12);
    px(ctx, 11, 2, PAL.steel, 2, 12);
  } else {
    px(ctx, 1, 1, PAL.cobble, 14, 14);
  }
  return c;
}

function tileReady(): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 16);
  px(ctx, 0, 0, PAL.grout, 16, 16);
  px(ctx, 2, 2, PAL.tealDk, 12, 12);
  px(ctx, 4, 4, PAL.teal, 8, 8);
  px(ctx, 6, 6, PAL.cream, 4, 4);
  return c;
}

function tileDepot(): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 16);
  px(ctx, 0, 0, PAL.ink, 16, 16);
  px(ctx, 1, 1, PAL.steelDk, 14, 14);
  px(ctx, 2, 3, PAL.cobalt, 12, 4);
  px(ctx, 3, 9, PAL.gold, 10, 4);
  return c;
}

function tileTruck(): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 16);
  px(ctx, 0, 8, PAL.ink, 16, 7);
  px(ctx, 1, 4, PAL.vex, 14, 8);
  px(ctx, 2, 5, PAL.crimson, 8, 4);
  px(ctx, 11, 6, PAL.gold, 3, 3);
  px(ctx, 3, 12, PAL.black, 3, 3);
  px(ctx, 11, 12, PAL.black, 3, 3);
  return c;
}

function tileLoan(): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 16);
  px(ctx, 0, 0, PAL.ink, 16, 16);
  px(ctx, 1, 4, "#3A1020", 14, 11);
  px(ctx, 2, 2, PAL.crimson, 12, 4);
  px(ctx, 5, 8, PAL.gold, 6, 5);
  return c;
}

function tileVex(): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 16);
  px(ctx, 0, 0, PAL.ink, 16, 16);
  px(ctx, 1, 1, PAL.black, 14, 14);
  px(ctx, 2, 2, PAL.crimson, 12, 3);
  px(ctx, 3, 7, PAL.gold, 10, 2);
  px(ctx, 4, 11, PAL.vex, 8, 3);
  return c;
}

function tileFence(): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 16);
  px(ctx, 0, 0, PAL.night, 16, 16);
  px(ctx, 2, 2, PAL.woodDk, 2, 13);
  px(ctx, 12, 2, PAL.woodDk, 2, 13);
  px(ctx, 2, 5, PAL.wood, 12, 2);
  px(ctx, 2, 10, PAL.wood, 12, 2);
  return c;
}

function tileCounter(): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 16);
  px(ctx, 0, 0, PAL.grout, 16, 16);
  px(ctx, 0, 6, PAL.woodDk, 16, 8);
  px(ctx, 1, 7, PAL.wood, 14, 5);
  px(ctx, 2, 4, PAL.teal, 12, 3);
  return c;
}

function tilePallet(): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 16);
  px(ctx, 1, 10, PAL.woodDk, 14, 4);
  px(ctx, 2, 6, PAL.wood, 12, 5);
  px(ctx, 3, 7, PAL.amber, 10, 1);
  return c;
}

const CHAR_COLORS: Record<string, string> = {
  k: PAL.ink,
  s: PAL.skin,
  d: PAL.skinDk,
  t: PAL.teal,
  T: PAL.tealDk,
  c: PAL.cobalt,
  C: PAL.cobaltDk,
  g: PAL.gold,
  r: PAL.crimson,
  v: PAL.vex,
  w: PAL.cream,
  n: PAL.steel,
  b: PAL.black,
  a: PAL.amber,
};

function characterCanvas(rows: string[]): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 24);
  drawMap(ctx, rows, CHAR_COLORS);
  return c;
}

function mayaFrames(): Record<string, HTMLCanvasElement> {
  const down = [
    "................",
    ".....kkkkkk.....",
    "....kssssssk....",
    "....ksdssdsk....",
    "....kssssssk....",
    ".....kkkkkk.....",
    "....kttttttk....",
    "...kttTwwTttk...",
    "...kttttttttk...",
    "...kTttggttTk...",
    "....kttttttk....",
    "....kTTkkTTk....",
    "....ksskkssk....",
    ".....kk..kk.....",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
  ];
  const down2 = down.map((row, i) => (i === 12 ? "....ksskks sk...." .replace(" ", "") : row));
  const up = [
    "................",
    ".....kkkkkk.....",
    "....kttttttk....",
    "....kttggttk....",
    "....kttttttk....",
    ".....kkkkkk.....",
    "....kttttttk....",
    "...kttTwwTttk...",
    "...kttttttttk...",
    "...kTttttttTk...",
    "....kttttttk....",
    "....kTTkkTTk....",
    "....kttkkttk....",
    ".....kk..kk.....",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
  ];
  const side = [
    "................",
    "......kkkkk.....",
    ".....ksssssk....",
    ".....ksdssk.....",
    ".....kssssk.....",
    "......kkkk......",
    ".....kttttk.....",
    "....kttwtttk....",
    "....kttttttk....",
    "....kTtggttk....",
    ".....kttttk.....",
    ".....kTkkTk.....",
    ".....kskksk.....",
    "......kk.kk.....",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
  ];
  return {
    maya_down_0: characterCanvas(down),
    maya_down_1: characterCanvas(down2),
    maya_up_0: characterCanvas(up),
    maya_up_1: characterCanvas(up),
    maya_left_0: characterCanvas(side),
    maya_left_1: characterCanvas(side),
    maya_right_0: characterCanvas(side.map((r) => r.split("").reverse().join(""))),
    maya_right_1: characterCanvas(side.map((r) => r.split("").reverse().join(""))),
  };
}

function swapPalette(rows: string[], from: string, to: string): string[] {
  return rows.map((r) => r.replaceAll(from, to));
}

function devFrames(): Record<string, HTMLCanvasElement> {
  const maya = mayaFrames();
  const out: Record<string, HTMLCanvasElement> = {};
  // redraw using cobalt by regenerating from maya canvases is hard; draw dedicated maps
  const down = [
    "................",
    ".....kkkkkk.....",
    "....kssssssk....",
    "....ksnssnsk....",
    "....kssssssk....",
    ".....kkkkkk.....",
    "....kcccccck....",
    "...kccCwwCcck...",
    "...kcccaaaccck..",
    "...kCccccccCk...",
    "....kcccccck....",
    "....kCCkkCCk....",
    "....ksskkssk....",
    ".....kk..kk.....",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
  ];
  const up = down.map((row, i) => (i >= 2 && i <= 4 ? "....kcccccck...." : row));
  const side = [
    "................",
    "......kkkkk.....",
    ".....ksssssk....",
    ".....ksnssk.....",
    ".....kssssk.....",
    "......kkkk......",
    ".....kcccck.....",
    "....kccwcck.....",
    "....kccaacck....",
    "....kCcccck.....",
    ".....kcccck.....",
    ".....kCkkCk.....",
    ".....kskksk.....",
    "......kk.kk.....",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
  ];
  void maya;
  void swapPalette;
  out.dev_down_0 = characterCanvas(down);
  out.dev_down_1 = characterCanvas(down);
  out.dev_up_0 = characterCanvas(up);
  out.dev_up_1 = characterCanvas(up);
  out.dev_left_0 = characterCanvas(side);
  out.dev_left_1 = characterCanvas(side);
  out.dev_right_0 = characterCanvas(side.map((r) => r.split("").reverse().join("")));
  out.dev_right_1 = characterCanvas(side.map((r) => r.split("").reverse().join("")));
  return out;
}

function vexCanvas(): HTMLCanvasElement {
  return characterCanvas([
    "................",
    ".....kkkkkk.....",
    "....kssssssk....",
    "....ksdssdsk....",
    "....kssssssk....",
    ".....kkkkkk.....",
    "....kvvvvvvk....",
    "...kvvgrrgvvk...",
    "...kvvvvvvvvk...",
    "...kvvggggvvk...",
    "....kvvvvvvk....",
    "....kvvkkvvk....",
    "....kbbkkbbk....",
    ".....kk..kk.....",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
  ]);
}

function customerCanvas(hue: string): HTMLCanvasElement {
  const { c, ctx } = canvas(12, 16);
  px(ctx, 3, 1, PAL.ink, 6, 6);
  px(ctx, 4, 2, PAL.skin, 4, 4);
  px(ctx, 2, 7, PAL.ink, 8, 7);
  px(ctx, 3, 8, hue, 6, 5);
  px(ctx, 3, 13, PAL.ink, 2, 3);
  px(ctx, 7, 13, PAL.ink, 2, 3);
  return c;
}

function boothCanvas(frame: string, power: string, open: boolean, neon: boolean): HTMLCanvasElement {
  const { c, ctx } = canvas(64, 48);
  px(ctx, 4, 18, PAL.ink, 56, 28);
  const body = frame === "alloy" ? PAL.steel : frame === "scrap" ? PAL.wood : PAL.steelDk;
  px(ctx, 6, 20, body, 52, 24);
  px(ctx, 8, 28, PAL.night, 20, 12);
  px(ctx, 34, 26, power === "cryo" ? PAL.teal : power === "ice" ? PAL.rain : PAL.steelDk, 20, 14);
  if (open) {
    px(ctx, 10, 8, neon ? PAL.crimson : PAL.amber, 44, 12);
    px(ctx, 14, 11, PAL.gold, 36, 6);
    px(ctx, 18, 13, PAL.ink, 4, 2);
    px(ctx, 28, 13, PAL.ink, 8, 2);
    px(ctx, 42, 13, PAL.ink, 4, 2);
  } else {
    px(ctx, 12, 12, PAL.woodDk, 40, 8);
  }
  px(ctx, 6, 42, PAL.ink, 52, 4);
  return c;
}

function itemCanvas(kind: string): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 16);
  if (kind === "scrap") {
    px(ctx, 2, 8, PAL.wood, 12, 6);
    px(ctx, 3, 5, PAL.woodDk, 10, 4);
  } else if (kind === "alloy") {
    outlineRect(ctx, 2, 3, 12, 11, PAL.steel);
    px(ctx, 4, 6, PAL.cobalt, 8, 3);
  } else if (kind === "ice") {
    outlineRect(ctx, 2, 4, 12, 10, PAL.rain);
  } else if (kind === "cryo") {
    outlineRect(ctx, 2, 3, 12, 11, PAL.teal);
    px(ctx, 6, 6, PAL.cream, 4, 4);
  } else if (kind === "neon") {
    px(ctx, 2, 4, PAL.crimson, 12, 8);
    px(ctx, 4, 6, PAL.gold, 8, 4);
  } else if (kind === "turbo") {
    outlineRect(ctx, 2, 5, 12, 8, PAL.amber);
  } else if (kind === "capacitor") {
    outlineRect(ctx, 4, 2, 8, 12, PAL.gold);
  } else {
    outlineRect(ctx, 2, 4, 12, 10, PAL.wood);
    px(ctx, 4, 7, PAL.green, 8, 4);
  }
  return c;
}

function coinCanvas(): HTMLCanvasElement {
  const { c, ctx } = canvas(8, 8);
  px(ctx, 1, 1, PAL.ink, 6, 6);
  px(ctx, 2, 2, PAL.gold, 4, 4);
  px(ctx, 3, 3, PAL.cream, 2, 2);
  return c;
}

function sparkCanvas(): HTMLCanvasElement {
  const { c, ctx } = canvas(4, 4);
  px(ctx, 1, 0, PAL.gold, 2, 4);
  px(ctx, 0, 1, PAL.amber, 4, 2);
  return c;
}

function rainCanvas(): HTMLCanvasElement {
  const { c, ctx } = canvas(2, 6);
  px(ctx, 0, 0, PAL.rain, 1, 6);
  return c;
}

function heartCanvas(): HTMLCanvasElement {
  const { c, ctx } = canvas(8, 8);
  px(ctx, 1, 2, PAL.crimson, 2, 2);
  px(ctx, 5, 2, PAL.crimson, 2, 2);
  px(ctx, 1, 3, PAL.crimson, 6, 2);
  px(ctx, 2, 5, PAL.crimson, 4, 1);
  px(ctx, 3, 6, PAL.crimson, 2, 1);
  return c;
}

export function generateTextures(scene: Phaser.Scene): void {
  const add = (key: string, source: HTMLCanvasElement) => {
    if (scene.textures.exists(key)) scene.textures.remove(key);
    scene.textures.addCanvas(key, source);
  };

  add("tile_floor_0", tileFloor(0));
  add("tile_floor_1", tileFloor(1));
  add("tile_floor_2", tileFloor(2));
  add("tile_wall", tileWall());
  add("tile_water_0", tileWater(0));
  add("tile_water_1", tileWater(1));
  add("tile_stall", tileStall());
  add("tile_crate_2", tileCrate(2));
  add("tile_crate_1", tileCrate(1));
  add("tile_pad", tilePad());
  add("tile_gate_0", tileGate(false));
  add("tile_gate_1", tileGate(true));
  add("tile_ready", tileReady());
  add("tile_depot", tileDepot());
  add("tile_truck", tileTruck());
  add("tile_loan", tileLoan());
  add("tile_vex", tileVex());
  add("tile_fence", tileFence());
  add("tile_counter", tileCounter());
  add("tile_pallet", tilePallet());
  add("tile_scrap", tilePallet());

  for (const [key, src] of Object.entries(mayaFrames())) add(key, src);
  for (const [key, src] of Object.entries(devFrames())) add(key, src);
  add("vex", vexCanvas());
  add("cust_0", customerCanvas(PAL.amber));
  add("cust_1", customerCanvas(PAL.teal));
  add("cust_2", customerCanvas(PAL.cobalt));
  add("cust_3", customerCanvas(PAL.crimson));

  const frames = ["none", "scrap", "alloy"];
  const powers = ["none", "ice", "cryo"];
  for (const f of frames) {
    for (const p of powers) {
      add(`booth_${f}_${p}_0_0`, boothCanvas(f, p, false, false));
      add(`booth_${f}_${p}_1_0`, boothCanvas(f, p, true, false));
      add(`booth_${f}_${p}_1_1`, boothCanvas(f, p, true, true));
    }
  }

  for (const item of ["scrap", "alloy", "ice", "cryo", "surplus", "bulk", "neon", "turbo", "capacitor"]) {
    add(`item_${item}`, itemCanvas(item));
  }
  add("coin", coinCanvas());
  add("spark", sparkCanvas());
  add("rain", rainCanvas());
  add("heart", heartCanvas());
}

export function tileTexture(tile: number, gateOpen: boolean, waterFrame: number, crateHp = 2): string {
  switch (tile) {
    case 1:
      return "tile_wall";
    case 2:
      return waterFrame ? "tile_water_1" : "tile_water_0";
    case 3:
      return "tile_stall";
    case 4:
      return crateHp <= 1 ? "tile_crate_1" : "tile_crate_2";
    case 5:
      return "tile_pad";
    case 6:
      return gateOpen ? "tile_gate_1" : "tile_gate_0";
    case 7:
    case 11:
      return "tile_pallet";
    case 8:
      return "tile_depot";
    case 9:
      return "tile_truck";
    case 10:
      return "tile_ready";
    case 12:
      return "tile_loan";
    case 13:
      return "tile_vex";
    case 14:
      return "tile_counter";
    case 15:
      return "tile_fence";
    default:
      return "tile_floor_0";
  }
}
