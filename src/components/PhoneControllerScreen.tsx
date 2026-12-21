/**
 * Màn hình Tay Cầm Không Dây riêng trên Điện thoại (Phone Gamepad)
 * - Giao diện tối giản tuyệt đối: KHÔNG hiện máu, năng lượng, khí quyển, ngày hay nhiệm vụ
 * - Bố cục cụm nút hình vòng cung giống tay cầm MOBA trong ảnh mẫu:
 *   • Nút tròn lớn góc dưới phải: HÀNH ĐỘNG (đổi thành THOÁT khi đang mở Bàn chế tạo)
 *   • Vòng cung 3 nút tròn quanh góc trên-trái nút lớn:
 *     1 (dưới trái): ĂN · 2 (chéo trên trái): PHÁO · 3 (trên phải): TẠM DỪNG
 *   • Nút nhỏ CHẾ TẠO ở phía trên: chỉ hiện khi đang trong giao diện chế tạo, thoát ra tự ẩn
 *   • Đã xóa nút bật/tắt đèn theo yêu cầu
 */

import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Hammer,
  Maximize2,
  Pause,
  Smartphone,
  Star,
  Unplug,
  Utensils,
} from 'lucide-react';
import {
  ClientRemoteController,
  type ClientConnectionStatus,
  type RemoteActionName,
  type RemoteGameState,
} from '../game/remoteController';

type PadLayout = 'joystick' | 'dpad';

interface PhoneControllerScreenProps {
  initialCode?: string;
  onExit: () => void;
}

function vibrate(pattern: number | number[]) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Thiết bị không hỗ trợ rung
  }
}

