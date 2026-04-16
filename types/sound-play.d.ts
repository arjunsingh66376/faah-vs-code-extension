declare module 'sound-play' {
  interface PlayOptions {
    timeout?: number;
    volume?: number;
  }
  export function play(filePath: string, options?: PlayOptions): Promise<void>;
}