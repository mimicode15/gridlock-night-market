declare module "zzfx" {
  type ZzFxParams = Array<number | undefined>;
  export function zzfx(...params: ZzFxParams): AudioBufferSourceNode;
  export const ZZFX: {
    volume: number;
    sampleRate: number;
    audioContext: AudioContext;
    play(...params: ZzFxParams): AudioBufferSourceNode;
  };
}
