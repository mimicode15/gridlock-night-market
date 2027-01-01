import Phaser from "phaser";
import { MAP_H, MAP_W, Tile } from "@gridlock/shared";

export const PAL = {
  ink: "#14111D",
  night: "#1A2238",
  slate: "#2C354D",
  slateHi: "#455275",
  slateDk: "#232A3D",
  brick: "#8D5B4C",
  brickHi: "#A97155",
  brickDk: "#6E453A",
  mortar: "#5A3A32",
  hedge: "#2D6A4F",
  leaf: "#40916C",
  leafHi: "#52B788",
  leafDk: "#1B4332",
  flowerR: "#FF6B6B",
  flowerY: "#FFD166",
  fence: "#9C6644",
  fenceDk: "#7A4E32",
  cream: "#F7F1E1",
  teal: "#2EC4B6",
  tealDk: "#1A7A72",
  tealHi: "#7EE8DE",
  cobalt: "#3A86FF",
  cobaltDk: "#1E4FA8",
  cobaltHi: "#8BB6FF",
  green: "#2ECC71",
  crimson: "#FF3B5C",
  gold: "#FFB703",
  amber: "#FB8500",
  wood: "#8C5A32",
  woodDk: "#5A3518",
  woodHi: "#C4894A",
  steel: "#8D99AE",
  steelDk: "#4A5568",
  steelHi: "#D0D7E2",
  rain: "#9BB7D4",
  skin: "#F1C27D",
  skinDk: "#C68642",
  skinLt: "#FFD7A8",
  skin2: "#C68642",
  skin3: "#8D5524",
  skin4: "#E0AC69",
  vex: "#6B1020",
  black: "#0B0910",
  coral: "#FF7A6E",
  visor: "#5CE1E6",
  blonde: "#F0D78C",
  blondeDk: "#C4A45A",
  hair: "#3B2416",
  hairHi: "#5A3A24",
  white: "#FFF8EC",
  ice: "#B8E0F0",
  creamDk: "#E4D3B0",
} as const;

type Ctx = CanvasRenderingContext2D;
type RGB = [number, number, number];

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
  ctx.fillRect(x | 0, y | 0, w, h);
}

function hexRgb(hex: string): RGB {
  const n = hex.replace("#", "");
  return [parseInt(n.slice(0, 2), 16), parseInt(n.slice(2, 4), 16), parseInt(n.slice(4, 6), 16)];
}

function outlineOpaque(ctx: Ctx, w: number, h: number, ink: string = PAL.ink): void {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const copy = new Uint8ClampedArray(d);
  const [ir, ig, ib] = hexRgb(ink);
  const at = (x: number, y: number) => (y * w + x) * 4;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = at(x, y);
      if (copy[i + 3] > 20) continue;
      let hit = false;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        if (copy[at(nx, ny) + 3] > 20) {
          hit = true;
          break;
        }
      }
      if (hit) {
        d[i] = ir;
        d[i + 1] = ig;
        d[i + 2] = ib;
        d[i + 3] = 255;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
}

function ellipseShadow(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, alpha = 0.38): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = PAL.ink;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function tileCobble(variant: number): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 16);
  px(ctx, 0, 0, PAL.slateDk, 16, 16);
  const stones: Array<[number, number, number, number]> =
    variant === 0
      ? [
          [1, 1, 6, 5],
          [8, 1, 7, 4],
          [1, 7, 5, 4],
          [7, 6, 8, 5],
          [1, 12, 7, 3],
          [9, 12, 6, 3],
        ]
      : variant === 1
        ? [
            [1, 1, 5, 4],
            [7, 1, 8, 5],
            [1, 6, 7, 5],
            [9, 7, 6, 4],
            [1, 12, 6, 3],
            [8, 12, 7, 3],
          ]
        : [
            [1, 1, 7, 4],
            [9, 1, 6, 5],
            [1, 6, 4, 5],
            [6, 6, 9, 4],
            [1, 12, 8, 3],
            [10, 11, 5, 4],
          ];
  for (const [x, y, w, h] of stones) {
    px(ctx, x, y, PAL.slate, w, h);
    px(ctx, x, y, PAL.slateHi, w, 1);
    px(ctx, x, y, PAL.slateHi, 1, h);
    px(ctx, x + w - 1, y + 1, PAL.slateDk, 1, h - 1);
    px(ctx, x + 1, y + h - 1, PAL.slateDk, w - 1, 1);
  }
  if (variant === 2) px(ctx, 12, 3, "#5A6788", 1, 1);
  return c;
}

function tileBrick(variant: number): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 16);
  px(ctx, 0, 0, PAL.mortar, 16, 16);
  const rows = variant % 2 === 0 ? [0, 4, 8, 12] : [0, 4, 8, 12];
  for (let r = 0; r < rows.length; r++) {
    const y = rows[r];
    const shift = (r + variant) % 2 === 0 ? 0 : 4;
    for (let x = -4; x < 16; x += 8) {
      const bx = x + shift;
      const tone = (bx + y + variant) % 3 === 0 ? PAL.brickHi : PAL.brick;
      px(ctx, Math.max(0, bx), y, tone, Math.min(7, 16 - Math.max(0, bx)), 3);
      px(ctx, Math.max(0, bx), y, PAL.brickHi, Math.min(7, 16 - Math.max(0, bx)), 1);
      px(ctx, Math.max(0, bx), y + 2, PAL.brickDk, Math.min(7, 16 - Math.max(0, bx)), 1);
    }
  }
  return c;
}

function tileHedge(variant: number): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 16);
  px(ctx, 0, 0, PAL.leafDk, 16, 16);
  px(ctx, 0, 0, PAL.hedge, 16, 14);
  for (let i = 0; i < 10; i++) {
    const x = (i * 5 + variant * 3) % 14;
    const y = (i * 3 + variant) % 12;
    px(ctx, x, y, i % 2 ? PAL.leaf : PAL.leafHi, 3, 2);
  }
  px(ctx, 0, 14, PAL.ink, 16, 2);
  px(ctx, 1, 1, PAL.leafHi, 4, 1);
  return c;
}

function tileTree(): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 24);
  ellipseShadow(ctx, 8, 22, 6, 2, 0.4);
  px(ctx, 7, 14, PAL.woodDk, 3, 8);
  px(ctx, 8, 14, PAL.wood, 1, 8);
  px(ctx, 3, 6, PAL.ink, 10, 10);
  px(ctx, 4, 5, PAL.hedge, 8, 10);
  px(ctx, 2, 8, PAL.leaf, 12, 7);
  px(ctx, 5, 3, PAL.leaf, 6, 5);
  px(ctx, 4, 6, PAL.leafHi, 4, 3);
  px(ctx, 9, 8, PAL.leafHi, 3, 2);
  px(ctx, 6, 11, PAL.hedge, 5, 2);
  outlineOpaque(ctx, 16, 24);
  return c;
}

function tilePlanter(variant: number): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 16);
  ellipseShadow(ctx, 8, 14, 7, 2, 0.35);
  px(ctx, 1, 8, PAL.ink, 14, 7);
  px(ctx, 2, 9, PAL.fence, 12, 5);
  px(ctx, 2, 9, PAL.woodHi, 12, 1);
  px(ctx, 3, 11, PAL.fenceDk, 10, 1);
  px(ctx, 2, 5, PAL.hedge, 12, 5);
  px(ctx, 3, 4, PAL.leaf, 4, 3);
  px(ctx, 8, 3, PAL.leafHi, 5, 4);
  const bloom = variant % 2 === 0 ? PAL.flowerR : PAL.flowerY;
  px(ctx, 4, 4, bloom, 2, 2);
  px(ctx, 10, 5, variant % 2 === 0 ? PAL.flowerY : PAL.flowerR, 2, 2);
  px(ctx, 7, 3, PAL.cream, 1, 1);
  outlineOpaque(ctx, 16, 16);
  return c;
}

