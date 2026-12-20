/**
 * Cutscene mở đầu BÙNG NỔ ~40 giây bằng animation 2D điện ảnh trên Canvas
 * 4 cảnh: Trái Đất nổ tung -> Phóng tàu & hyper-warp -> Hạ cánh tia lửa -> Kinh dị mắt sáng & kính vỡ -> Title bùng nổ
 */

import { useEffect, useRef, useState } from 'react';
import { Subtitles, Volume2, VolumeX, SkipForward } from 'lucide-react';
import { sound } from '../game/sound';

interface IntroCutsceneProps {
  onFinish: () => void;
  muted: boolean;
  onToggleMute: () => void;
}

const TOTAL_DURATION = 40;

interface IntroScene {
  start: number;
  end: number;
  caption: string;
  tone: 'serious' | 'calm' | 'whisper';
}

const SCENES: IntroScene[] = [
  {
    start: 0,
    end: 10.5,
    caption: 'Trái Đất đã sụp đổ vì chính loài người. Nhân loại buộc phải di cư sang một hành tinh khác.',
    tone: 'serious',
  },
  {
    start: 10.5,
    end: 21,
    caption: 'Bạn là chỉ huy nhóm tiên phong. Nhiệm vụ: hạ cánh, khôi phục bầu khí quyển và xây lại nền văn minh.',
    tone: 'serious',
  },
  {
    start: 21,
    end: 29.5,
    caption: 'Một thế giới mới. Một cơ hội thứ hai cho loài người.',
    tone: 'calm',
  },
  {
    start: 29.5,
    end: 36,
    caption: 'Nhưng chúng ta không phải những kẻ đầu tiên đặt chân lên hành tinh này.',
    tone: 'whisper',
  },
  {
    start: 36,
    end: 40,
    caption: '',
    tone: 'whisper',
  },
];

// Hạt mảnh vỡ cố định tạo chuyển động mượt không giật
const EMBERS = Array.from({ length: 85 }, (_, i) => ({
  angle: ((i * 137.5) % 360) * (Math.PI / 180),
  speed: 65 + (i % 7) * 48,
  size: 2 + (i % 4) * 2,
  phase: (i * 0.27) % 1,
  color: i % 3 === 0 ? '#fde68a' : i % 2 === 0 ? '#fb923c' : '#ef4444',
}));

const STARS = Array.from({ length: 130 }, (_, i) => ({
  x: (i * 97) % 1000,
  y: (i * 173) % 1000,
  speed: 0.4 + (i % 6) * 0.38,
  len: 12 + (i % 5) * 18,
}));

