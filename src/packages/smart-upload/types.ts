export interface SmartUploadPreferences {
  on: boolean;
  offerHidden: boolean;
}
export interface SmartUploadStatus extends SmartUploadPreferences {
  state: "not_installed" | "downloading" | "installed";
  progress?: number;
  receivedBytes?: number;
  sizeBytes?: number;
  stopped?: boolean;
}
export interface RemoteBundle {
  url(path: string): string;
  chunkBytes?: number;
  sampleMs?: number;
}
export type BundleSource = {
  files: { path: string; size: number; sha256: string }[];
} & (
  | RemoteBundle
  | {
      open(path: string, signal: AbortSignal): Promise<ReadableStream<Uint8Array>>;
    }
);
