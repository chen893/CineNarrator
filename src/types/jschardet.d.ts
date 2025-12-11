declare module 'jschardet' {
  export interface DetectResult {
    encoding: string | null;
    confidence: number;
  }

  export function detect(buffer: Uint8Array | ArrayBuffer | string): DetectResult;
}

