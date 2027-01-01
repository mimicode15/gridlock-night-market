import { zzfx, ZZFX } from "zzfx";
import { ZZFXM } from "@zzfx-studio/zzfxm";

type ZzfxFn = (...params: Array<number | undefined>) => unknown;

const playFx = zzfx as unknown as ZzfxFn;

let musicNode: AudioBufferSourceNode | null = null;
let musicOn = false;

export function unlockAudio(): void {
  const ctx = ZZFX.audioContext;
  if (ctx.state === "suspended") void ctx.resume();
}

export const SoundFX = {
  step(): void {
    playFx(0.08, 0.4, 90, 0, 0.02, 0.04, 3, 0.6);
  },
  swing(): void {
    playFx(0.25, 0.2, 180, 0, 0.04, 0.08, 2, 1.2, -8);
  },
  break(): void {
    playFx(0.4, 0.3, 140, 0.01, 0.08, 0.18, 3, 1.4, -12, undefined, undefined, undefined, undefined, 0.4);
  },
  lift(): void {
    playFx(0.3, 0, 420, 0.01, 0.05, 0.12, 1, 1.6, 4);
  },
  coin(): void {
    playFx(0.35, 0.05, 980, 0, 0.04, 0.12, 1, 1.8, undefined, undefined, 600, 0.04);
  },
  register(): void {
    playFx(0.4, 0, 640, 0.01, 0.06, 0.16, 0, 1.2, 2, undefined, 220, 0.03);
    playFx(0.25, 0, 880, 0.04, 0.04, 0.1, 1);
  },
  fanfare(): void {
    playFx(0.35, 0, 523, 0.01, 0.08, 0.1, 1);
    setTimeout(() => playFx(0.35, 0, 659, 0.01, 0.08, 0.1, 1), 90);
    setTimeout(() => playFx(0.35, 0, 784, 0.01, 0.1, 0.18, 1), 180);
    setTimeout(() => playFx(0.4, 0, 1046, 0.01, 0.16, 0.28, 1), 280);
  },
  weld(): void {
    playFx(0.22, 0.8, 240, 0, 0.05, 0.08, 4, 0.4, undefined, undefined, undefined, undefined, undefined, 1.2, 40);
  },
  alarm(): void {
    playFx(0.45, 0.05, 220, 0.02, 0.2, 0.3, 1, 0.8, 6, 0.2);
  },
  heartbeat(): void {
    playFx(0.4, 0, 70, 0.01, 0.04, 0.12, 2, 0.6);
  },
  neon(): void {
    playFx(0.08, 0.2, 1400, 0.2, 0.4, 0.6, 0, 0.2, undefined, undefined, undefined, undefined, undefined, undefined, undefined, 0.4);
  },
  deny(): void {
    playFx(0.3, 0, 160, 0, 0.08, 0.12, 2, 1, -4);
  },
  bell(): void {
    playFx(0.5, 0, 740, 0.01, 0.2, 0.5, 1, 1.4, undefined, undefined, undefined, 0.08);
  },
  victory(): void {
    playFx(0.4, 0, 392, 0.01, 0.1, 0.12, 1);
    setTimeout(() => playFx(0.4, 0, 523, 0.01, 0.1, 0.12, 1), 120);
    setTimeout(() => playFx(0.45, 0, 659, 0.01, 0.12, 0.16, 1), 240);
    setTimeout(() => playFx(0.5, 0, 784, 0.01, 0.3, 0.5, 1), 360);
  },
  lose(): void {
    playFx(0.4, 0, 220, 0.02, 0.2, 0.4, 1, 0.8, -6);
  },
};

export function startMusic(): void {
  if (musicOn) return;
  unlockAudio();
  const instruments = [
    [0.4, 0, 220, 0.02, 0.08, 0.12, 1, 1.2],
    [0.25, 0, 110, 0.01, 0.12, 0.18, 2, 0.8],
    [0.18, 0.1, 880, 0, 0.04, 0.08, 0, 1.6],
  ];
  const patterns = [
    [
      [0, 0, 12, 0, 15, 0, 12, 0, 17, 0, 15, 0, 12, 0, 10, 0],
      [1, 0, 12, 12, 0, 12, 12, 0, 12, 12, 0, 12, 12, 0, 12, 12],
      [2, 0, 0, 19, 0, 0, 22, 0, 0, 19, 0, 0, 17, 0, 15, 0],
    ],
  ];
  try {
    const built = ZZFXM.build(instruments, patterns, [0, 0, 0, 0], 108);
    musicNode = ZZFXM.play(built, 0.18, 1, 0, true);
    musicOn = true;
  } catch {
    musicOn = false;
  }
}

export function stopMusic(): void {
  try {
    musicNode?.stop();
  } catch {
    /* already stopped */
  }
  musicNode = null;
  musicOn = false;
}
