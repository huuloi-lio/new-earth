/**
 * Dịch vụ kết nối Tay cầm Điện thoại không dây (WebRTC qua PeerJS)
 * - Chạy trực tiếp trên cả AI Studio lẫn Vercel static hosting (không cần server riêng)
 * - Máy tính (PC) mở phòng bằng mã 4 số + QR code; Điện thoại (ĐT) quét mã hoặc nhập 4 số để làm tay cầm riêng
 * - Truyền lệnh di chuyển/hành động thời gian thực và đồng bộ ngược trạng thái HUD + rung phản hồi về ĐT
 */

import Peer, { type DataConnection } from 'peerjs';
import type { ScreenMode } from './types';

export type RemoteActionName =
  | 'action'
  | 'flare'
  | 'light'
  | 'eat'
  | 'pause'
  | 'craft_confirm';

export interface RemoteGameState {
  screen: ScreenMode;
  health: number;
  maxHealth: number;
  foodReserve: number;
  maxFoodReserve: number;
  flares: number;
  atmosphere: number;
  day: number;
  isNight: boolean;
  canAct: boolean;
  actionHint: string;
  lightsOn: boolean;
  lampOutageActive: boolean;
  frenzyActive: boolean;
  chased: boolean;
  lowHealth: boolean;
  questTitle: string;
  questDistance: number;
  jumpscareActive: boolean;
  pillarsSealed: number;
  craftingOpen: boolean;
  energy: number;
  lowEnergy: boolean;
}

export type RemoteMessage =
  | { type: 'ctrl:move'; x: number; y: number }
  | { type: 'ctrl:action'; name: RemoteActionName }
  | { type: 'ctrl:ping'; t: number }
  | { type: 'ctrl:pong'; t: number }
  | { type: 'game:state'; state: RemoteGameState }
  | { type: 'game:haptic'; pattern: number | number[] };

export type HostConnectionStatus = 'idle' | 'starting' | 'waiting' | 'connected' | 'error';
export type ClientConnectionStatus = 'idle' | 'connecting' | 'connected' | 'disconnected' | 'error';

const ROOM_CODE_STORAGE_KEY = 'new_earth_remote_code_v1';

const PEER_OPTIONS = {
  debug: 0,
  config: {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:global.stun.twilio.com:3478' },
    ],
  },
};

