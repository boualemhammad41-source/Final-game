import { OfflineLocalTransport, type LanMessage } from "./offlineTransport";

export type TransportMode = "offline" | "lan";

export interface LanInfo {
  ok: boolean;
  mode: TransportMode;
  ip?: string;
  port?: number;
  url?: string;
}

export async function fetchLanInfo(): Promise<LanInfo> {
  return {
    ok: true,
    mode: "offline",
  };
}

export class LanClientAdapter {
  private mode: TransportMode = "offline";
  private offline = new OfflineLocalTransport();
  private ws: WebSocket | null = null;
  private listeners = new Set<(msg: LanMessage) => void>();

  setMode(mode: TransportMode): void {
    this.mode = mode;
  }

  connect(url?: string): void {
    if (this.mode === "offline" || !url) {
      this.offline.connect();
      return;
    }

    try {
      this.ws = new WebSocket(url);
      this.ws.onopen = () => this.emit({ type: "connected", payload: { mode: "lan" } });
      this.ws.onclose = () => this.fallbackToOffline();
      this.ws.onerror = () => this.fallbackToOffline();
      this.ws.onmessage = (ev) => {
        try {
          this.emit(JSON.parse(String(ev.data)) as LanMessage);
        } catch {
          this.emit({ type: "raw", payload: ev.data });
        }
      };
    } catch {
      this.fallbackToOffline();
    }
  }

  send(type: string, payload?: unknown): void {
    const msg: LanMessage = { type, payload };
    if (this.mode === "offline" || !this.ws || this.ws.readyState !== WebSocket.OPEN) {
      this.offline.send(msg);
      return;
    }
    this.ws.send(JSON.stringify(msg));
  }

  onMessage(cb: (msg: LanMessage) => void): () => void {
    this.listeners.add(cb);
    const unsubOffline = this.offline.onMessage((m) => this.emit(m));
    return () => {
      this.listeners.delete(cb);
      unsubOffline();
    };
  }

  private fallbackToOffline(): void {
    this.mode = "offline";
    this.offline.connect();
  }

  private emit(msg: LanMessage): void {
    for (const cb of this.listeners) cb(msg);
  }
}

export class LanClient extends LanClientAdapter {}

export const lanClient = new LanClientAdapter();