function tileFence(): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 16);
  px(ctx, 0, 10, PAL.slate, 16, 6);
  px(ctx, 1, 2, PAL.ink, 3, 13);
  px(ctx, 12, 2, PAL.ink, 3, 13);
  px(ctx, 2, 3, PAL.fence, 2, 11);
  px(ctx, 13, 3, PAL.fence, 2, 11);
  px(ctx, 2, 3, PAL.woodHi, 2, 1);
  px(ctx, 13, 3, PAL.woodHi, 2, 1);
  px(ctx, 1, 6, PAL.ink, 14, 3);
  px(ctx, 2, 7, PAL.fence, 12, 2);
  px(ctx, 2, 7, PAL.woodHi, 12, 1);
  px(ctx, 1, 11, PAL.ink, 14, 3);
  px(ctx, 2, 12, PAL.fence, 12, 2);
  return c;
}

function tileWater(frame: number): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 16);
  px(ctx, 0, 0, PAL.ink, 16, 16);
  px(ctx, 1, 1, "#1B4F72", 14, 14);
  px(ctx, 2, 2, "#2471A3", 12, 12);
  px(ctx, 3, 4 + (frame % 2), PAL.rain, 7, 1);
  px(ctx, 6, 9 - (frame % 2), "#7FDBDA", 6, 1);
  px(ctx, 2, 12, "#154360", 12, 2);
  px(ctx, 1, 1, PAL.leaf, 14, 1);
  return c;
}

function tileStall(variant: number): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 20);
  ellipseShadow(ctx, 8, 18, 7, 2, 0.35);
  px(ctx, 1, 8, PAL.ink, 14, 10);
  px(ctx, 2, 9, PAL.wood, 12, 8);
  px(ctx, 2, 9, PAL.woodHi, 12, 1);
  px(ctx, 3, 12, PAL.woodDk, 10, 1);
  const stripeA = variant % 2 === 0 ? PAL.crimson : PAL.teal;
  const stripeB = PAL.cream;
  for (let x = 0; x < 16; x += 4) {
    px(ctx, x, 2, x % 8 === 0 ? stripeA : stripeB, 4, 6);
  }
  px(ctx, 0, 7, PAL.ink, 16, 1);
  for (let x = 1; x < 16; x += 4) px(ctx, x, 8, stripeA, 2, 2);
  px(ctx, 4, 11, PAL.gold, 3, 3);
  px(ctx, 9, 11, PAL.amber, 3, 3);
  outlineOpaque(ctx, 16, 20);
  return c;
}

function tileCrate(hp: number): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 16);
  ellipseShadow(ctx, 8, 14, 6, 2, 0.4);
  px(ctx, 2, 3, PAL.ink, 12, 11);
  px(ctx, 3, 4, hp > 1 ? PAL.wood : PAL.woodDk, 10, 9);
  px(ctx, 3, 4, PAL.woodHi, 10, 1);
  px(ctx, 3, 8, PAL.woodDk, 10, 1);
  px(ctx, 7, 4, PAL.woodDk, 1, 9);
  px(ctx, 4, 5, PAL.woodHi, 2, 1);
  if (hp <= 1) {
    px(ctx, 5, 6, PAL.ink, 3, 1);
    px(ctx, 9, 10, PAL.ink, 3, 1);
    px(ctx, 10, 6, PAL.woodDk, 2, 2);
  }
  outlineOpaque(ctx, 16, 16);
  return c;
}

function tilePad(variant: number): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 16);
  px(ctx, 0, 0, PAL.brickDk, 16, 16);
  px(ctx, 1, 1, PAL.brickHi, 14, 14);
  px(ctx, 2, 2, "#C9845A", 12, 12);
  px(ctx, 3, 3, PAL.gold, 10, 1);
  px(ctx, 3, 12, PAL.gold, 10, 1);
  px(ctx, 3, 3, PAL.gold, 1, 10);
  px(ctx, 12, 3, PAL.gold, 1, 10);
  if (variant % 2 === 0) {
    px(ctx, 6, 7, PAL.gold, 4, 1);
    px(ctx, 7, 6, PAL.gold, 2, 3);
  } else {
    px(ctx, 5, 6, "#FFE08A", 6, 4);
    px(ctx, 7, 7, PAL.amber, 2, 2);
  }
  px(ctx, 1, 1, "#E8C36A", 2, 2);
  px(ctx, 13, 1, "#E8C36A", 2, 2);
  px(ctx, 1, 13, "#E8C36A", 2, 2);
  px(ctx, 13, 13, "#E8C36A", 2, 2);
  return c;
}

function tileGate(open: boolean): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 16);
  px(ctx, 0, 0, PAL.brick, 16, 16);
  px(ctx, 0, 0, PAL.brickHi, 16, 1);
  if (!open) {
    px(ctx, 1, 1, PAL.ink, 14, 14);
    px(ctx, 2, 2, PAL.fence, 12, 12);
    px(ctx, 3, 3, PAL.woodHi, 2, 10);
    px(ctx, 7, 3, PAL.woodHi, 2, 10);
    px(ctx, 11, 3, PAL.woodHi, 2, 10);
    px(ctx, 2, 6, PAL.gold, 12, 1);
    px(ctx, 2, 10, PAL.gold, 12, 1);
  } else {
    px(ctx, 1, 1, PAL.brickHi, 14, 14);
    px(ctx, 2, 2, PAL.gold, 2, 2);
    px(ctx, 12, 2, PAL.gold, 2, 2);
  }
  return c;
}

function tileReady(): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 16);
  px(ctx, 0, 0, PAL.brick, 16, 16);
  px(ctx, 2, 2, PAL.tealDk, 12, 12);
  px(ctx, 3, 3, PAL.teal, 10, 10);
  px(ctx, 5, 5, PAL.tealHi, 6, 6);
  px(ctx, 7, 7, PAL.cream, 2, 2);
  return c;
}

function tileDepot(): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 16);
  px(ctx, 0, 0, PAL.woodDk, 16, 16);
  px(ctx, 1, 1, PAL.wood, 14, 14);
  px(ctx, 1, 1, PAL.woodHi, 14, 1);
  px(ctx, 2, 4, PAL.cobaltDk, 12, 3);
  px(ctx, 3, 9, PAL.gold, 4, 4);
  px(ctx, 9, 9, PAL.amber, 4, 4);
  px(ctx, 4, 10, PAL.cream, 2, 2);
  return c;
}

function tileTruck(): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 16);
  px(ctx, 0, 10, PAL.slate, 16, 6);
  px(ctx, 1, 4, PAL.ink, 14, 9);
  px(ctx, 2, 5, PAL.vex, 12, 7);
  px(ctx, 3, 6, PAL.crimson, 7, 4);
  px(ctx, 11, 7, PAL.gold, 2, 2);
  px(ctx, 3, 12, PAL.black, 3, 3);
  px(ctx, 10, 12, PAL.black, 3, 3);
  px(ctx, 4, 13, PAL.steel, 1, 1);
  px(ctx, 11, 13, PAL.steel, 1, 1);
  return c;
}