export function generateRoomCode(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export function getOrCreateRoomCode(): string {
  try {
    const saved = sessionStorage.getItem(ROOM_CODE_STORAGE_KEY);
    if (saved && /^\d{4}$/.test(saved)) return saved;
  } catch {
    // Bỏ qua nếu sessionStorage bị khóa
  }
  const fresh = generateRoomCode();
  try {
    sessionStorage.setItem(ROOM_CODE_STORAGE_KEY, fresh);
  } catch {
    // Bỏ qua
  }
  return fresh;
}

export function saveRoomCode(code: string): void {
  try {
    sessionStorage.setItem(ROOM_CODE_STORAGE_KEY, code);
  } catch {
    // Bỏ qua
  }
}

export function peerIdFromCode(code: string): string {
  return `newearth-signal-pad-v1-${code}`;
}

export function buildControllerUrl(code: string): string {
  if (typeof window === 'undefined') return `?controller=${code}`;
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('controller', code);
  return url.toString();
}

function isRemoteMessage(raw: unknown): raw is RemoteMessage {
  return Boolean(raw && typeof raw === 'object' && 'type' in raw);
}

/**
 * Cầu nối chạy trên Máy Tính (PC Host)
 */
export class HostRemoteBridge {
  private peer: Peer | null = null;
  private conn: DataConnection | null = null;
  private code = '';
  private destroyed = false;
  private lastStateSent = 0;

  private onStatus: (status: HostConnectionStatus, code: string, error?: string) => void;
  private onMove: (x: number, y: number) => void;
  private onAction: (name: RemoteActionName) => void;

  constructor(callbacks: {
    onStatus: (status: HostConnectionStatus, code: string, error?: string) => void;
    onMove: (x: number, y: number) => void;
    onAction: (name: RemoteActionName) => void;
  }) {
    this.onStatus = callbacks.onStatus;
    this.onMove = callbacks.onMove;
    this.onAction = callbacks.onAction;
  }

  public getCode(): string {
    return this.code;
  }

  public isConnected(): boolean {
    return Boolean(this.conn?.open);
  }

  public start(forceNewCode = false): void {
    this.cleanupPeer();
    this.destroyed = false;
    this.code = forceNewCode ? generateRoomCode() : getOrCreateRoomCode();
    saveRoomCode(this.code);
    this.onStatus('starting', this.code);

    const peer = new Peer(peerIdFromCode(this.code), PEER_OPTIONS);
    this.peer = peer;

    peer.on('open', () => {
      if (this.destroyed || this.peer !== peer) return;
      this.onStatus('waiting', this.code);
    });

    peer.on('connection', (conn) => {
      if (this.destroyed || this.peer !== peer) {
        conn.close();
        return;
      }
      // Nếu điện thoại cũ đang mở thì ngắt để nhận kết nối mới nhất
      if (this.conn && this.conn !== conn) {
        try {
          this.conn.close();
        } catch {
          // Bỏ qua
        }
      }
      this.conn = conn;

      conn.on('open', () => {
        if (this.destroyed || this.conn !== conn) return;
        this.onStatus('connected', this.code);
      });

      conn.on('data', (raw) => {
        if (this.destroyed || !isRemoteMessage(raw)) return;
        if (raw.type === 'ctrl:move') {
          const x = Math.max(-1, Math.min(1, Number(raw.x) || 0));
          const y = Math.max(-1, Math.min(1, Number(raw.y) || 0));
          this.onMove(x, y);
        } else if (raw.type === 'ctrl:action') {
          this.onAction(raw.name);
        } else if (raw.type === 'ctrl:ping') {
          this.sendRaw({ type: 'ctrl:pong', t: raw.t });
        }
      });

      const handleDrop = () => {
        if (this.conn === conn) {
          this.conn = null;
          this.onMove(0, 0);
          if (!this.destroyed) {
            this.onStatus('waiting', this.code);
          }
        }
      };

      conn.on('close', handleDrop);
      conn.on('error', handleDrop);
    });

    peer.on('error', (err) => {
      if (this.destroyed || this.peer !== peer) return;
      if (err.type === 'unavailable-id') {
        // Trùng mã 4 số -> tự đổi mã mới ngay
        this.start(true);
        return;
      }
      this.onStatus('error', this.code, 'Không kết nối được máy chủ ghép đôi. Kiểm tra mạng và thử lại.');
    });

    peer.on('disconnected', () => {
      if (this.destroyed || this.peer !== peer) return;
      try {
        peer.reconnect();
      } catch {
        this.onStatus('error', this.code, 'Mất tín hiệu ghép đôi.');
      }
    });
  }

  public disconnectPhone(): void {
    if (this.conn) {
      try {
        this.conn.close();
      } catch {
        // Bỏ qua
      }
      this.conn = null;
    }
    this.onMove(0, 0);
    if (this.peer && !this.destroyed) {
      this.onStatus('waiting', this.code);
    }
  }

  public sendGameState(state: RemoteGameState, force = false): void {
    if (!this.conn?.open) return;
    const now = performance.now();
    if (!force && now - this.lastStateSent < 85) return;
    this.lastStateSent = now;
    this.sendRaw({ type: 'game:state', state });
  }

  public sendHaptic(pattern: number | number[]): void {
    if (!this.conn?.open) return;
    this.sendRaw({ type: 'game:haptic', pattern });
  }

  private sendRaw(msg: RemoteMessage): void {
    if (!this.conn?.open) return;
    try {
      this.conn.send(msg);
    } catch {
      // Bỏ qua lỗi gửi tạm thời
    }
  }

  private cleanupPeer(): void {
    this.onMove(0, 0);
    if (this.conn) {
      try {
        this.conn.close();
      } catch {
        // Bỏ qua
      }
      this.conn = null;
    }
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch {
        // Bỏ qua
      }
      this.peer = null;
    }
  }

  public destroy(): void {
    this.destroyed = true;
    this.cleanupPeer();
    this.onStatus('idle', this.code);
  }
}

/**
 * Cầu nối chạy trên Điện Thoại (Phone Gamepad Client)
 */
export class ClientRemoteController {
  private peer: Peer | null = null;
  private conn: DataConnection | null = null;
  private destroyed = false;
  private pingTimer: number | null = null;
  private lastMoveSent = 0;

  private onStatus: (status: ClientConnectionStatus, error?: string) => void;
  private onState: (state: RemoteGameState) => void;
  private onHaptic: (pattern: number | number[]) => void;
  private onPing: (ms: number) => void;