export function PhoneControllerScreen({ initialCode = '', onExit }: PhoneControllerScreenProps) {
  const [code, setCode] = useState(initialCode.replace(/\D/g, '').slice(0, 4));
  const [status, setStatus] = useState<ClientConnectionStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [gameState, setGameState] = useState<RemoteGameState | null>(null);
  const [layout, setLayout] = useState<PadLayout>('joystick');
  const [hapticFlash, setHapticFlash] = useState(false);

  const clientRef = useRef<ClientRemoteController | null>(null);
  const autoConnectTried = useRef(false);

  // Floating joystick state
  const joyPointerId = useRef<number | null>(null);
  const joyOriginRef = useRef<{ x: number; y: number } | null>(null);
  const [joyActive, setJoyActive] = useState(false);
  const [joyOrigin, setJoyOrigin] = useState<{ x: number; y: number } | null>(null);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const [joyMag, setJoyMag] = useState(0);

  // D-Pad state
  const dpadPointerId = useRef<number | null>(null);
  const dpadRef = useRef<HTMLDivElement | null>(null);
  const [dpadDir, setDpadDir] = useState({ x: 0, y: 0 });

  const MAX_RADIUS = 54;
  const DEAD_ZONE = 0.09;

  useEffect(() => {
    const client = new ClientRemoteController({
      onStatus: (nextStatus, err) => {
        setStatus(nextStatus);
        setError(err || null);
        if (nextStatus === 'connected') {
          vibrate([30, 40, 30]);
        }
      },
      onState: (state) => {
        setGameState(state);
      },
      onHaptic: (pattern) => {
        vibrate(pattern);
        setHapticFlash(true);
        window.setTimeout(() => setHapticFlash(false), 240);
      },
      onPing: () => {
        // Giữ nhịp kết nối nền
      },
    });
    clientRef.current = client;

    // Nếu mở từ QR (?controller=XXXX) thì tự kết nối ngay
    const cleanInit = initialCode.replace(/\D/g, '').slice(0, 4);
    if (cleanInit.length === 4 && !autoConnectTried.current) {
      autoConnectTried.current = true;
      client.connect(cleanInit);
    }

    return () => {
      client.destroy();
      clientRef.current = null;
    };
  }, [initialCode]);

  // Giữ sáng màn hình điện thoại khi đang làm tay cầm
  useEffect(() => {
    if (status !== 'connected') return;
    let wakeLock: { release?: () => Promise<void> } | null = null;
    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<{ release?: () => Promise<void> }> };
    };
    if (nav.wakeLock?.request) {
      nav.wakeLock
        .request('screen')
        .then((lock) => {
          wakeLock = lock;
        })
        .catch(() => {
          // Bỏ qua nếu trình duyệt từ chối
        });
    }
    return () => {
      wakeLock?.release?.().catch(() => {
        // Bỏ qua
      });
    };
  }, [status]);

  const sendAction = (name: RemoteActionName, vibMs = 14) => {
    vibrate(vibMs);
    clientRef.current?.sendAction(name);
  };

  const toggleFullscreen = () => {
    try {
      const doc = document as Document & {
        webkitExitFullscreen?: () => Promise<void>;
        webkitFullscreenElement?: Element | null;
      };
      const el = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void>;
      };
      if (doc.fullscreenElement || doc.webkitFullscreenElement) {
        if (doc.exitFullscreen) void doc.exitFullscreen();
        else if (doc.webkitExitFullscreen) void doc.webkitExitFullscreen();
      } else {
        if (el.requestFullscreen) void el.requestFullscreen();
        else if (el.webkitRequestFullscreen) void el.webkitRequestFullscreen();
      }
    } catch {
      // Không hỗ trợ toàn màn hình
    }
  };

  // --- FLOATING JOYSTICK HANDLERS ---
  const handleJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== null) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    joyPointerId.current = e.pointerId;
    const origin = { x: e.clientX, y: e.clientY };
    joyOriginRef.current = origin;
    setJoyOrigin(origin);
    setJoyActive(true);
    setJoyKnob({ x: 0, y: 0 });
    setJoyMag(0);
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId || !joyOriginRef.current) return;
    e.preventDefault();
    const dx = e.clientX - joyOriginRef.current.x;
    const dy = e.clientY - joyOriginRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(MAX_RADIUS, dist);
    const ang = Math.atan2(dy, dx);
    const kx = Math.cos(ang) * clamped;
    const ky = Math.sin(ang) * clamped;
    const rawMag = clamped / MAX_RADIUS;
    setJoyKnob({ x: kx, y: ky });
    setJoyMag(rawMag);

    if (rawMag < DEAD_ZONE) {
      clientRef.current?.sendMove(0, 0);
    } else {
      const scaled = (rawMag - DEAD_ZONE) / (1 - DEAD_ZONE);
      clientRef.current?.sendMove(Math.cos(ang) * scaled, Math.sin(ang) * scaled);
    }
  };

  const handleJoyUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    e.preventDefault();
    joyPointerId.current = null;
    joyOriginRef.current = null;
    setJoyActive(false);
    setJoyOrigin(null);
    setJoyKnob({ x: 0, y: 0 });
    setJoyMag(0);
    clientRef.current?.sendMove(0, 0);
  };

  // --- 8-WAY D-PAD HANDLERS ---
  const applyDpadPoint = (clientX: number, clientY: number) => {
    const el = dpadRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = clientX - (rect.left + rect.width / 2);
    const dy = clientY - (rect.top + rect.height / 2);
    if (Math.hypot(dx, dy) < 16) {
      setDpadDir({ x: 0, y: 0 });
      clientRef.current?.sendMove(0, 0);
      return;
    }
    const ang = Math.atan2(dy, dx);
    const snapped = Math.round(ang / (Math.PI / 4)) * (Math.PI / 4);
    const sx = Math.round(Math.cos(snapped) * 100) / 100;
    const sy = Math.round(Math.sin(snapped) * 100) / 100;
    setDpadDir({ x: Math.sign(sx), y: Math.sign(sy) });
    clientRef.current?.sendMove(sx, sy);
  };

  const handleDpadDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dpadPointerId.current !== null) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    dpadPointerId.current = e.pointerId;
    vibrate(8);
    applyDpadPoint(e.clientX, e.clientY);
  };

  const handleDpadMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dpadPointerId.current !== e.pointerId) return;
    e.preventDefault();
    applyDpadPoint(e.clientX, e.clientY);
  };

  const handleDpadUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dpadPointerId.current !== e.pointerId) return;
    e.preventDefault();
    dpadPointerId.current = null;
    setDpadDir({ x: 0, y: 0 });
    clientRef.current?.sendMove(0, 0);
  };

  const handleConnect = (e?: React.FormEvent) => {
    e?.preventDefault();
    clientRef.current?.connect(code);
  };

  // --- MÀN HÌNH NHẬP MÃ KẾT NỐI ---
  if (status !== 'connected') {
    return (
      <div className="fixed inset-0 bg-[#05080d] text-slate-100 flex flex-col items-center justify-center p-6 overflow-y-auto">
        <div className="w-full max-w-sm bg-[#0c121c] border border-slate-700/80 rounded-2xl p-6 text-center shadow-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-mono-data text-amber-400 tracking-widest">
            <Smartphone className="w-4 h-4" />
            <span>TAY CẦM KHÔNG DÂY</span>
          </div>
          <h1 className="mt-2 font-display text-4xl font-bold tracking-wide text-slate-100">
            NEW EARTH
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Nhập mã 4 số hiển thị trong mục <span className="text-slate-200 font-semibold">Tay cầm ĐT</span> trên máy tính.
          </p>

          <form onSubmit={handleConnect} className="mt-6 space-y-4">
            <input
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="0000"
              className="w-full py-4 px-4 rounded-xl bg-slate-950 border-2 border-slate-700 focus:border-amber-400 outline-none text-center font-mono-data text-4xl font-bold tracking-[0.35em] text-amber-300"
            />

            {error && (
              <p className="text-xs text-red-300 bg-red-950/60 border border-red-700/60 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={status === 'connecting' || code.length !== 4}
              className="w-full py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-display text-2xl font-bold tracking-wider cursor-pointer"
            >
              {status === 'connecting' ? 'ĐANG KẾT NỐI...' : 'KẾT NỐI MÁY TÍNH'}
            </button>
          </form>

          <button
            type="button"
            onClick={onExit}
            className="mt-5 inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Về màn hình game</span>
          </button>
        </div>

        <div className="fixed bottom-2.5 left-1/2 -translate-x-1/2 z-[60] pointer-events-none select-none text-[11px] font-medium tracking-wide text-slate-200/75 whitespace-nowrap">
          nguyễn phạm hữu lợi
        </div>
      </div>
    );
  }

  // --- MÀN HÌNH TAY CẦM TỐI GIẢN: CHỈ CÓ NÚT ĐIỀU KHIỂN ---
  const inCrafting = Boolean(gameState?.craftingOpen);
  const canAct = Boolean(gameState?.canAct);

  return (
    <div
      className={`fixed inset-0 bg-[#05080d] text-slate-100 overflow-hidden select-none touch-none ${
        hapticFlash ? 'ring-8 ring-inset ring-red-500/70' : ''
      }`}
    >
      {/* Nút tiện ích tối giản ở góc trên phải (không hiện bất kỳ chỉ số game nào) */}
      <div
        className="fixed top-2 right-2.5 z-30 flex items-center gap-1.5"
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
      >
        <button
          type="button"
          onClick={() => {
            clientRef.current?.sendMove(0, 0);
            setLayout((m) => (m === 'joystick' ? 'dpad' : 'joystick'));
          }}
          className="px-2.5 py-1 rounded-lg bg-slate-900/90 border border-slate-700 text-[11px] font-semibold text-amber-300 cursor-pointer"
        >
          {layout === 'joystick' ? 'Cần gạt' : 'Mũi tên'}
        </button>
        <button
          type="button"
          onClick={toggleFullscreen}
          className="p-1.5 rounded-lg bg-slate-900/90 border border-slate-700 text-slate-200 cursor-pointer"
          aria-label="Toàn màn hình"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => {
            clientRef.current?.sendMove(0, 0);
            clientRef.current?.destroy();
            setStatus('idle');
          }}
          className="p-1.5 rounded-lg bg-red-950/85 border border-red-700/60 text-red-200 cursor-pointer"
          aria-label="Ngắt kết nối"
        >
          <Unplug className="w-4 h-4" />
        </button>
      </div>

      {/* KHU VỰC ĐIỀU KHIỂN CHÍNH: TRÁI (di chuyển) / PHẢI (cụm nút vòng cung kiểu MOBA) */}
      <div className="relative w-full h-full flex">
        {/* NỬA TRÁI: CẦN GẠT NỔI HOẶC D-PAD 8 HƯỚNG */}
        <div className="w-[46%] sm:w-1/2 h-full relative flex items-center justify-center">
          {layout === 'joystick' ? (
            <div
              onPointerDown={handleJoyDown}
              onPointerMove={handleJoyMove}
              onPointerUp={handleJoyUp}
              onPointerCancel={handleJoyUp}
              className="w-full h-full flex items-center justify-center touch-none"
            >
              {!joyActive && (
                <div className="relative w-40 h-40 rounded-full bg-slate-900/65 border-2 border-slate-500/45 flex items-center justify-center">
                  <ChevronUp className="w-5 h-5 text-slate-400 absolute top-2.5" />
                  <ChevronDown className="w-5 h-5 text-slate-400 absolute bottom-2.5" />
                  <ChevronLeft className="w-5 h-5 text-slate-400 absolute left-2.5" />
                  <ChevronRight className="w-5 h-5 text-slate-400 absolute right-2.5" />
                  <div className="w-16 h-16 rounded-full bg-slate-200/35 border border-white/30" />
                </div>
              )}
              {joyActive && joyOrigin && (
                <div
                  className={`fixed z-30 pointer-events-none w-40 h-40 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 ${
                    joyMag > 0.85
                      ? 'bg-amber-500/15 border-amber-400/80 shadow-[0_0_28px_rgba(245,158,11,0.35)]'
                      : 'bg-slate-900/70 border-slate-300/60'
                  }`}
                  style={{ left: joyOrigin.x, top: joyOrigin.y }}
                >
                  <div
                    className={`absolute left-1/2 top-1/2 w-16 h-16 -ml-8 -mt-8 rounded-full border shadow-xl ${
                      joyMag > 0.85
                        ? 'bg-amber-400 border-amber-100'
                        : 'bg-slate-100/85 border-white/70'
                    }`}
                    style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}
                  />
                </div>
              )}
            </div>
          ) : (
            <div
              ref={dpadRef}
              onPointerDown={handleDpadDown}
              onPointerMove={handleDpadMove}
              onPointerUp={handleDpadUp}
              onPointerCancel={handleDpadUp}
              className="w-48 h-48 grid grid-cols-3 grid-rows-3 gap-2 touch-none"
            >
              <div />
              <div
                className={`rounded-2xl border-2 flex items-center justify-center ${
                  dpadDir.y < 0
                    ? 'bg-amber-400 border-amber-100 text-slate-950'
                    : 'bg-slate-900 border-slate-600 text-slate-200'
                }`}
              >
                <ChevronUp className="w-8 h-8" />
              </div>
              <div />

              <div
                className={`rounded-2xl border-2 flex items-center justify-center ${
                  dpadDir.x < 0
                    ? 'bg-amber-400 border-amber-100 text-slate-950'
                    : 'bg-slate-900 border-slate-600 text-slate-200'
                }`}
              >
                <ChevronLeft className="w-8 h-8" />
              </div>
              <div className="rounded-full bg-slate-950 border border-slate-700 m-2" />
              <div
                className={`rounded-2xl border-2 flex items-center justify-center ${
                  dpadDir.x > 0
                    ? 'bg-amber-400 border-amber-100 text-slate-950'
                    : 'bg-slate-900 border-slate-600 text-slate-200'
                }`}
              >
                <ChevronRight className="w-8 h-8" />
              </div>

              <div />
              <div
                className={`rounded-2xl border-2 flex items-center justify-center ${
                  dpadDir.y > 0
                    ? 'bg-amber-400 border-amber-100 text-slate-950'
                    : 'bg-slate-900 border-slate-600 text-slate-200'
                }`}
              >
                <ChevronDown className="w-8 h-8" />
              </div>
              <div />
            </div>
          )}
        </div>

        {/* NỬA PHẢI: CỤM NÚT VÒNG CUNG THEO ẢNH MẪU (1 - 2 - 3 + NÚT LỚN + NÚT NHỎ CHẾ TẠO PHÍA TRÊN) */}
        <div
          className="w-[54%] sm:w-1/2 h-full relative"
          style={{
            paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)',
            paddingRight: 'env(safe-area-inset-right, 0px)',
          }}
        >
          <div className="absolute right-4 sm:right-7 bottom-5 w-[236px] h-[206px]">
            {/* Vị trí 3 (trên vòng cung): TẠM DỪNG */}
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                sendAction('pause', 12);
              }}
              className="absolute right-[36px] bottom-[138px] w-[62px] h-[62px] rounded-full bg-gradient-to-b from-sky-700 to-sky-950 border-[2.5px] border-sky-300/85 text-sky-100 flex flex-col items-center justify-center shadow-[0_0_18px_rgba(56,189,248,0.28)] active:scale-95 transition-transform cursor-pointer"
            >
              <Pause className="w-5 h-5" />
              <span className="text-[9px] font-bold mt-0.5 leading-none">DỪNG</span>
            </button>

            {/* Vị trí 2 (thay nút Pháo): CHẾ TẠO — chỉ hiện khi đang trong giao diện chế tạo */}
            {inCrafting && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  sendAction('craft_confirm', 18);
                }}
                className="absolute right-[118px] bottom-[90px] w-[62px] h-[62px] rounded-full bg-gradient-to-b from-emerald-400 to-emerald-700 border-[2.5px] border-emerald-100 text-slate-950 flex flex-col items-center justify-center shadow-[0_0_22px_rgba(16,185,129,0.55)] active:scale-95 transition-transform cursor-pointer"
              >
                <Hammer className="w-5 h-5" />
                <span className="text-[9px] font-bold mt-0.5 leading-none">CHẾ TẠO</span>
              </button>
            )}

            {/* Vị trí 1 (dưới trái vòng cung): ĂN */}
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                sendAction('eat', 16);
              }}
              className="absolute right-[142px] bottom-[8px] w-[62px] h-[62px] rounded-full bg-gradient-to-b from-orange-500 to-red-900 border-[2.5px] border-orange-200/85 text-white flex flex-col items-center justify-center shadow-[0_0_18px_rgba(249,115,22,0.35)] active:scale-95 transition-transform cursor-pointer"
            >
              <Utensils className="w-5 h-5" />
              <span className="text-[9px] font-bold mt-0.5 leading-none">ĂN</span>
            </button>

            {/* Nút tròn LỚN góc dưới phải: HÀNH ĐỘNG (giữ nguyên kích thước lớn 118px) */}
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                sendAction('action', canAct || inCrafting ? 22 : 12);
              }}
              className={`absolute right-0 bottom-0 w-[118px] h-[118px] rounded-full border-4 flex flex-col items-center justify-center gap-1 active:scale-95 transition-all cursor-pointer ${
                inCrafting
                  ? 'bg-gradient-to-b from-emerald-400 to-emerald-700 border-emerald-100 text-slate-950 shadow-[0_0_32px_rgba(16,185,129,0.55)]'
                  : canAct
                    ? 'bg-gradient-to-b from-amber-300 to-amber-600 border-amber-100 text-slate-950 shadow-[0_0_34px_rgba(245,158,11,0.65)]'
                    : 'bg-gradient-to-b from-indigo-500/90 to-slate-900 border-indigo-200/80 text-slate-100 shadow-[0_0_26px_rgba(99,102,241,0.35)]'
              }`}
            >
              <Star
                className={`w-8 h-8 ${inCrafting || canAct ? 'fill-slate-950' : 'text-amber-300'}`}
              />
              <span className="font-display text-lg font-bold tracking-wider leading-none">
                {inCrafting ? 'THOÁT' : 'HÀNH ĐỘNG'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Chữ ký tác giả luôn hiển thị */}
      <div className="fixed bottom-1.5 left-1/2 -translate-x-1/2 z-[60] pointer-events-none select-none text-[10px] font-medium tracking-wide text-slate-200/65 whitespace-nowrap">
        nguyễn phạm hữu lợi
      </div>
    </div>
  );
}