function tileLoan(): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 18);
  ellipseShadow(ctx, 8, 16, 7, 2, 0.35);
  px(ctx, 1, 6, PAL.ink, 14, 10);
  px(ctx, 2, 7, "#4A1830", 12, 8);
  px(ctx, 1, 3, PAL.crimson, 14, 4);
  px(ctx, 2, 4, PAL.gold, 12, 2);
  px(ctx, 5, 9, PAL.gold, 6, 5);
  px(ctx, 7, 10, PAL.ink, 2, 3);
  outlineOpaque(ctx, 16, 18);
  return c;
}

function tileVexFloor(): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 16);
  px(ctx, 0, 0, PAL.ink, 16, 16);
  px(ctx, 1, 1, "#2A1020", 14, 14);
  px(ctx, 1, 1, PAL.crimson, 14, 2);
  px(ctx, 2, 6, PAL.gold, 12, 1);
  px(ctx, 3, 9, PAL.vex, 10, 4);
  return c;
}

function tileCounter(): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 16);
  px(ctx, 0, 0, PAL.brickHi, 16, 16);
  px(ctx, 0, 5, PAL.ink, 16, 10);
  px(ctx, 1, 6, PAL.wood, 14, 8);
  px(ctx, 1, 6, PAL.woodHi, 14, 1);
  px(ctx, 2, 3, PAL.teal, 12, 3);
  px(ctx, 3, 4, PAL.cream, 10, 1);
  return c;
}

function tilePallet(): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 16);
  ellipseShadow(ctx, 8, 14, 6, 2, 0.35);
  px(ctx, 1, 9, PAL.ink, 14, 5);
  px(ctx, 2, 10, PAL.woodDk, 12, 3);
  px(ctx, 2, 10, PAL.wood, 3, 3);
  px(ctx, 7, 10, PAL.wood, 3, 3);
  px(ctx, 12, 10, PAL.wood, 2, 3);
  px(ctx, 3, 5, PAL.wood, 10, 5);
  px(ctx, 3, 5, PAL.woodHi, 10, 1);
  px(ctx, 4, 7, PAL.amber, 8, 1);
  outlineOpaque(ctx, 16, 16);
  return c;
}

function tileBarrel(): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 16);
  ellipseShadow(ctx, 8, 14, 5, 2, 0.4);
  px(ctx, 4, 3, PAL.ink, 8, 11);
  px(ctx, 5, 4, PAL.steelDk, 6, 9);
  px(ctx, 5, 4, PAL.steelHi, 6, 1);
  px(ctx, 5, 7, PAL.steel, 6, 1);
  px(ctx, 5, 10, PAL.steel, 6, 1);
  px(ctx, 6, 5, PAL.steelHi, 1, 7);
  outlineOpaque(ctx, 16, 16);
  return c;
}

function tileLamp(): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 28);
  ellipseShadow(ctx, 8, 26, 5, 2, 0.4);
  px(ctx, 7, 10, PAL.ink, 3, 16);
  px(ctx, 8, 10, PAL.steel, 1, 16);
  px(ctx, 5, 24, PAL.steelDk, 7, 2);
  px(ctx, 4, 4, PAL.ink, 8, 8);
  px(ctx, 5, 5, PAL.gold, 6, 6);
  px(ctx, 6, 6, PAL.cream, 4, 3);
  px(ctx, 7, 2, PAL.amber, 2, 3);
  outlineOpaque(ctx, 16, 28);
  return c;
}

function glowCanvas(): HTMLCanvasElement {
  const { c, ctx } = canvas(48, 48);
  const g = ctx.createRadialGradient(24, 24, 2, 24, 24, 23);
  g.addColorStop(0, "rgba(255,183,3,0.55)");
  g.addColorStop(0.35, "rgba(251,133,0,0.22)");
  g.addColorStop(1, "rgba(255,183,3,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 48, 48);
  return c;
}

function stringLights(): HTMLCanvasElement {
  const { c, ctx } = canvas(96, 14);
  px(ctx, 0, 3, PAL.ink, 96, 1);
  px(ctx, 0, 2, PAL.woodDk, 96, 1);
  const bulbs = [PAL.crimson, PAL.gold, PAL.visor, PAL.gold, PAL.crimson, PAL.teal];
  for (let i = 0; i < 12; i++) {
    const x = 4 + i * 8;
    px(ctx, x, 4, PAL.ink, 3, 5);
    px(ctx, x + 1, 5, bulbs[i % bulbs.length], 1, 3);
    px(ctx, x + 1, 5, PAL.cream, 1, 1);
  }
  return c;
}

function priceTag(label: string): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 24);
  px(ctx, 7, 10, PAL.ink, 3, 13);
  px(ctx, 8, 10, PAL.wood, 1, 13);
  px(ctx, 2, 2, PAL.ink, 12, 10);
  px(ctx, 3, 3, PAL.cream, 10, 8);
  px(ctx, 3, 3, PAL.gold, 10, 1);
  ctx.fillStyle = PAL.ink;
  ctx.font = "7px monospace";
  ctx.fillText(label, label.length > 2 ? 3 : 5, 10);
  outlineOpaque(ctx, 16, 24);
  return c;
}

function shadowCanvas(): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 8);
  ellipseShadow(ctx, 8, 4, 6, 2.4, 0.45);
  return c;
}

function steamCanvas(): HTMLCanvasElement {
  const { c, ctx } = canvas(6, 6);
  px(ctx, 2, 1, "rgba(247,241,225,0.85)", 2, 4);
  px(ctx, 1, 2, "rgba(247,241,225,0.55)", 4, 2);
  return c;
}

function drawRows(rows: string[], colors: Record<string, string>, bob = 0): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 24);
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y].padEnd(16, ".");
    for (let x = 0; x < 16; x++) {
      const ch = row[x];
      if (!ch || ch === ".") continue;
      const color = colors[ch];
      if (color) px(ctx, x, y + bob, color);
    }
  }
  outlineOpaque(ctx, 16, 24);
  return c;
}

function flipCanvas(src: HTMLCanvasElement): HTMLCanvasElement {
  const flipped = canvas(16, 24);
  flipped.ctx.translate(16, 0);
  flipped.ctx.scale(-1, 1);
  flipped.ctx.drawImage(src, 0, 0);
  return flipped.c;
}

const MAYA_PAL: Record<string, string> = {
  h: PAL.hair,
  H: PAL.hairHi,
  c: PAL.coral,
  s: PAL.skin,
  S: PAL.skinDk,
  e: PAL.ink,
  w: PAL.white,
  t: PAL.teal,
  T: PAL.tealDk,
  b: PAL.woodDk,
  g: PAL.gold,
  k: PAL.ink,
};

const DEV_PAL: Record<string, string> = {
  h: "#1C1A24",
  H: "#3A3648",
  s: PAL.skin4,
  S: PAL.skinDk,
  e: PAL.ink,
  v: PAL.visor,
  w: PAL.cream,
  c: PAL.cobalt,
  C: PAL.cobaltDk,
  g: PAL.gold,
  G: "#FFE08A",
  k: PAL.ink,
  n: "#243056",
};

const VEX_PAL: Record<string, string> = {
  h: PAL.blonde,
  H: "#FFE9A8",
  s: PAL.skinLt,
  S: PAL.skin,
  e: PAL.ink,
  r: PAL.crimson,
  R: PAL.vex,
  g: PAL.gold,
  k: PAL.ink,
  n: "#2A2030",
};