  constructor(callbacks: {
    onStatus: (status: ClientConnectionStatus, error?: string) => void;
    onState: (state: RemoteGameState) => void;
    onHaptic: (pattern: number | number[]) => void;
    onPing: (ms: number) => void;
  }) {
    this.onStatus = callbacks.onStatus;
    this.onState = callbacks.onState;
    this.onHaptic = callbacks.onHaptic;
    this.onPing = callbacks.onPing;
  }

  public connect(rawCode: string): void {
    const code = rawCode.replace(/\D/g, '').slice(0, 4);
    if (code.length !== 4) {
      this.onStatus('error', 'Vui lòng nhập đủ mã 4 số hiển thị trên máy tính.');
      return;
    }

    this.cleanupPeer();
    this.destroyed = false;
    this.onStatus('connecting');

    const peer = new Peer(PEER_OPTIONS);
    this.peer = peer;

    peer.on('open', () => {
      if (this.destroyed || this.peer !== peer) return;
      const conn = peer.connect(peerIdFromCode(code), { reliable: true });
      this.conn = conn;

      conn.on('open', () => {
        if (this.destroyed || this.conn !== conn) return;
        this.onStatus('connected');
        this.startPingLoop();
      });

      conn.on('data', (raw) => {
        if (this.destroyed || !isRemoteMessage(raw)) return;
        if (raw.type === 'game:state') {
          this.onState(raw.state);
        } else if (raw.type === 'game:haptic') {
          this.onHaptic(raw.pattern);
        } else if (raw.type === 'ctrl:pong') {
          const rtt = Math.max(1, Math.round(performance.now() - raw.t));
          this.onPing(rtt);
        }
      });

      conn.on('close', () => {
        if (this.conn === conn) {
          this.stopPingLoop();
          this.conn = null;
          if (!this.destroyed) {
            this.onStatus('disconnected', 'Đã ngắt kết nối với máy tính.');
          }
        }
      });

      conn.on('error', () => {
        if (!this.destroyed) {
          this.onStatus('error', 'Không kết nối được tới máy tính. Kiểm tra mã 4 số.');
        }
      });
    });

    peer.on('error', (err) => {
      if (this.destroyed || this.peer !== peer) return;
      if (err.type === 'peer-unavailable') {
        this.onStatus('error', `Không tìm thấy máy tính với mã ${code}. Hãy mở mục "Tay cầm ĐT" trên máy tính trước!`);
        return;
      }
      this.onStatus('error', 'Lỗi kết nối mạng ghép đôi. Hãy thử lại.');
    });
  }

  public sendMove(x: number, y: number): void {
    if (!this.conn?.open) return;
    const isStop = Math.abs(x) < 0.01 && Math.abs(y) < 0.01;
    const now = performance.now();
    // Luôn gửi ngay khi dừng (0,0), còn khi kéo giữ giới hạn ~35Hz để mượt & nhẹ
    if (!isStop && now - this.lastMoveSent < 28) return;
    this.lastMoveSent = now;
    try {
      this.conn.send({
        type: 'ctrl:move',
        x: isStop ? 0 : Math.round(x * 100) / 100,
        y: isStop ? 0 : Math.round(y * 100) / 100,
      } satisfies RemoteMessage);
    } catch {
      // Bỏ qua lỗi gửi tạm thời
    }
  }

  public sendAction(name: RemoteActionName): void {
    if (!this.conn?.open) return;
    try {
      this.conn.send({ type: 'ctrl:action', name } satisfies RemoteMessage);
    } catch {
      // Bỏ qua
    }
  }

  private startPingLoop(): void {
    this.stopPingLoop();
    const doPing = () => {
      if (!this.conn?.open) return;
      try {
        this.conn.send({ type: 'ctrl:ping', t: performance.now() } satisfies RemoteMessage);
      } catch {
        // Bỏ qua
      }
    };
    doPing();
    this.pingTimer = window.setInterval(doPing, 2500);
  }

  private stopPingLoop(): void {
    if (this.pingTimer !== null) {
      window.clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private cleanupPeer(): void {
    this.stopPingLoop();
    if (this.conn) {
      try {
        this.conn.close();
      } catch {
        // Bỏ qua
      }
      this.conn = null;
    }
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch {
        // Bỏ qua
      }
      this.peer = null;
    }
  }

  public destroy(): void {
    this.destroyed = true;
    this.cleanupPeer();
    this.onStatus('idle');
  }
}