export function IntroCutscene({ onFinish, muted, onToggleMute }: IntroCutsceneProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [showSubtitles, setShowSubtitles] = useState(true);
  const triggeredMarks = useRef<Set<string>>(new Set());
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  useEffect(() => {
    sound.unlock();
    const startMs = performance.now();
    let raf = 0;

    const triggerOnce = (key: string, fn: () => void) => {
      if (!triggeredMarks.current.has(key)) {
        triggeredMarks.current.add(key);
        fn();
      }
    };

    const tick = (now: number) => {
      const t = (now - startMs) / 1000;
      if (t >= TOTAL_DURATION) {
        sound.stopSpeech();
        onFinishRef.current();
        return;
      }
      setElapsed(t);

      // Các mốc âm thanh bùng nổ điện ảnh
      triggerOnce('s0_boom', () => {
        sound.playCinematicBoom(1.0);
        sound.playRadioStatic(0.9, 0.2, 0);
        sound.speak(SCENES[0].caption, SCENES[0].tone);
      });
      if (t >= 3.2) triggerOnce('s0_hit2', () => sound.playCinematicBoom(0.85));
      if (t >= 10.5) {
        triggerOnce('s1_launch', () => {
          sound.playCinematicBoom(1.1);
          sound.playRocketLaunch();
          sound.speak(SCENES[1].caption, SCENES[1].tone);
        });
      }
      if (t >= 21) {
        triggerOnce('s2_land', () => {
          sound.playCinematicBoom(0.8);
          sound.speak(SCENES[2].caption, SCENES[2].tone);
        });
      }
      if (t >= 29.5) {
        triggerOnce('s3_horror', () => {
          sound.playPsychologicalSting(0);
          sound.playWhisper(0.35, 0.85);
          sound.speak(SCENES[3].caption, SCENES[3].tone);
        });
      }
      if (t >= 32.8) triggerOnce('s3_crack', () => sound.playJumpscare());
      if (t >= 36) {
        triggerOnce('s4_title', () => {
          sound.playCinematicBoom(1.25);
          sound.playRadioStatic(1.6, 0.22, 0);
        });
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) drawExplosiveScene(ctx, canvas.width, canvas.height, t);
      }
      raf = requestAnimationFrame(tick);
    };

    const resize = () => {
      const c = canvasRef.current;
      if (!c) return;
      c.width = window.innerWidth;
      c.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      sound.stopSpeech();
    };
  }, []);

  const currentScene = SCENES.find((s) => elapsed >= s.start && elapsed < s.end) || SCENES[0];
  const progress = Math.min(100, (elapsed / TOTAL_DURATION) * 100);
  const isNewsScene = elapsed < 10.5;
  const isTitleCard = elapsed >= 36;
  const titleImpact = isTitleCard ? Math.min(1, (elapsed - 36) / 0.55) : 0;

  return (
    <div className="fixed inset-0 z-50 bg-black overflow-hidden">
      <canvas ref={canvasRef} className="w-full h-full block" />
      <div className="absolute inset-0 crt-scanlines opacity-45" />

      {/* Dòng chữ chạy bản tin khẩn cấp Cảnh 1 */}
      {isNewsScene && (
        <div className="absolute left-0 right-0 bottom-28 bg-[#b91c1c]/95 border-y-2 border-amber-300/80 py-2 overflow-hidden shadow-[0_0_24px_rgba(220,38,38,0.6)]">
          <div className="whitespace-nowrap font-display text-lg md:text-2xl tracking-wider text-white font-bold animate-news-marquee">
            BẢN TIN KHẨN CẤP — TRÁI ĐẤT KHÔNG CÒN SỐNG ĐƯỢC NỮA — LÕI KHÍ QUYỂN SỤP ĐỔ — PHÓNG TÀU DI CƯ SỐ 07 NGAY LẬP TỨC
          </div>
        </div>
      )}

      {/* Tên game BÙNG NỔ khi kết thúc intro */}
      {isTitleCard && (
        <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center pointer-events-none">
          <div
            style={{
              transform: `scale(${1.38 - titleImpact * 0.38})`,
              opacity: titleImpact,
            }}
            className="transition-transform"
          >
            <h1 className="font-display text-6xl sm:text-8xl md:text-9xl font-bold tracking-[0.12em] text-white drop-shadow-[0_0_40px_rgba(251,191,36,0.75)]">
              NEW EARTH
            </h1>
            <p className="mt-2 font-display text-2xl sm:text-4xl md:text-5xl tracking-[0.28em] text-amber-400 drop-shadow-[0_0_18px_rgba(245,158,11,0.7)]">
              TÍN HIỆU CUỐI CÙNG
            </p>
          </div>
        </div>
      )}

      {/* Thanh điều khiển góc trên */}
      <div className="absolute top-4 right-4 left-4 flex items-center justify-between gap-3">
        <span className="font-mono-data text-xs text-amber-200/90 tracking-wider bg-black/50 px-2.5 py-1 rounded">
          {Math.floor(elapsed)}s / {TOTAL_DURATION}s
        </span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowSubtitles((v) => !v)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-950/80 border border-slate-700/70 text-xs text-slate-100 hover:bg-slate-800 whitespace-nowrap cursor-pointer"
          >
            <Subtitles className="w-4 h-4" />
            <span>{showSubtitles ? 'Tắt phụ đề' : 'Bật phụ đề'}</span>
          </button>
          <button
            onClick={onToggleMute}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-950/80 border border-slate-700/70 text-xs text-slate-100 hover:bg-slate-800 whitespace-nowrap cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            onClick={() => {
              sound.stopSpeech();
              onFinish();
            }}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 text-slate-950 font-bold text-xs hover:bg-amber-400 whitespace-nowrap cursor-pointer"
          >
            <span>Bỏ qua</span>
            <SkipForward className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Phụ đề tiếng Việt rõ ràng */}
      {showSubtitles && currentScene.caption && !isTitleCard && (
        <div className="absolute bottom-8 left-4 right-4 flex justify-center">
          <p
            className={`max-w-3xl text-center px-5 py-3 rounded-xl bg-black/82 border text-base sm:text-xl leading-relaxed ${
              elapsed >= 29.5
                ? 'border-red-500/70 text-red-200 tracking-wide shadow-[0_0_24px_rgba(220,38,38,0.4)]'
                : 'border-slate-600/60 text-slate-100'
            }`}
          >
            {currentScene.caption}
          </p>
        </div>
      )}

      {/* Thanh tiến trình intro */}
      <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-slate-900">
        <div
          className="h-full bg-gradient-to-r from-red-500 via-amber-400 to-emerald-400"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}

