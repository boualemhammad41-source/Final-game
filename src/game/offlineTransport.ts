export type LanMessage = {
  type: string;
  payload?: unknown;
};

type Listener = (msg: LanMessage) => void;

export class OfflineLocalTransport {
  private listeners = new Set<Listener>();
  private connected = false;

  connect(): void {
    this.connected = true;
    this.emit({ type: "connected", payload: { mode: "offline-local" } });
  }

  disconnect(): void {
    this.connected = false;
    this.emit({ type: "disconnected", payload: { mode: "offline-local" } });
  }

  isConnected(): boolean {
    return this.connected;
  }

  send(msg: LanMessage): void {
    if (!this.connected) return;
    // يعكس الرسالة محلياً لتشغيل الواجهة والمنطق دون سيرفر خارجي
    queueMicrotask(() => this.emit({ type: "echo", payload: msg }));
  }

  onMessage(cb: Listener): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  private emit(msg: LanMessage): void {
    for (const cb of this.listeners) cb(msg);
  }
}
