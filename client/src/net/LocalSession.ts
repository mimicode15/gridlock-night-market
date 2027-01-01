import {
  GameSim,
  TICK_DT,
  type GameSnapshot,
  type PlayerInput,
  type Role,
} from "@gridlock/shared";
import type { Session } from "./Session";

export class LocalSession implements Session {
  readonly kind = "local" as const;
  readonly solo = true;
  readonly localRole: Role = "maya";
  readonly code: string;
  private sim: GameSim;
  private listeners: Array<(snap: GameSnapshot) => void> = [];
  private timer: number;

  constructor(code = "DEMO") {
    this.code = code;
    this.sim = new GameSim(code, true);
    this.sim.addPlayer("maya", "maya");
    this.sim.addPlayer("dev", "dev");
    this.timer = window.setInterval(() => {
      this.sim.tick(TICK_DT);
      const snap = this.sim.snapshot();
      for (const cb of this.listeners) cb(snap);
    }, TICK_DT * 1000);
  }

  snapshot(): GameSnapshot {
    return this.sim.snapshot();
  }

  send(role: Role, input: PlayerInput): void {
    this.sim.setInput(role, input);
  }

  playAgain(): void {
    this.sim.playAgain();
  }

  leave(): void {
    window.clearInterval(this.timer);
  }

  onChange(cb: (snap: GameSnapshot) => void): void {
    this.listeners.push(cb);
  }
}