function drawShockwave(ctx: CanvasRenderingContext2D, x: number, y: number, p: number, maxR: number, color: string): void {
  if (p <= 0 || p >= 1) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = (1 - p) * 0.9;
  ctx.lineWidth = Math.max(2, (1 - p) * 26);
  ctx.beginPath();
  ctx.arc(x, y, p * maxR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawExplosiveScene(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
  const cx = w * 0.5;
  const cy = h * 0.45;

  // Rung màn hình ở các cú nổ chính
  let shake = 0;
  if (t < 1.2) shake = (1.2 - t) * 16;
  else if (t >= 3.2 && t < 4.5) shake = (4.5 - t) * 18;
  else if (t >= 10.5 && t < 13.0) shake = (13.0 - t) * 11;
  else if (t >= 21 && t < 22.4) shake = (22.4 - t) * 13;
  else if (t >= 29.5 && t < 36) shake = t >= 32.7 && t < 33.8 ? 22 : 5;
  else if (t >= 36 && t < 37.2) shake = (37.2 - t) * 16;

  ctx.save();
  if (shake > 0) {
    ctx.translate((Math.random() - 0.5) * shake * 2, (Math.random() - 0.5) * shake * 2);
  }

  if (t < 10.5) {
    // ===== CẢNH 1: TRÁI ĐẤT NỔ TUNG, THIÊN THẠCH & SÓNG XUNG KÍCH =====
    const grad = ctx.createRadialGradient(cx, cy, 40, cx, cy, Math.max(w, h) * 0.78);
    grad.addColorStop(0, '#591c12');
    grad.addColorStop(0.5, '#1d0707');
    grad.addColorStop(1, '#040406');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Quả cầu Trái Đất rực lửa & nứt toác
    const r = Math.min(w, h) * 0.25;
    ctx.fillStyle = '#2d1c16';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Vết nứt dung nham phát sáng chói
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 6;
    ctx.shadowColor = '#ea580c';
    ctx.shadowBlur = 24;
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + 0.3;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * r * 0.52, cy + Math.sin(a) * r * 0.45);
      ctx.lineTo(cx + Math.cos(a + 0.25) * r * 0.96, cy + Math.sin(a + 0.12) * r * 0.92);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;

    // Thiên thạch lao sầm vào Trái Đất lúc t=2.0 -> 3.2
    if (t >= 1.5 && t < 3.4) {
      const mp = Math.min(1, (t - 1.5) / 1.7);
      const mx = w * (1 - mp * 0.48);
      const my = h * (0.05 + mp * 0.39);
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(mx, my, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(mx + 140, my - 95);
      ctx.stroke();
    }

    // Sóng xung kích vụ nổ lớn!
    drawShockwave(ctx, cx, cy, (t - 0.1) / 1.6, Math.max(w, h) * 0.72, '#fbbf24');
    drawShockwave(ctx, cx, cy, (t - 3.2) / 1.8, Math.max(w, h) * 0.95, '#ff5722');

    // Mảnh lửa văng tung tóe ra không gian
    for (const e of EMBERS) {
      const life = ((t - 3.2) * 0.55 + e.phase) % 1;
      if (t < 3.2 && e.phase > 0.4) continue;
      const dist = life * e.speed * 2.2;
      ctx.fillStyle = e.color;
      ctx.globalAlpha = 1 - life;
      ctx.fillRect(cx + Math.cos(e.angle) * dist, cy + Math.sin(e.angle) * dist, e.size, e.size);
    }
    ctx.globalAlpha = 1;

    // Thành phố sụp đổ phía dưới
    ctx.fillStyle = '#070709';
    for (let i = 0; i < 22; i++) {
      const bx = (w / 20) * i;
      const bh = 46 + ((i * 61) % 130);
      ctx.fillRect(bx, h - bh - 48, w / 22, bh + 48);
    }

    // Chớp sáng trắng-đỏ khi va chạm
    if (t >= 3.15 && t < 3.65) {
      ctx.fillStyle = `rgba(255, 220, 170, ${(3.65 - t) * 1.4})`;
      ctx.fillRect(0, 0, w, h);
    }
  } else if (t < 21) {
    // ===== CẢNH 2: PHÓNG TÀU BÙNG NỔ & HYPER-WARP =====
    const p = (t - 10.5) / 10.5;
    ctx.fillStyle = '#03060c';
    ctx.fillRect(0, 0, w, h);

    // Dải sao lao ngược tốc độ cao (warp speed!)
    for (const s of STARS) {
      const sx = ((s.x * 1.8 - (t - 10.5) * 950 * s.speed) % (w + 200) + (w + 200)) % (w + 200) - 100;
      const sy = (s.y / 1000) * h;
      ctx.fillStyle = s.speed > 1.8 ? '#bae6fd' : '#e2e8f0';
      ctx.fillRect(sx, sy, s.len * (0.6 + p * 2.1), 2.5);
    }

    // Hành tinh New Earth với vành băng phát sáng cực quang
    const nr = Math.min(w, h) * (0.14 + p * 0.22);
    const nx = w * (0.94 - p * 0.16);
    const glow = ctx.createRadialGradient(nx, cy, nr * 0.6, nx, cy, nr * 1.65);
    glow.addColorStop(0, 'rgba(56, 189, 248, 0.52)');
    glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(nx, cy, nr * 1.65, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1d3e59';
    ctx.beginPath();
    ctx.arc(nx, cy, nr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(125,211,252,0.75)';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Sóng chấn động lúc mới rời quỹ đạo
    drawShockwave(ctx, w * 0.18, cy, (t - 10.5) / 1.4, w * 0.5, '#fbbf24');

    // Con tàu di cư với luồng plasma khổng lồ
    const shipX = w * (0.18 + p * 0.44);
    const shipY = cy + Math.sin(t * 4) * 6;
    const flameLen = 120 + Math.sin(t * 42) * 38 + (1 - p) * 100;
    const fg = ctx.createLinearGradient(shipX - 40, shipY, shipX - 40 - flameLen, shipY);
    fg.addColorStop(0, '#ffffff');
    fg.addColorStop(0.25, '#fbbf24');
    fg.addColorStop(0.7, '#ea580c');
    fg.addColorStop(1, 'rgba(234,88,12,0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(shipX - 38, shipY - 18);
    ctx.lineTo(shipX - 40 - flameLen, shipY);
    ctx.lineTo(shipX - 38, shipY + 18);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(shipX - 42, shipY - 18, 96, 36);
    ctx.beginPath();
    ctx.moveTo(shipX + 54, shipY - 18);
    ctx.lineTo(shipX + 104, shipY);
    ctx.lineTo(shipX + 54, shipY + 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(shipX + 20, shipY - 8, 22, 16);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(shipX - 24, shipY - 18, 12, 36);
  } else if (t < 29.5) {
    // ===== CẢNH 3: HẠ CÁNH BÙNG TIA LỬA & BỪNG SÁNG SỰ SỐNG =====
    const p = (t - 21) / 8.5;
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#071b2d');
    grad.addColorStop(0.65, '#13314a');
    grad.addColorStop(1, '#1e3a52');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Mặt băng
    ctx.fillStyle = '#243a4d';
    ctx.fillRect(0, h * 0.62, w, h * 0.38);

    // Sóng sáng mặt trời nhân tạo bung nở khi đèn căn cứ bật
    const sunR = 140 + p * Math.max(w, h) * 0.45;
    const bloom = ctx.createRadialGradient(cx, h * 0.56, 20, cx, h * 0.56, sunR);
    bloom.addColorStop(0, 'rgba(253, 224, 71, 0.5)');
    bloom.addColorStop(0.45, 'rgba(52, 211, 153, 0.16)');
    bloom.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bloom;
    ctx.fillRect(0, 0, w, h);

    drawShockwave(ctx, cx, h * 0.62, (t - 21) / 1.5, w * 0.65, '#38bdf8');

    // Khoang chỉ huy + Nhà kính
    ctx.fillStyle = '#475569';
    ctx.fillRect(cx - 160, h * 0.5, 130, 88);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(cx - 115, h * 0.55, 42, 16);
    ctx.fillStyle = 'rgba(52, 211, 153, 0.32)';
    ctx.fillRect(cx + 22, h * 0.49, 150, 92);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.strokeRect(cx + 22, h * 0.49, 150, 92);

    // Cây xanh đầu tiên bùng nở
    const ch = 16 + p * 68;
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(cx + 93, h * 0.62 - ch, 10, ch);
    ctx.beginPath();
    ctx.arc(cx + 98, h * 0.62 - ch, 18 + p * 22, 0, Math.PI * 2);
    ctx.fill();

    // Hạt phấn sáng bay lên
    for (const e of EMBERS.slice(0, 42)) {
      const lx = cx + Math.sin(t * 1.4 + e.angle) * 280;
      const ly = h * 0.65 - ((t * 45 + e.speed) % (h * 0.55));
      ctx.fillStyle = e.phase > 0.5 ? '#86efac' : '#fef08a';
      ctx.globalAlpha = 0.75;
      ctx.fillRect(lx, ly, 3.5, 3.5);
    }
    ctx.globalAlpha = 1;
  } else if (t < 36) {
    // ===== CẢNH 4: KINH DỊ BÙNG NỔ — ĐÈN ĐỎ, HÀNG LOẠT MẮT SÁNG, KÍNH VỠ =====
    const strobe = Math.sin(t * 32) > 0.25 ? 1 : 0.14;
    ctx.fillStyle = strobe > 0.5 ? '#160407' : '#030306';
    ctx.fillRect(0, 0, w, h);

    // Quầng sáng đỏ khẩn cấp
    const rGlow = ctx.createRadialGradient(cx, cy, 40, cx, cy, w * 0.55);
    rGlow.addColorStop(0, `rgba(220, 38, 38, ${0.42 * strobe})`);
    rGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rGlow;
    ctx.fillRect(0, 0, w, h);

    // Bóng đen khổng lồ
    ctx.fillStyle = '#020204';
    ctx.fillRect(cx - 38, h * 0.18, 76, h * 0.58);
    ctx.fillRect(cx - 64, h * 0.3, 22, h * 0.38);
    ctx.fillRect(cx + 42, h * 0.3, 22, h * 0.38);
    ctx.beginPath();
    ctx.ellipse(cx, h * 0.16, 36, 48, 0, 0, Math.PI * 2);
    ctx.fill();

    // Hàng loạt đôi mắt sáng bật mở trong bóng tối!
    const eyes = [
      [0, -0.32, '#ffffff'],
      [-0.24, -0.1, '#ff2a3c'],
      [0.26, -0.14, '#ff2a3c'],
      [-0.36, 0.12, '#f8fafc'],
      [0.37, 0.08, '#f8fafc'],
      [-0.16, 0.18, '#ff2a3c'],
      [0.18, 0.2, '#ff2a3c'],
    ] as const;
    eyes.forEach(([ox, oy, col], idx) => {
      if (t < 29.9 + idx * 0.4) return;
      const ex = cx + ox * w;
      const ey = cy + oy * h;
      ctx.fillStyle = col;
      ctx.shadowColor = col;
      ctx.shadowBlur = 18;
      ctx.fillRect(ex - 14, ey, 8, 9);
      ctx.fillRect(ex + 6, ey + 2, 8, 9);
    });
    ctx.shadowBlur = 0;

    // Vết nứt kính vỡ xuất hiện lúc t >= 32.8!
    if (t >= 32.8) {
      ctx.strokeStyle = 'rgba(255,255,255,0.82)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = i * 0.78 + 0.2;
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * w * 0.22, cy + Math.sin(a) * h * 0.22);
        ctx.lineTo(cx + Math.cos(a + 0.18) * w * 0.48, cy + Math.sin(a - 0.1) * h * 0.45);
      }
      ctx.stroke();
    }

    // Sọc nhiễu sóng VHS bùng nổ
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(239,68,68,0.28)';
      ctx.fillRect(0, Math.random() * h, w, 3 + Math.random() * 16);
    }
  } else {
    // ===== TITLE BÙNG NỔ =====
    const p = (t - 36) / 4;
    ctx.fillStyle = '#05070c';
    ctx.fillRect(0, 0, w, h);

    // Tia sáng quét ngang điện ảnh
    const beam = ctx.createLinearGradient(0, cy - 10, 0, cy + 10);
    beam.addColorStop(0, 'rgba(251,191,36,0)');
    beam.addColorStop(0.5, `rgba(251,191,36,${Math.max(0, 0.85 - p * 0.9)})`);
    beam.addColorStop(1, 'rgba(251,191,36,0)');
    ctx.fillStyle = beam;
    ctx.fillRect(0, cy - 30, w, 60);

    drawShockwave(ctx, cx, cy, p * 1.6, Math.max(w, h) * 0.85, '#f59e0b');
    drawShockwave(ctx, cx, cy, (p - 0.12) * 1.6, Math.max(w, h) * 0.65, '#38bdf8');

    for (const e of EMBERS) {
      const dist = (p * 0.85 + e.phase) * e.speed * 2.4;
      ctx.fillStyle = e.color;
      ctx.globalAlpha = Math.max(0, 1 - p * 0.8);
      ctx.fillRect(cx + Math.cos(e.angle) * dist, cy + Math.sin(e.angle) * dist, e.size, e.size);
    }
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}
