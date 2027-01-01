import Phaser from "phaser";
import { BootScene } from "./scenes/BootScene";
import { LobbyScene } from "./scenes/LobbyScene";
import { MarketScene } from "./scenes/MarketScene";
import { ColyseusSession } from "./net/ColyseusSession";
import { LocalSession } from "./net/LocalSession";
import type { Session } from "./net/Session";
import { el, show } from "./ui/overlay";
import { unlockAudio } from "./audio/SoundFX";
import { paintCastPortrait } from "./gfx/PixelTextureFactory";
import "./styles.css";

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: "game",
  width: 960,
  height: 640,
  backgroundColor: "#2C354D",
  pixelArt: true,
  roundPixels: true,
  render: {
    sdfShapes: false,
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [BootScene, LobbyScene, MarketScene],
});

function startCastPortraits(): void {
  const portraits = Array.from(document.querySelectorAll<HTMLCanvasElement>("canvas.portrait"));
  if (!portraits.length) return;
  let frame = 0;
  const paint = () => {
    for (const canvas of portraits) {
      const who = canvas.dataset.role;
      if (who === "maya" || who === "dev" || who === "vex") paintCastPortrait(canvas, who, frame);
    }
    frame += 1;
  };
  paint();
  window.setInterval(paint, 280);
}

startCastPortraits();

let session: Session | null = null;

function startMatch(next: Session): void {
  session?.leave();
  session = next;
  show("lobby", false);
  show("hud", true);
  game.scene.stop("lobby");
  game.scene.start("market", { session: next });
}

async function bootReconnect(): Promise<void> {
  const resumed = await ColyseusSession.tryReconnect();
  if (resumed) startMatch(resumed);
}

window.addEventListener("pointerdown", () => unlockAudio(), { once: true });

el<HTMLButtonElement>("btn-create").onclick = async () => {
  unlockAudio();
  el("lobby-error").textContent = "Opening booth…";
  try {
    const created = await ColyseusSession.createBooth();
    el("lobby-error").textContent = `Booth code ${created.code} — share it with Dev`;
    startMatch(created);
  } catch (err) {
    el("lobby-error").textContent = err instanceof Error ? err.message : "Could not create booth";
  }
};

el<HTMLButtonElement>("btn-join").onclick = async () => {
  unlockAudio();
  const code = el<HTMLInputElement>("join-code").value.trim().toUpperCase();
  if (code.length !== 4) {
    el("lobby-error").textContent = "Enter the 4-letter booth code";
    return;
  }
  try {
    startMatch(await ColyseusSession.joinBooth(code));
  } catch (err) {
    el("lobby-error").textContent = err instanceof Error ? err.message : "Join failed";
  }
};

el<HTMLButtonElement>("btn-demo").onclick = () => {
  unlockAudio();
  startMatch(new LocalSession());
};

void bootReconnect();