function mayaMap(dir: "down" | "up" | "left", frame: number, lift: boolean): string[] {
  const step = frame === 1 && !lift;
  if (lift) {
    return [
      "................",
      "......hhhh......",
      ".....hHhhhh.....",
      "....hhcccc hh...".replace(" ", ""),
      "....hssssssh....",
      "...kssessesk....",
      "....hssssssh....",
      ".....ssSSss.....",
      "....kwwwwwwk....",
      "...kttwwwwttk...",
      "..ksttwwwwttsk..",
      "...ktttbbtttk...",
      "....kttttttk....",
      "....kTT..TTk....",
      "....kTT..TTk....",
      "....kss..ssk....",
      "....kkk..kkk....",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
    ];
  }
  if (dir === "up") {
    return [
      "................",
      "......hhhh......",
      ".....hHhhhh.....",
      "....hhhhhhhh....",
      "....hhhhhhhh....",
      "....hhcccc hh...".replace(" ", ""),
      ".....hhhhhh.....",
      ".....kssssk.....",
      "....kttttttk....",
      "...kttTTTTttk...",
      "..ksttttttttsk..",
      "...ktttbbtttk...",
      "....kttttttk....",
      step ? "....kTTk.TTk...." : "....kTT..TTk....",
      step ? "....kss..ssk...." : "....kTT..TTk....",
      step ? "....kkk..kkk...." : "....kss..ssk....",
      step ? "................" : "....kkk..kkk....",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
    ];
  }
  if (dir === "left") {
    return [
      "................",
      ".....hhhh.......",
      "....hHhhhh......",
      "...hhccccc......",
      "...hsssssh......",
      "...hsesSsh......",
      "...hsssssh......",
      "....ssSSs.......",
      "....kwwwwk......",
      "...kttwwttk.....",
      "..ksttwwttk.....",
      "...ktttbbtk.....",
      "....kttttk......",
      step ? "....kTTkk......." : "....kT.Tk.......",
      step ? "...kss.sk......." : "....ks.sk.......",
      step ? "...kkk.kk......." : "....kk.kk.......",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
    ];
  }
  return [
    "................",
    "......hhhh......",
    ".....hHhhhh.....",
    "....hhcccc hh...".replace(" ", ""),
    "....hssssssh....",
    "....hsessesh....",
    "....hssssssh....",
    ".....ssSSss.....",
    "....kwwwwwwk....",
    "...kttwwwwttk...",
    step ? "..ksttwwwwttsk.." : "..ksttwwwwttsk..",
    "...ktttbbtttk...",
    "....kttttttk....",
    step ? "....kTTk.TTk...." : "....kTT..TTk....",
    step ? "...kss...ssk...." : "....kss..ssk....",
    step ? "...kkk...kkk...." : "....kkk..kkk....",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
  ];
}

function padRows(rows: string[]): string[] {
  return rows.map((r) => r.replace(/ /g, "").padEnd(16, ".").slice(0, 16));
}

