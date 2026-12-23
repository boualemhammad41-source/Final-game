import type {
  AIPersonality,
  CivId,
  CustomMapData,
  Difficulty,
  FactionId,
  LanInfoResponse,
  LanMode,
  LanRoomSummary,
  MapSize,
  MapType,
  MatchRules,
  Team,
} from './types';

export interface PvPStartPayload {
  seed: number;
  mapType: MapType;
  mapSize?: MapSize;
  gameMode: 'classic' | 'conquest';
  playerCiv: CivId;
  enemyCiv: CivId;
  allyCiv?: CivId;
  enemy2Civ?: CivId;
  lanMode: LanMode;
  aiDifficulty: Difficulty;
  aiPersonality?: AIPersonality;
  matchRules?: MatchRules;
  team: Team;
  faction: FactionId;
  customMap?: CustomMapData | null;
}

export interface LanCallbacks {
  onOpen?: () => void;
  onClose?: () => void;
  onRooms?: (rooms: LanRoomSummary[]) => void;
  onRoomJoined?: (room: LanRoomSummary, team: Team, faction: FactionId) => void;
  onRoomUpdate?: (room: LanRoomSummary) => void;
  onRoomLeft?: (reason?: string) => void;
  onMatchStart?: (payload: PvPStartPayload) => void;
  onState?: (state: any) => void;
  onError?: (ar: string, en: string) => void;
  onPing?: (ms: number) => void;
}

const CLIENT_ID_KEY = 'crown_bastion_lan_cid_v1';

function getOrCreateClientId(): string {
  try {
    const existing = localStorage.getItem(CLIENT_ID_KEY);
    if (existing && existing.length >= 6) return existing;
    const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(CLIENT_ID_KEY, id);
    return id;
  } catch {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

export async function fetchLanInfo(): Promise<LanInfoResponse | null> {
  try {
    const res = await fetch('/api/lan-info');
    if (!res.ok) return null;
    return (await res.json()) as LanInfoResponse;
  } catch {
    return null;
  }
}

export class LanClient {
  private ws: WebSocket | null = null;
  private clientId = getOrCreateClientId();
  private playerName = 'Commander';
  private callbacks: LanCallbacks = {};
  private pingInterval: ReturnType<typeof setInterval> | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private shouldStayConnected = false;

  public setCallbacks(cb: LanCallbacks) {
    this.callbacks = cb;
  }

  public setName(name: string) {
    this.playerName = name.trim() || 'Commander';
  }

  public isConnected(): boolean {
    return Boolean(this.ws && this.ws.readyState === WebSocket.OPEN);
  }

  public connect(name?: string) {
    if (name) this.setName(name);
    this.shouldStayConnected = true;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws`;
    try {
      const ws = new WebSocket(url);
      this.ws = ws;
      ws.onopen = () => {
        this.send({ type: 'hello', clientId: this.clientId, name: this.playerName });
        this.callbacks.onOpen?.();
        if (this.pingInterval) clearInterval(this.pingInterval);
        this.pingInterval = setInterval(() => {
          this.send({ type: 'ping', ts: Date.now() });
        }, 3000);
        this.send({ type: 'ping', ts: Date.now() });
      };
      ws.onmessage = (ev) => {
        let msg: any;
        try {
          msg = JSON.parse(String(ev.data));
        } catch {
          return;
        }
        if (!msg || typeof msg.type !== 'string') return;
        switch (msg.type) {
          case 'welcome':
          case 'lan_rooms':
            if (Array.isArray(msg.rooms)) this.callbacks.onRooms?.(msg.rooms);
            break;
          case 'room_joined':
            if (msg.room && (msg.team === 'player' || msg.team === 'enemy')) {
              const faction: FactionId =
                msg.faction === 'player' ||
                msg.faction === 'ally' ||
                msg.faction === 'enemy' ||
                msg.faction === 'enemy2'
                  ? msg.faction
                  : msg.team;
              this.callbacks.onRoomJoined?.(msg.room, msg.team, faction);
            }
            break;
          case 'room_update':
            if (msg.room) this.callbacks.onRoomUpdate?.(msg.room);
            break;
          case 'room_left':
            this.callbacks.onRoomLeft?.(msg.reason);
            break;
          case 'match_start':
            this.callbacks.onMatchStart?.(msg as PvPStartPayload);
            break;
          case 'state':
            if (msg.state) this.callbacks.onState?.(msg.state);
            break;
          case 'pong':
            if (typeof msg.ts === 'number') {
              this.callbacks.onPing?.(Math.max(1, Date.now() - msg.ts));
            }
            break;
          case 'error':
            this.callbacks.onError?.(
              msg.messageAr || 'خطأ في الاتصال بالشبكة',
              msg.messageEn || 'LAN connection error'
            );
            break;
        }
      };
      ws.onclose = () => {
        if (this.pingInterval) {
          clearInterval(this.pingInterval);
          this.pingInterval = null;
        }
        this.ws = null;
        this.callbacks.onClose?.();
        if (this.shouldStayConnected) {
          this.reconnectTimer = setTimeout(() => {
            if (this.shouldStayConnected) this.connect();
          }, 1500);
        }
      };
      ws.onerror = () => {
        // onclose handles cleanup/reconnect
      };
    } catch {
      this.callbacks.onClose?.();
    }
  }

  public disconnect() {
    this.shouldStayConnected = false;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
  }

  public send(payload: unknown) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    try {
      this.ws.send(JSON.stringify(payload));
    } catch {
      // ignore
    }
  }

  public sendCmd(cmd: Record<string, unknown>) {
    this.send({ type: 'cmd', cmd });
  }
}
