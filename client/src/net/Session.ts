import type { GameSnapshot, PlayerInput, Role } from "@gridlock/shared";

export interface Session {
  readonly kind: "local" | "net";
  readonly code: string;
  readonly solo: boolean;
  readonly localRole: Role;
  snapshot(): GameSnapshot;
  send(role: Role, input: PlayerInput): void;
  playAgain(): void;
  leave(): void;
  onChange(cb: (snap: GameSnapshot) => void): void;
}

export function serverUrl(): string {
  return import.meta.env.VITE_SERVER_URL || "http://localhost:2567";
}