function devMap(dir: "down" | "up" | "left", frame: number, lift: boolean): string[] {
  const step = frame === 1 && !lift;
  if (dir === "up") {
    return padRows([
      "................",
      ".....hhhhhh.....",
      "....hHhhhhhh....",
      "....hhhhhhhh....",
      "....hhhhhhhh....",
      ".....hhhhhh.....",
      ".....kssssk.....",
      "....kcccccck....",
      "...kccggggcck...",
      "..ksccggggccsk..",
      "...kccCCCCcck...",
      "....kcccccck....",
      step ? "....knn..nnk...." : "....kn....nk....",
      step ? "....kss..ssk...." : "....knn..nnk....",
      step ? "....kkk..kkk...." : "....kss..ssk....",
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
  if (dir === "left") {
    return padRows([
      "................",
      ".....hhhhh......",
      "....hHhhhh......",
      "....hhhhhh......",
      "....hssssh......",
      "....vvvvvv......",
      "....hssSsh......",
      ".....ssSs.......",
      "....kcccck......",
      "...kccggcck.....",
      "..ksccggcvvk....",
      "...kccCCcck.....",
      "....kcccck......",
      step ? "....knnk........" : "....kn.nk.......",
      step ? "...kss.sk......." : "....ks.sk.......",
      step ? "...kkk.kk......." : "....kk.kk.......",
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
  return padRows([
    "................",
    ".....hhhhhh.....",
    "....hHhhhhhh....",
    "....hhhhhhhh....",
    "....hssssssh....",
    "....vvvvvvvv....",
    "....hse..esh....",
    ".....ssSSss.....",
    "....kcccccck....",
    "...kccggggcck...",
    lift ? "..ksccggggccsk.." : "..ksccggggccsk..",
    "...kccvvvvcck...",
    "....kccCCcck....",
    step ? "....knn..nnk...." : "....kn....nk....",
    step ? "...kss...ssk...." : "....kss..ssk....",
    step ? "...kkk...kkk...." : "....kkk..kkk....",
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

function vexMap(frame: number): string[] {
  const step = frame === 1;
  return padRows([
    "................",
    ".....hhhhhh.....",
    "....hHhhhhhh....",
    "....hhhhhhhh....",
    "....hssssssh....",
    "....eeeeeeee....",
    "....hs....sh....",
    ".....ssSSss.....",
    "....krrrrrrk....",
    "...krgggggrrk...",
    "..ksrgrrrrgrsk..",
    "...krrggggrrk...",
    "....krrRRrrk....",
    step ? "....knn..nnk...." : "....kn....nk....",
    step ? "...kss...ssk...." : "....kss..ssk....",
    step ? "...kgg...ggk...." : "....kgg..ggk....",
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

interface Look {
  skin: string;
  skinDk: string;
  hair: string;
  hairHi: string;
  shirt: string;
  shirtDk: string;
  shirtHi: string;
  pants: string;
  shoe: string;
  accent: string;
  style: "maya" | "dev" | "vex" | "cust";
  hairStyle: "bun" | "fade" | "slick" | "short" | "long" | "cap";
  pack?: string;
  skinLtSafe?: () => string;
}

function drawPerson(
  look: Look,
  dir: "down" | "up" | "left" | "right",
  frame: number,
  pose: "walk" | "lift" = "walk",
): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 24);
  const bob = pose === "walk" && frame === 1 ? 1 : 0;
  const face = dir === "right" ? "left" : dir;
  const flip = dir === "right";

  const y = (n: number) => n + bob;
  const stride = frame === 1 ? 1 : 0;

  if (look.hairStyle === "bun") {
    px(ctx, 6, y(1), look.hair, 5, 3);
    px(ctx, 7, y(0), look.hairHi, 3, 2);
    px(ctx, 5, y(3), look.accent, 7, 1);
  } else if (look.hairStyle === "fade") {
    px(ctx, 5, y(1), look.hair, 6, 3);
    px(ctx, 6, y(0), look.hairHi, 4, 2);
    px(ctx, 4, y(3), look.hair, 2, 3);
    px(ctx, 10, y(3), look.hair, 2, 3);
  } else if (look.hairStyle === "slick") {
    px(ctx, 4, y(2), look.hair, 8, 3);
    px(ctx, 5, y(1), look.hairHi, 6, 2);
    px(ctx, 11, y(3), look.hair, 2, 2);
  } else if (look.hairStyle === "long") {
    px(ctx, 4, y(2), look.hair, 8, 4);
    px(ctx, 3, y(5), look.hair, 2, 6);
    px(ctx, 11, y(5), look.hair, 2, 6);
  } else if (look.hairStyle === "cap") {
    px(ctx, 4, y(2), look.accent, 8, 3);
    px(ctx, 3, y(4), look.accent, 10, 1);
    px(ctx, 5, y(1), look.hair, 6, 2);
  } else {
    px(ctx, 4, y(2), look.hair, 8, 3);
    px(ctx, 5, y(1), look.hairHi, 5, 2);
  }

  px(ctx, 5, y(4), look.skin, 6, 5);
  px(ctx, 5, y(8), look.skinDk, 6, 1);
  if (face === "down") {
    px(ctx, 6, y(6), PAL.ink, 1, 1);
    px(ctx, 9, y(6), PAL.ink, 1, 1);
    px(ctx, 6, y(5), look.skinLtSafe ? look.skinLtSafe() : PAL.skinLt, 1, 1);
    px(ctx, 7, y(8), look.skinDk, 2, 1);
    if (look.style === "dev") {
      px(ctx, 5, y(5), PAL.visor, 6, 2);
      px(ctx, 6, y(5), PAL.cream, 1, 1);
      px(ctx, 9, y(5), PAL.cream, 1, 1);
    }
    if (look.style === "vex") {
      px(ctx, 5, y(5), PAL.ink, 6, 2);
      px(ctx, 6, y(5), "#3A3A48", 2, 1);
      px(ctx, 9, y(5), "#3A3A48", 2, 1);
    }
  } else if (face === "left") {
    px(ctx, 5, y(6), PAL.ink, 1, 1);
    px(ctx, 4, y(5), look.skin, 1, 3);
    if (look.style === "dev") px(ctx, 4, y(5), PAL.visor, 4, 2);
    if (look.style === "vex") px(ctx, 4, y(5), PAL.ink, 4, 2);
  } else {
    px(ctx, 5, y(4), look.hair, 6, 4);
  }

  px(ctx, 7, y(9), look.skin, 2, 1);

  const armY = pose === "lift" ? y(8) : y(11) + (frame === 1 ? 1 : 0);
  const armLift = pose === "lift" ? -3 : 0;

  if (face === "left") {
    px(ctx, 6, y(10), look.shirt, 5, 6);
    px(ctx, 6, y(10), look.shirtHi, 5, 1);
    px(ctx, 4, armY + armLift, look.skin, 2, 4);
    px(ctx, 10, y(11), look.shirtDk, 2, 4);
    if (look.pack) px(ctx, 10, y(11), look.pack, 3, 5);
  } else {
    px(ctx, 4, y(10), look.shirt, 8, 6);
    px(ctx, 4, y(10), look.shirtHi, 8, 1);
    px(ctx, 3, armY + armLift, look.skin, 2, pose === "lift" ? 3 : 4);
    px(ctx, 11, armY + armLift + (pose === "lift" ? 0 : frame === 1 ? -1 : 1), look.skin, 2, pose === "lift" ? 3 : 4);
    if (look.style === "maya") {
      px(ctx, 6, y(10), PAL.white, 4, 3);
      px(ctx, 5, y(11), look.shirt, 2, 5);
      px(ctx, 9, y(11), look.shirt, 2, 5);
      px(ctx, 4, y(15), PAL.woodDk, 8, 1);
      px(ctx, 7, y(15), PAL.gold, 2, 1);
    }
    if (look.style === "dev") {
      px(ctx, 6, y(11), PAL.gold, 4, 4);
      px(ctx, 4, y(10), look.shirt, 2, 6);
      px(ctx, 10, y(10), look.shirt, 2, 6);
      px(ctx, 11, y(13), PAL.visor, 3, 4);
      px(ctx, 12, y(14), PAL.cream, 1, 2);
    }
    if (look.style === "vex") {
      px(ctx, 4, y(10), PAL.gold, 2, 6);
      px(ctx, 10, y(10), PAL.gold, 2, 6);
      px(ctx, 7, y(12), PAL.gold, 2, 1);
    }
    if (look.pack && face === "up") px(ctx, 5, y(11), look.pack, 6, 5);
  }

  px(ctx, 5, y(16), look.pants, 2, 4);
  px(ctx, 9, y(16), look.pants, 2, 4);
  if (stride && pose === "walk") {
    px(ctx, 4, y(18), look.pants, 2, 3);
    px(ctx, 10, y(17), look.pants, 2, 3);
  }
  px(ctx, 5, y(20), look.shoe, 2, 2);
  px(ctx, 9 + (stride && pose === "walk" ? 1 : 0), y(20), look.shoe, 2, 2);

  if (pose === "lift") {
    px(ctx, 4, y(6), look.skin, 2, 3);
    px(ctx, 10, y(6), look.skin, 2, 3);
    px(ctx, 5, y(4), look.skin, 6, 2);
  }

  outlineOpaque(ctx, 16, 24);
  if (flip) {
    const flipped = canvas(16, 24);
    flipped.ctx.translate(16, 0);
    flipped.ctx.scale(-1, 1);
    flipped.ctx.drawImage(c, 0, 0);
    return flipped.c;
  }
  return c;
}

function withSkin(look: Look): Look {
  return { ...look, skinLtSafe: () => (look.skin === PAL.skin3 ? PAL.skin2 : PAL.skinLt) };
}

const MAYA: Look = {
  skin: PAL.skin,
  skinDk: PAL.skinDk,
  hair: PAL.hair,
  hairHi: PAL.hairHi,
  shirt: PAL.teal,
  shirtDk: PAL.tealDk,
  shirtHi: PAL.tealHi,
  pants: PAL.tealDk,
  shoe: PAL.ink,
  accent: PAL.coral,
  style: "maya",
  hairStyle: "bun",
};

const DEV: Look = {
  skin: PAL.skin4,
  skinDk: PAL.skinDk,
  hair: "#1C1A24",
  hairHi: "#3A3648",
  shirt: PAL.cobalt,
  shirtDk: PAL.cobaltDk,
  shirtHi: PAL.cobaltHi,
  pants: "#243056",
  shoe: PAL.ink,
  accent: PAL.visor,
  style: "dev",
  hairStyle: "fade",
};

const VEX: Look = {
  skin: PAL.skinLt,
  skinDk: PAL.skin,
  hair: PAL.blonde,
  hairHi: "#FFE9A8",
  shirt: PAL.crimson,
  shirtDk: PAL.vex,
  shirtHi: "#FF6B81",
  pants: "#2A2030",
  shoe: PAL.gold,
  accent: PAL.gold,
  style: "vex",
  hairStyle: "slick",
};

const CUSTOMERS: Look[] = [
  {
    skin: PAL.skin,
    skinDk: PAL.skinDk,
    hair: PAL.hair,
    hairHi: PAL.hairHi,
    shirt: PAL.amber,
    shirtDk: "#C45E00",
    shirtHi: "#FFB347",
    pants: "#3A3354",
    shoe: PAL.ink,
    accent: PAL.crimson,
    style: "cust",
    hairStyle: "short",
    pack: PAL.wood,
  },
  {
    skin: PAL.skin2,
    skinDk: PAL.skin3,
    hair: "#1A1210",
    hairHi: "#3A2A22",
    shirt: PAL.teal,
    shirtDk: PAL.tealDk,
    shirtHi: PAL.tealHi,
    pants: "#2C354D",
    shoe: PAL.ink,
    accent: PAL.gold,
    style: "cust",
    hairStyle: "long",
    pack: PAL.cobaltDk,
  },
  {
    skin: PAL.skin4,
    skinDk: PAL.skinDk,
    hair: "#4A3728",
    hairHi: "#6B4E38",
    shirt: PAL.cobalt,
    shirtDk: PAL.cobaltDk,
    shirtHi: PAL.cobaltHi,
    pants: PAL.slate,
    shoe: PAL.ink,
    accent: PAL.cream,
    style: "cust",
    hairStyle: "cap",
    pack: PAL.crimson,
  },
  {
    skin: PAL.skin3,
    skinDk: "#6B3E1A",
    hair: "#120C0A",
    hairHi: "#2A1C16",
    shirt: PAL.crimson,
    shirtDk: PAL.vex,
    shirtHi: "#FF6B81",
    pants: "#3A2030",
    shoe: PAL.ink,
    accent: PAL.flowerY,
    style: "cust",
    hairStyle: "bun",
    pack: PAL.tealDk,
  },
];

function drawPersonSafe(
  look: Look,
  dir: "down" | "up" | "left" | "right",
  frame: number,
  pose: "walk" | "lift" = "walk",
): HTMLCanvasElement {
  const bob = pose === "walk" && frame === 1 ? 1 : 0;
  const face = dir === "right" ? "left" : dir;
  if (look.style === "maya") {
    const src = drawRows(padRows(mayaMap(face, frame, pose === "lift")), MAYA_PAL, bob);
    return dir === "right" ? flipCanvas(src) : src;
  }
  if (look.style === "dev") {
    const src = drawRows(padRows(devMap(face, frame, pose === "lift")), DEV_PAL, bob);
    return dir === "right" ? flipCanvas(src) : src;
  }
  if (look.style === "vex") {
    return drawRows(vexMap(frame), VEX_PAL, bob);
  }
  return drawPerson(withSkin(look), dir, frame, pose);
}

function boothCanvas(frame: string, power: string, open: boolean, neon: boolean, stock: boolean): HTMLCanvasElement {
  const { c, ctx } = canvas(80, 64);
  ellipseShadow(ctx, 40, 60, 30, 4, 0.4);

  px(ctx, 10, 50, PAL.ink, 8, 8);
  px(ctx, 62, 50, PAL.ink, 8, 8);
  px(ctx, 12, 52, PAL.steelDk, 4, 4);
  px(ctx, 64, 52, PAL.steelDk, 4, 4);
  px(ctx, 13, 53, PAL.steelHi, 2, 2);
  px(ctx, 65, 53, PAL.steelHi, 2, 2);

  const body = frame === "alloy" ? PAL.steel : frame === "scrap" ? PAL.wood : PAL.woodDk;
  const bodyHi = frame === "alloy" ? PAL.steelHi : PAL.woodHi;
  px(ctx, 8, 28, PAL.ink, 64, 26);
  px(ctx, 10, 30, body, 60, 22);
  px(ctx, 10, 30, bodyHi, 60, 2);
  px(ctx, 10, 48, PAL.ink, 60, 2);
  px(ctx, 14, 34, PAL.night, 22, 14);
  px(ctx, 16, 36, power === "cryo" ? PAL.tealDk : power === "ice" ? "#3A6A88" : PAL.slate, 18, 10);

  if (power === "ice" || power === "cryo") {
    px(ctx, 42, 32, PAL.ink, 24, 16);
    px(ctx, 43, 33, PAL.ice, 22, 14);
    px(ctx, 45, 35, PAL.cream, 6, 5);
    px(ctx, 53, 35, PAL.flowerR, 6, 5);
    px(ctx, 61, 35, PAL.teal, 4, 5);
    px(ctx, 45, 41, PAL.gold, 6, 4);
    px(ctx, 53, 41, PAL.cobalt, 6, 4);
  } else {
    px(ctx, 42, 34, PAL.steelDk, 22, 12);
    px(ctx, 44, 36, PAL.amber, 8, 8);
    px(ctx, 54, 36, PAL.crimson, 8, 8);
    px(ctx, 46, 38, PAL.gold, 4, 3);
  }

  if (stock) {
    px(ctx, 18, 38, PAL.flowerY, 4, 4);
    px(ctx, 24, 38, PAL.green, 4, 4);
    px(ctx, 18, 43, PAL.crimson, 4, 3);
  }

  if (open) {
    const awning = neon ? PAL.crimson : PAL.amber;
    for (let x = 6; x < 74; x += 8) {
      px(ctx, x, 12, x % 16 === 6 ? awning : PAL.cream, 8, 12);
    }
    px(ctx, 6, 23, PAL.ink, 68, 2);
    for (let x = 8; x < 74; x += 8) px(ctx, x, 24, awning, 4, 3);
    px(ctx, 18, 16, PAL.ink, 44, 6);
    px(ctx, 20, 17, neon ? PAL.gold : PAL.cream, 40, 4);
    ctx.fillStyle = PAL.ink;
    ctx.font = "6px monospace";
    ctx.fillText(neon ? "GRIDLOCK" : "OPEN", 28, 21);
  } else {
    px(ctx, 12, 18, PAL.woodDk, 56, 10);
    px(ctx, 14, 20, PAL.wood, 52, 6);
  }

  if (neon) {
    px(ctx, 22, 6, PAL.crimson, 36, 6);
    px(ctx, 24, 7, PAL.gold, 32, 4);
    ctx.fillStyle = PAL.ink;
    ctx.font = "6px monospace";
    ctx.fillText("NEON", 32, 11);
  }

  outlineOpaque(ctx, 80, 64);
  return c;
}

function vexTruckCanvas(): HTMLCanvasElement {
  const { c, ctx } = canvas(64, 40);
  ellipseShadow(ctx, 32, 37, 26, 3, 0.4);
  px(ctx, 8, 28, PAL.ink, 10, 8);
  px(ctx, 46, 28, PAL.ink, 10, 8);
  px(ctx, 10, 30, PAL.steelDk, 6, 5);
  px(ctx, 48, 30, PAL.steelDk, 6, 5);
  px(ctx, 12, 32, PAL.steelHi, 2, 2);
  px(ctx, 50, 32, PAL.steelHi, 2, 2);
  px(ctx, 4, 12, PAL.ink, 56, 20);
  px(ctx, 6, 14, PAL.steel, 52, 16);
  px(ctx, 6, 14, PAL.steelHi, 52, 2);
  px(ctx, 8, 18, PAL.crimson, 20, 8);
  px(ctx, 32, 16, PAL.night, 18, 12);
  px(ctx, 34, 18, PAL.gold, 14, 3);
  px(ctx, 36, 22, PAL.cream, 10, 4);
  for (let x = 4; x < 60; x += 8) px(ctx, x, 6, x % 16 === 4 ? PAL.crimson : PAL.gold, 8, 7);
  px(ctx, 4, 12, PAL.ink, 56, 1);
  px(ctx, 18, 2, PAL.crimson, 28, 5);
  px(ctx, 20, 3, PAL.gold, 24, 3);
  ctx.fillStyle = PAL.ink;
  ctx.font = "6px monospace";
  ctx.fillText("VEX", 28, 6);
  px(ctx, 50, 20, PAL.woodDk, 8, 10);
  px(ctx, 51, 21, PAL.creamDk, 6, 8);
  outlineOpaque(ctx, 64, 40);
  return c;
}

function depotBuilding(): HTMLCanvasElement {
  const { c, ctx } = canvas(96, 48);
  ellipseShadow(ctx, 48, 45, 40, 3, 0.3);
  px(ctx, 4, 16, PAL.ink, 88, 28);
  px(ctx, 6, 18, PAL.wood, 84, 24);
  px(ctx, 6, 18, PAL.woodHi, 84, 2);
  px(ctx, 10, 24, PAL.cobaltDk, 20, 14);
  px(ctx, 12, 26, PAL.cobalt, 16, 10);
  px(ctx, 38, 22, PAL.night, 22, 18);
  px(ctx, 66, 24, PAL.gold, 18, 12);
  px(ctx, 70, 27, PAL.cream, 10, 6);
  for (let x = 2; x < 94; x += 8) px(ctx, x, 6, x % 16 === 2 ? PAL.cobalt : PAL.cream, 8, 12);
  px(ctx, 2, 17, PAL.ink, 92, 2);
  for (let x = 4; x < 92; x += 8) px(ctx, x, 18, PAL.cobalt, 4, 3);
  px(ctx, 28, 2, PAL.gold, 40, 6);
  ctx.fillStyle = PAL.ink;
  ctx.font = "6px monospace";
  ctx.fillText("DEPOT", 38, 7);
  outlineOpaque(ctx, 96, 48);
  return c;
}

function itemCanvas(kind: string): HTMLCanvasElement {
  const { c, ctx } = canvas(16, 16);
  ellipseShadow(ctx, 8, 14, 5, 1.6, 0.3);
  if (kind === "scrap") {
    px(ctx, 2, 7, PAL.wood, 12, 6);
    px(ctx, 3, 4, PAL.woodDk, 10, 4);
    px(ctx, 4, 5, PAL.woodHi, 8, 1);
  } else if (kind === "alloy") {
    px(ctx, 2, 3, PAL.steelDk, 12, 11);
    px(ctx, 3, 4, PAL.steel, 10, 9);
    px(ctx, 4, 6, PAL.cobalt, 8, 3);
    px(ctx, 3, 4, PAL.steelHi, 10, 1);
  } else if (kind === "ice") {
    px(ctx, 2, 4, "#7FB3D5", 12, 10);
    px(ctx, 3, 5, PAL.ice, 10, 8);
    px(ctx, 5, 6, PAL.cream, 3, 2);
  } else if (kind === "cryo") {
    px(ctx, 2, 3, PAL.tealDk, 12, 11);
    px(ctx, 3, 4, PAL.teal, 10, 9);
    px(ctx, 6, 6, PAL.cream, 4, 4);
    px(ctx, 7, 7, PAL.visor, 2, 2);
  } else if (kind === "neon") {
    px(ctx, 2, 4, PAL.crimson, 12, 8);
    px(ctx, 4, 6, PAL.gold, 8, 4);
  } else if (kind === "turbo") {
    px(ctx, 2, 5, PAL.amber, 12, 8);
    px(ctx, 4, 7, PAL.gold, 8, 3);
    px(ctx, 6, 3, PAL.steel, 4, 3);
  } else if (kind === "capacitor") {
    px(ctx, 4, 2, PAL.gold, 8, 12);
    px(ctx, 5, 3, PAL.cream, 6, 3);
    px(ctx, 6, 8, PAL.amber, 4, 4);
  } else {
    px(ctx, 2, 4, PAL.wood, 12, 10);
    px(ctx, 4, 7, PAL.green, 8, 4);
    px(ctx, 3, 5, PAL.woodHi, 10, 1);
  }
  outlineOpaque(ctx, 16, 16);
  return c;
}

function coinCanvas(): HTMLCanvasElement {
  const { c, ctx } = canvas(8, 8);
  px(ctx, 2, 1, PAL.ink, 4, 6);
  px(ctx, 1, 2, PAL.ink, 6, 4);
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
  px(ctx, 0, 0, "rgba(155,183,212,0.7)", 1, 6);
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

function wallCanvas(kind: "hedge" | "depot" | "vex" | "gatepost", variant: number): HTMLCanvasElement {
  if (kind === "hedge") return tileHedge(variant);
  const { c, ctx } = canvas(16, 16);
  if (kind === "depot") {
    px(ctx, 0, 0, PAL.woodDk, 16, 16);
    px(ctx, 1, 1, PAL.wood, 14, 14);
    px(ctx, 1, 1, PAL.woodHi, 14, 1);
    px(ctx, 2, 6, PAL.woodDk, 12, 1);
    px(ctx, 3, 3, PAL.gold, 2, 2);
    return c;
  }
  if (kind === "vex") {
    px(ctx, 0, 0, PAL.ink, 16, 16);
    px(ctx, 1, 1, "#2A1830", 14, 14);
    px(ctx, 1, 1, PAL.crimson, 14, 2);
    px(ctx, 2, 8, PAL.steelDk, 12, 2);
    px(ctx, 12, 4, PAL.gold, 2, 2);
    return c;
  }
  px(ctx, 0, 0, PAL.brickDk, 16, 16);
  px(ctx, 2, 0, PAL.fence, 12, 16);
  px(ctx, 3, 1, PAL.woodHi, 10, 2);
  px(ctx, 6, 4, PAL.gold, 4, 4);
  return c;
}

export function generateTextures(scene: Phaser.Scene): void {
  const add = (key: string, source: HTMLCanvasElement) => {
    if (scene.textures.exists(key)) scene.textures.remove(key);
    scene.textures.addCanvas(key, source);
  };

  add("tile_cobble_0", tileCobble(0));
  add("tile_cobble_1", tileCobble(1));
  add("tile_cobble_2", tileCobble(2));
  add("tile_brick_0", tileBrick(0));
  add("tile_brick_1", tileBrick(1));
  add("tile_hedge_0", tileHedge(0));
  add("tile_hedge_1", tileHedge(1));
  add("tile_wall_depot", wallCanvas("depot", 0));
  add("tile_wall_vex", wallCanvas("vex", 0));
  add("tile_wall_gate", wallCanvas("gatepost", 0));
  add("tile_tree", tileTree());
  add("tile_planter_0", tilePlanter(0));
  add("tile_planter_1", tilePlanter(1));
  add("tile_water_0", tileWater(0));
  add("tile_water_1", tileWater(1));
  add("tile_stall_0", tileStall(0));
  add("tile_stall_1", tileStall(1));
  add("tile_crate_2", tileCrate(2));
  add("tile_crate_1", tileCrate(1));
  add("tile_pad_0", tilePad(0));
  add("tile_pad_1", tilePad(1));
  add("tile_gate_0", tileGate(false));
  add("tile_gate_1", tileGate(true));
  add("tile_ready", tileReady());
  add("tile_depot", tileDepot());
  add("tile_truck", tileTruck());
  add("tile_loan", tileLoan());
  add("tile_vex", tileVexFloor());
  add("tile_fence", tileFence());
  add("tile_counter", tileCounter());
  add("tile_pallet", tilePallet());
  add("tile_scrap", tilePallet());
  add("tile_barrel", tileBarrel());
  add("prop_lamp", tileLamp());
  add("prop_tree", tileTree());
  add("glow_amber", glowCanvas());
  add("string_lights", stringLights());
  add("price_6", priceTag("$6"));
  add("price_12", priceTag("$12"));
  add("price_15", priceTag("$15"));
  add("shadow", shadowCanvas());
  add("steam", steamCanvas());
  add("depot_building", depotBuilding());
  add("vex_truck", vexTruckCanvas());

  const dirs = ["down", "up", "left", "right"] as const;
  for (const dir of dirs) {
    for (const frame of [0, 1]) {
      add(`maya_${dir}_${frame}`, drawPersonSafe(MAYA, dir, frame));
      add(`dev_${dir}_${frame}`, drawPersonSafe(DEV, dir, frame));
      add(`maya_${dir}_lift`, drawPersonSafe(MAYA, dir, 0, "lift"));
      add(`dev_${dir}_lift`, drawPersonSafe(DEV, dir, 0, "lift"));
    }
  }
  add("vex", drawPersonSafe(VEX, "down", 0));
  add("vex_1", drawPersonSafe(VEX, "down", 1));
  add("portrait_maya", drawPersonSafe(MAYA, "down", 0));
  add("portrait_dev", drawPersonSafe(DEV, "down", 0));
  add("portrait_vex", drawPersonSafe(VEX, "down", 0));

  for (let i = 0; i < CUSTOMERS.length; i++) {
    add(`cust_${i}_0`, drawPersonSafe(CUSTOMERS[i], "down", 0));
    add(`cust_${i}_1`, drawPersonSafe(CUSTOMERS[i], "down", 1));
    add(`cust_${i}_left_0`, drawPersonSafe(CUSTOMERS[i], "left", 0));
    add(`cust_${i}_left_1`, drawPersonSafe(CUSTOMERS[i], "left", 1));
    add(`cust_${i}_right_0`, drawPersonSafe(CUSTOMERS[i], "right", 0));
    add(`cust_${i}_right_1`, drawPersonSafe(CUSTOMERS[i], "right", 1));
  }

  const frames = ["none", "scrap", "alloy"];
  const powers = ["none", "ice", "cryo"];
  for (const f of frames) {
    for (const p of powers) {
      add(`booth_${f}_${p}_0_0`, boothCanvas(f, p, false, false, false));
      add(`booth_${f}_${p}_1_0`, boothCanvas(f, p, true, false, true));
      add(`booth_${f}_${p}_1_1`, boothCanvas(f, p, true, true, true));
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

export function floorKey(tx: number, ty: number): string {
  const plaza = ty >= 17 && ty <= 23 && tx >= 11 && tx <= 24;
  const avenue = tx >= 16 && tx <= 19 && ty >= 5 && ty <= 23;
  const variant = (tx + ty) % 2;
  if (plaza || avenue) return `tile_brick_${variant}`;
  return `tile_cobble_${(tx * 3 + ty) % 3}`;
}

export function wallKey(tx: number, ty: number): string {
  if (ty >= 1 && ty <= 4 && tx >= 13 && tx <= 22) return "tile_wall_depot";
  if (ty >= 8 && ty <= 16 && tx >= 27 && tx <= 34) return "tile_wall_vex";
  if (ty >= 24 && (tx === 14 || tx === 21)) return "tile_wall_gate";
  return `tile_hedge_${(tx + ty) % 2}`;
}

export function tileTexture(
  tile: number,
  gateOpen: boolean,
  waterFrame: number,
  crateHp = 2,
  tx = 0,
  ty = 0,
): string {
  switch (tile) {
    case Tile.WALL:
      return wallKey(tx, ty);
    case Tile.WATER:
      return waterFrame ? "tile_water_1" : "tile_water_0";
    case Tile.STALL:
      return `tile_stall_${(tx + ty) % 2}`;
    case Tile.CRATE:
      return crateHp <= 1 ? "tile_crate_1" : "tile_crate_2";
    case Tile.PAD:
      return `tile_pad_${(tx + ty) % 2}`;
    case Tile.GATE:
      return gateOpen ? "tile_gate_1" : "tile_gate_0";
    case Tile.PALLET:
    case Tile.SCRAP:
      return "tile_pallet";
    case Tile.DEPOT:
      return "tile_depot";
    case Tile.TRUCK:
      return "tile_truck";
    case Tile.READY:
      return "tile_ready";
    case Tile.LOAN:
      return "tile_loan";
    case Tile.VEX:
      return "tile_vex";
    case Tile.COUNTER:
      return "tile_counter";
    case Tile.FENCE:
      return "tile_fence";
    default:
      return floorKey(tx, ty);
  }
}

export interface DecorSpot {
  x: number;
  y: number;
  key: string;
  depth: number;
  glow?: boolean;
}

export function marketDecor(): DecorSpot[] {
  const spots: DecorSpot[] = [];
  const add = (tx: number, ty: number, key: string, depth: number, glow = false) => {
    spots.push({ x: tx * 16 + 8, y: ty * 16 + 8, key, depth, glow });
  };

  for (let tx = 2; tx < MAP_W - 2; tx += 4) {
    add(tx, 1, "prop_tree", 4);
    add(tx + 1, MAP_H - 2, "prop_tree", 4);
  }
  for (let ty = 3; ty < MAP_H - 3; ty += 5) {
    add(1, ty, "prop_tree", 4);
    add(MAP_W - 2, ty, "prop_tree", 4);
  }

  add(11, 17, "tile_planter_0", 3);
  add(24, 17, "tile_planter_1", 3);
  add(11, 23, "tile_planter_1", 3);
  add(24, 23, "tile_planter_0", 3);
  add(10, 8, "tile_planter_0", 3);
  add(25, 8, "tile_planter_1", 3);

  add(12, 16, "prop_lamp", 5, true);
  add(23, 16, "prop_lamp", 5, true);
  add(12, 23, "prop_lamp", 5, true);
  add(23, 23, "prop_lamp", 5, true);
  add(17, 6, "prop_lamp", 5, true);
  add(8, 13, "prop_lamp", 5, true);
  add(26, 13, "prop_lamp", 5, true);

  add(6, 9, "tile_barrel", 4);
  add(7, 14, "tile_barrel", 4);
  add(3, 11, "price_6", 6);
  add(16, 5, "price_15", 6);
  add(20, 5, "price_12", 6);

  return spots;
}

export function placeMarketDecor(scene: Phaser.Scene): void {
  for (const spot of marketDecor()) {
    const img = scene.add.image(spot.x, spot.y, spot.key).setDepth(spot.depth);
    if (spot.key === "prop_tree" || spot.key === "prop_lamp" || spot.key.startsWith("price_")) {
      img.setOrigin(0.5, 0.85);
    }
    if (spot.glow) {
      scene.add
        .image(spot.x, spot.y - 10, "glow_amber")
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0.7)
        .setDepth(2)
        .setScale(1.6);
    }
  }

  scene.add.image(17 * 16 + 8, 4 * 16, "depot_building").setDepth(5);
  scene.add.image(32 * 16, 14 * 16, "vex_truck").setDepth(6);
  scene.add
    .image(17 * 16 + 8, 19 * 16, "glow_amber")
    .setBlendMode(Phaser.BlendModes.ADD)
    .setAlpha(0.55)
    .setScale(2.2)
    .setDepth(2);
  scene.add
    .image(32 * 16, 12 * 16, "glow_amber")
    .setBlendMode(Phaser.BlendModes.ADD)
    .setAlpha(0.5)
    .setScale(1.8)
    .setDepth(2);

  for (const y of [16, 20]) {
    scene.add.image(14 * 16, y * 16, "string_lights").setDepth(7).setOrigin(0, 0.5);
    scene.add.image(20 * 16, y * 16, "string_lights").setDepth(7).setOrigin(0, 0.5);
  }
}

export function paintCastPortrait(target: HTMLCanvasElement, who: "maya" | "dev" | "vex", frame: number): void {
  const look = who === "maya" ? MAYA : who === "dev" ? DEV : VEX;
  const src = drawPersonSafe(look, "down", frame % 2);
  const ctx = target.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, target.width, target.height);
  const scale = Math.floor(Math.min(target.width / 16, target.height / 24));
  const dx = Math.floor((target.width - 16 * scale) / 2);
  const dy = Math.floor((target.height - 24 * scale) / 2);
  ctx.drawImage(src, dx, dy, 16 * scale, 24 * scale);
}
