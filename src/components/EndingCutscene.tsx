/**
 * Bộ phát 4 cảnh kết (Ending Cutscenes) điện ảnh 2D BÙNG NỔ (~50 giây mỗi kết)
 * - KẾT 1 (GOOD): "BÌNH MINH CỦA NHÂN LOẠI" — tia sét, cột sáng phong ấn bùng nổ, sóng xung kích, tàu hạ cánh rực lửa, cực quang
 * - KẾT 2 (BAD): "TÍN HIỆU CUỐI CÙNG" — còi đỏ chớp giật, tia lửa điện, hành lang rượt đuổi, kính vỡ jumpscare, CCTV nhiễu sóng mạnh
 * - KẾT 3 (CHOICE): "GIẤC NGỦ VĨNH CỬU" — sóng đóng băng toàn bầu trời, hơi nước áp suất, mái vòm năng lượng, bão tuyết u sầu
 * - KẾT BÍ MẬT (SECRET): "VÒNG LẶP DI CƯ" — cổng lõi bùng tia năng lượng, xác tàu cổ điện từ, lốc ký ức sao trời, bình minh cực quang hòa giải
 * - KẾT ẨN (HIDDEN): "CHÂN TRỜI THỨ HAI" — khe nứt tím rách không gian, bão tinh vân xoáy ngược, cầu ánh sáng mở sang Trái Đất song song
 */

import { useEffect, useRef, useState } from 'react';
import { SkipForward, Subtitles, Volume2, VolumeX } from 'lucide-react';
import { drawJumpscare } from '../game/jumpscare';
import { sound } from '../game/sound';
import type { EndingType } from '../game/types';

export interface EndingMeta {
  id: EndingType;
  code: string;
  title: string;
  fullTitle: string;
  condition: string;
  summaryDesc: string;
  accent: string;
  badgeClass: string;
  duration: number;
}

export const ENDING_META: Record<EndingType, EndingMeta> = {
  GOOD: {
    id: 'GOOD',
    code: 'KẾT 1',
    title: 'BÌNH MINH CỦA NHÂN LOẠI',
    fullTitle: 'KẾT 1 – BÌNH MINH CỦA NHÂN LOẠI',
    condition: 'Sống sót đến Ngày 10, kích hoạt Trụ Phong Ấn và đón tàu di cư.',
    summaryDesc:
      'Vòng sáng phong ấn lan ra toàn hành tinh. Bầu trời trong xanh trở lại, tàu di cư hạ cánh an toàn và thành phố đầu tiên mọc lên giữa rừng xanh.',
    accent: 'text-emerald-300',
    badgeClass: 'border-emerald-500/60 bg-emerald-950/50 text-emerald-300',
    duration: 52,
  },
  BAD: {
    id: 'BAD',
    code: 'KẾT 2',
    title: 'TÍN HIỆU CUỐI CÙNG',
    fullTitle: 'KẾT 2 – TÍN HIỆU CUỐI CÙNG',
    condition: 'Hết 5 máu hoặc thất bại trong đêm sinh tồn.',
    summaryDesc:
      'Căn cứ tối đen chỉ còn ánh đèn khẩn cấp đỏ và camera nhiễu sóng. Tín hiệu cuối cùng gửi về tàu di cư mang theo lời cảnh báo rùng rợn.',
    accent: 'text-red-400',
    badgeClass: 'border-red-500/60 bg-red-950/50 text-red-300',
    duration: 50,
  },
  CHOICE: {
    id: 'CHOICE',
    code: 'KẾT 3',
    title: 'GIẤC NGỦ VĨNH CỬU',
    fullTitle: 'KẾT 3 – GIẤC NGỦ VĨNH CỬU',
    condition: 'Chọn dừng cải tạo khí quyển tại Lõi Hành Tinh để hành tinh tiếp tục ngủ yên.',
    summaryDesc:
      'Nhân loại sống an toàn trong căn cứ mái vòm kính giữa hành tinh xám lạnh, đánh đổi bầu trời thật để giữ cho sinh vật cổ đại ngủ yên.',
    accent: 'text-amber-300',
    badgeClass: 'border-amber-500/60 bg-amber-950/50 text-amber-300',
    duration: 50,
  },
  SECRET: {
    id: 'SECRET',
    code: 'KẾT BÍ MẬT',
    title: 'VÒNG LẶP DI CƯ',
    fullTitle: 'KẾT BÍ MẬT – VÒNG LẶP DI CƯ',
    condition: 'Thu thập đủ 3 Mảnh Di Vật hoặc 12 nhật kí ký ức và giải mã tín hiệu tại Lõi Hành Tinh.',
    summaryDesc:
      'Sự thật được hé lộ: sinh vật cổ đại là hậu duệ loài người từ vòng lặp di cư trước. Hai nền văn minh hòa giải và cùng chia sẻ bình minh mới.',
    accent: 'text-sky-300',
    badgeClass: 'border-sky-500/60 bg-sky-950/50 text-sky-300',
    duration: 52,
  },
  HIDDEN: {
    id: 'HIDDEN',
    code: 'KẾT ẨN',
    title: 'CHÂN TRỜI THỨ HAI',
    fullTitle: 'KẾT ẨN – CHÂN TRỜI THỨ HAI',
    condition: 'Khám phá và kích hoạt đủ 3 đài đá tím ẩn giấu ngoài tuyến nhiệm vụ chính.',
    summaryDesc:
      'Vượt ngoài vòng lặp di cư, bạn đánh thức Khe Nứt Không Gian và bước qua cầu ánh sáng tím đến một Trái Đất song song nguyên vẹn chưa từng bị hủy diệt.',
    accent: 'text-fuchsia-300',
    badgeClass: 'border-fuchsia-500/60 bg-fuchsia-950/50 text-fuchsia-300',
    duration: 50,
  },
};

export const ENDING_ORDER: EndingType[] = ['GOOD', 'BAD', 'CHOICE', 'SECRET', 'HIDDEN'];

interface CutsceneLine {
  start: number;
  end: number;
  text: string;
  tone: 'serious' | 'calm' | 'whisper';
}

const ENDING_SCRIPTS: Record<EndingType, CutsceneLine[]> = {
  GOOD: [
    { start: 0, end: 8.5, text: 'Đêm cuối cùng. Bóng đen bao vây căn cứ, đèn chớp tắt giữa tiếng thì thầm chồng chéo.', tone: 'serious' },
    { start: 8.5, end: 16.5, text: 'Cột phong ấn cuối cùng bừng sáng. Vòng ánh sáng lan tỏa khắp hành tinh, xua tan bóng tối.', tone: 'serious' },
    { start: 16.5, end: 22.5, text: '...', tone: 'calm' },
    { start: 22.5, end: 31, text: 'Bình minh đầu tiên thật sự yên bình. Bầu trời xanh trở lại, mưa nhẹ rơi trên rừng cỏ non.', tone: 'calm' },
    { start: 31, end: 38.5, text: 'Chúng ta đã rời khỏi một hành tinh chết.', tone: 'calm' },
    { start: 38.5, end: 44.5, text: 'Và bằng chính đôi tay mình, chúng ta đã tạo nên một ngôi nhà mới.', tone: 'calm' },
    { start: 44.5, end: 52, text: 'Nhưng lần này... nhân loại phải học cách không phá hủy nó nữa.', tone: 'serious' },
  ],
  BAD: [
    { start: 0, end: 8.5, text: 'Căn cứ tối đen. Đèn khẩn cấp đỏ nhấp nháy giữa tiếng gõ cửa dồn dập rồi im bặt.', tone: 'serious' },
    { start: 8.5, end: 17.5, text: 'Đèn pin yếu dần trong hành lang. Mọi ngã rẽ đều vọng lại tiếng thì thầm gọi tên bạn.', tone: 'whisper' },
    { start: 17.5, end: 21.5, text: '...', tone: 'whisper' },
    { start: 21.5, end: 30, text: 'Camera an ninh ghi lại căn cứ trống rỗng. Nhà kính vỡ nát. Dấu chân lạ kéo dài vào sương mù.', tone: 'serious' },
    { start: 30, end: 37.5, text: 'Đây là tín hiệu cuối cùng từ nhóm tiên phong...', tone: 'whisper' },
    { start: 37.5, end: 44, text: 'Nếu ai nghe thấy... đừng hạ cánh xuống hành tinh này.', tone: 'whisper' },
    { start: 44, end: 50, text: 'Chúng vẫn đang lắng nghe.', tone: 'whisper' },
  ],
  CHOICE: [
    { start: 0, end: 9, text: 'Bàn tay đặt lên cần gạt máy tạo khí quyển. Phi hành đoàn im lặng trước quyết định cuối cùng.', tone: 'serious' },
    { start: 9, end: 18, text: 'Máy tắt dần. Bầu trời xám lạnh trở lại. Sương mù phủ kín những mầm cây ngừng lớn.', tone: 'calm' },
    { start: 18, end: 26.5, text: 'Bóng đen ở xa đứng nhìn hồi lâu... rồi quay lưng tan biến vào màn đêm yên lặng.', tone: 'whisper' },
    { start: 26.5, end: 34.5, text: 'Chúng ta đã chọn sống sót, thay vì đánh thức một thế giới.', tone: 'calm' },
    { start: 34.5, end: 42, text: 'Hành tinh này vẫn ngủ yên.', tone: 'calm' },
    { start: 42, end: 50, text: 'Và nhân loại cũng vậy... trong chiếc lồng kính của chính mình.', tone: 'serious' },
  ],
  SECRET: [
    { start: 0, end: 9.5, text: 'Cánh cửa Lõi Hành Tinh mở ra. Bên trong là xác tàu di cư cũ hàng nghìn năm... mang logo của chính loài người.', tone: 'serious' },
    { start: 9.5, end: 19, text: 'Nhật kí cuối cùng hé lộ: sinh vật cổ đại là hậu duệ nhân loại từ một vòng lặp di cư trước.', tone: 'calm' },
    { start: 19, end: 28, text: 'Bóng đen chạm nhẹ lên kính mũ bạn. Tiếng thì thầm hóa thành giọng người: “Các ngươi lại trở về rồi sao?”', tone: 'whisper' },
    { start: 28, end: 36.5, text: 'Thay vì phong ấn, hai nền văn minh chọn hòa giải. Cây xanh mọc lên giữa những tàn tích cổ.', tone: 'calm' },
    { start: 36.5, end: 44, text: 'Chúng ta không tìm thấy một hành tinh mới.', tone: 'calm' },
    { start: 44, end: 52, text: 'Chúng ta tìm thấy chính mình, ở cuối con đường di cư.', tone: 'calm' },
  ],
  HIDDEN: [
    { start: 0, end: 8.5, text: 'Ba đài đá tím cộng hưởng cùng một nhịp. Mặt đất rung chuyển dữ dội khi không gian nứt toạc.', tone: 'serious' },
    { start: 8.5, end: 17.5, text: 'Mọi bản đồ, mọi tín hiệu radio đều im bặt. Không phải sóng từ tàu mẹ... đây là tiếng vọng từ một chiều không gian khác.', tone: 'whisper' },
    { start: 17.5, end: 25.5, text: 'Bên trong khe nứt tím rực sáng là một hành tinh xanh thẳm — Trái Đất trước ngày sụp đổ.', tone: 'calm' },
    { start: 25.5, end: 34, text: 'Bạn không bị mắc kẹt ở cuối hành trình. Bạn vừa tìm ra cánh cửa mà không một đoàn tàu nào từng ghi lại.', tone: 'serious' },
    { start: 34, end: 42, text: 'Một bước qua ánh sáng... để bắt đầu lại từ nơi loài người chưa từng mắc sai lầm.', tone: 'calm' },
    { start: 42, end: 50, text: 'Tạm biệt hành tinh cũ. Xin chào... chân trời thứ hai.', tone: 'calm' },
  ],
};

// Hạt nổ cố định tạo chuyển động mượt 60fps
const BURST_SEEDS = Array.from({ length: 120 }, (_, i) => ({
  angle: ((i * 137.508) % 360) * (Math.PI / 180),
  speed: 80 + (i % 9) * 58,
  size: 2 + (i % 4) * 2.2,
  phase: (i * 0.173) % 1,
}));

const STARS = Array.from({ length: 110 }, (_, i) => ({
  x: (i * 97.3) % 1000,
  y: (i * 163.7) % 1000,
  size: 1.2 + (i % 3) * 1.1,
  twinkle: (i * 0.71) % (Math.PI * 2),
}));

interface EndingCutsceneProps {
  endingType: EndingType;
  muted: boolean;
  onToggleMute: () => void;
  onFinish: () => void;
}

export function EndingCutscene({
  endingType,
  muted,
  onToggleMute,
  onFinish,
}: EndingCutsceneProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [showSubtitles, setShowSubtitles] = useState(true);
  const triggered = useRef<Set<string>>(new Set());
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const meta = ENDING_META[endingType];
  const lines = ENDING_SCRIPTS[endingType];

  useEffect(() => {
    sound.unlock();
    triggered.current.clear();
    const startMs = performance.now();
    let raf = 0;

    const once = (key: string, fn: () => void) => {
      if (!triggered.current.has(key)) {
        triggered.current.add(key);
        fn();
      }
    };

    const resize = () => {
      const c = canvasRef.current;
      if (!c) return;
      c.width = window.innerWidth;
      c.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const tick = (now: number) => {
      const t = (now - startMs) / 1000;
      if (t >= meta.duration) {
        sound.stopSpeech();
        onFinishRef.current();
        return;
      }
      setElapsed(t);

      // Đọc lời dẫn từng câu
      lines.forEach((ln, idx) => {
        if (t >= ln.start && ln.text !== '...') {
          once(`line_${idx}`, () => {
            sound.speak(ln.text, ln.tone);
          });
        }
      });

      // Nhịp âm thanh điện ảnh mạnh mẽ đồng bộ với hình ảnh
      if (endingType === 'GOOD') {
        once('g0', () => { sound.playEndingChord('dread'); sound.playCinematicBoom(0.8); });
        if (t >= 4.2) once('g_bolt', () => sound.playPsychologicalSting(0));
        if (t >= 8.5) once('g1', () => { sound.playCinematicBoom(1.35); sound.playFlareBoom(); sound.playSealActivate(); });
        if (t >= 11.4) once('g1b', () => sound.playCinematicBoom(0.9));
        if (t >= 16.5) once('g2', () => sound.playBreath(false));
        if (t >= 22.5) once('g3', () => { sound.playEndingChord('hope'); sound.playBirdChirp(); });
        if (t >= 29.0) once('g_ship', () => sound.playRocketLaunch());
        if (t >= 35.3) once('g_touch', () => sound.playCinematicBoom(1.0));
        if (t >= 38.5) once('g5', () => { sound.playEndingChord('hope'); sound.playSealActivate(); });
        if (t >= 45.0) once('g6', () => { sound.playEndingChord('hope'); sound.playBirdChirp(); });
      } else if (endingType === 'BAD') {
        once('b0', () => { sound.playCinematicBoom(0.9); sound.playDoorKnock(-0.35); sound.playRadioStatic(1.4, 0.25, 0); });
        if (t >= 3.0) once('b_sparks', () => sound.playRadioStatic(0.9, 0.22, 0.5));
        if (t >= 5.2) once('b1', () => { sound.playDoorKnock(0.4); sound.playPsychologicalSting(0); });
        if (t >= 8.5) once('b2', () => { sound.playEndingChord('dread'); sound.playWhisper(-0.5, 0.95); sound.playCinematicBoom(0.75); });
        if (t >= 12.8) once('b3', () => { sound.playWhisper(0.55, 1.0); sound.playCreatureGrowl(0, 0.9); });
        if (t >= 17.5) once('b4', () => { sound.playJumpscare(); sound.playCinematicBoom(1.4); });
        if (t >= 21.5) once('b5', () => sound.playRadioStatic(1.8, 0.26, 0));
        if (t >= 28.0) once('b_shadow', () => sound.playPsychologicalSting(0.4));
        if (t >= 30.0) once('b6', () => sound.playBeaconPing());
        if (t >= 34.0) once('b7', () => sound.playBeaconPing());
        if (t >= 37.5) once('b8', () => sound.playRadioStatic(1.8, 0.22, 0));
        if (t >= 43.0) once('b9', () => { sound.playCinematicBoom(1.1); sound.playWhisper(0, 0.7); });
      } else if (endingType === 'CHOICE') {
        once('c0', () => { sound.playEndingChord('sad'); sound.playMetalDoor(); });
        if (t >= 9.0) once('c1', () => { sound.playCinematicBoom(1.05); sound.playMetalDoor(); sound.playEndingChord('sad'); });
        if (t >= 18.0) once('c2', () => { sound.playSealActivate(); sound.playWhisper(0.25, 0.6); });
        if (t >= 26.5) once('c3', () => sound.playEndingChord('sad'));
        if (t >= 34.0) once('c4', () => { sound.playEndingChord('sad'); sound.playCinematicBoom(0.65); });
        if (t >= 43.0) once('c5', () => sound.playEndingChord('sad'));
      } else if (endingType === 'SECRET') {
        // SECRET
        once('s0', () => { sound.playCinematicBoom(1.15); sound.playMetalDoor(); sound.playEndingChord('mystery'); });
        if (t >= 5.2) once('s0b', () => sound.playSealActivate());
        if (t >= 9.5) once('s1', () => { sound.playEndingChord('mystery'); sound.playFlareBoom(); });
        if (t >= 19.0) once('s2', () => { sound.playCinematicBoom(0.85); sound.playSealActivate(); sound.playEndingChord('mystery'); });
        if (t >= 28.0) once('s3', () => { sound.playEndingChord('hope'); sound.playBirdChirp(); });
        if (t >= 38.0) once('s4', () => { sound.playSealActivate(); sound.playEndingChord('mystery'); });
        if (t >= 45.0) once('s5', () => sound.playEndingChord('hope'));
      } else {
        // HIDDEN
        once('h0', () => { sound.playCinematicBoom(1.25); sound.playSealActivate(); sound.playEndingChord('mystery'); });
        if (t >= 4.4) once('h_static', () => sound.playRadioStatic(1.1, 0.2, 0));
        if (t >= 8.5) once('h1', () => { sound.playBeaconPing(); sound.playEndingChord('mystery'); sound.playPsychologicalSting(0); });
        if (t >= 17.5) once('h2', () => { sound.playFlareBoom(); sound.playCinematicBoom(1.1); sound.playSealActivate(); });
        if (t >= 25.5) once('h3', () => { sound.playEndingChord('hope'); sound.playSealActivate(); });
        if (t >= 34.0) once('h4', () => { sound.playCinematicBoom(0.9); sound.playEndingChord('hope'); sound.playBirdChirp(); });
        if (t >= 42.5) once('h5', () => { sound.playEndingChord('hope'); sound.playSealActivate(); });
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          drawEndingFrame(ctx, canvas.width, canvas.height, endingType, t);
        }
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      sound.stopSpeech();
    };
  }, [endingType, meta.duration, lines]);

  const activeLine = lines.find((l) => elapsed >= l.start && elapsed < l.end);
  const progressPct = Math.min(100, (elapsed / meta.duration) * 100);

  return (
    <div className="fixed inset-0 z-50 bg-black overflow-hidden">
      <canvas ref={canvasRef} className="w-full h-full block pixel-canvas" />

      {/* Nút điều khiển trên góc phải */}
      <div className="fixed top-4 right-4 z-20 flex items-center gap-2">
        <button
          onClick={() => setShowSubtitles((v) => !v)}
          className={`p-2.5 rounded-xl border text-xs flex items-center gap-1.5 cursor-pointer ${
            showSubtitles
              ? 'bg-slate-900/80 border-slate-500/70 text-slate-100'
              : 'bg-slate-900/50 border-slate-700/60 text-slate-400'
          }`}
          title="Bật/tắt phụ đề"
        >
          <Subtitles className="w-4 h-4" />
        </button>
        <button
          onClick={onToggleMute}
          className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-600/70 text-slate-100 hover:bg-slate-800 cursor-pointer"
          title="Bật/tắt tiếng"
        >
          {muted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4" />}
        </button>
        <button
          onClick={() => {
            sound.stopSpeech();
            onFinish();
          }}
          className="px-3.5 py-2 rounded-xl bg-slate-900/85 hover:bg-slate-800 border border-slate-500/70 text-slate-100 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <span>Bỏ qua</span>
          <SkipForward className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Nhãn tên kết thúc góc trái */}
      <div className="fixed top-5 left-5 z-20 pointer-events-none">
        <div className={`text-[11px] font-mono-data tracking-[0.22em] ${meta.accent}`}>
          {meta.code}
        </div>
        <div className="text-sm font-display font-bold tracking-wider text-slate-200/85">
          {meta.title}
        </div>
      </div>

      {/* Phụ đề tiếng Việt */}
      {showSubtitles && activeLine && activeLine.text !== '...' && (
        <div className="fixed bottom-16 left-1/2 -translate-x-1/2 z-20 max-w-2xl w-[calc(100%-32px)] pointer-events-none">
          <div className="bg-black/80 border border-slate-700/75 rounded-xl px-5 py-3 text-center backdrop-blur-xs shadow-xl">
            <p className="text-sm sm:text-lg text-slate-100 leading-relaxed font-medium">
              {activeLine.text}
            </p>
          </div>
        </div>
      )}

      {/* Thanh tiến trình cutscene */}
      <div className="fixed bottom-7 left-6 right-6 z-20 pointer-events-none">
        <div className="h-1.5 w-full bg-slate-800/85 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-100 ${
              endingType === 'GOOD'
                ? 'bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.9)]'
                : endingType === 'BAD'
                  ? 'bg-red-500 shadow-[0_0_12px_rgba(239,68,68,0.9)]'
                  : endingType === 'CHOICE'
                    ? 'bg-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.9)]'
                    : endingType === 'SECRET'
                      ? 'bg-sky-400 shadow-[0_0_12px_rgba(56,189,248,0.9)]'
                      : 'bg-fuchsia-400 shadow-[0_0_12px_rgba(232,121,249,0.95)]'
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>
    </div>
  );
}

/** Khung vẽ chính kèm viền điện ảnh, grain và chuyển cảnh */
function drawEndingFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  type: EndingType,
  t: number
): void {
  ctx.save();
  if (type === 'GOOD') {
    drawGoodEnding(ctx, w, h, t);
  } else if (type === 'BAD') {
    drawBadEnding(ctx, w, h, t);
  } else if (type === 'CHOICE') {
    drawChoiceEnding(ctx, w, h, t);
  } else if (type === 'SECRET') {
    drawSecretEnding(ctx, w, h, t);
  } else {
    drawHiddenEnding(ctx, w, h, t);
  }
  ctx.restore();

  // Vignette sâu tạo chiều sâu điện ảnh
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.3, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.56)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  // Viền letterbox trên/dưới
  const barH = Math.max(26, Math.floor(h * 0.068));
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, w, barH);
  ctx.fillRect(0, h - barH, w, barH);
}

/* ==================== KẾT 1: BÌNH MINH CỦA NHÂN LOẠI ==================== */
function drawGoodEnding(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
  if (t < 8.5) {
    // Bão sét đêm cuối, bóng đen bao quanh rực mắt đỏ, đèn căn cứ chớp loạn
    const shake = t > 4.1 && t < 5.0 ? 11 : 2.5;
    applyShake(ctx, shake, t);
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#040814');
    sky.addColorStop(1, '#10182b');
    ctx.fillStyle = sky;
    ctx.fillRect(-20, -20, w + 40, h + 40);

    drawFogBands(ctx, w, h, t, 'rgba(148,163,184,0.12)', 45);
    const flicker = Math.sin(t * 28) > -0.3;
    drawBaseSilhouette(ctx, w * 0.5, h * 0.67, flicker ? '#fbbf24' : '#334155', '#151e2e');

    // Tia sét xé ngang bầu trời
    if (Math.sin(t * 3.7) > 0.78 || (t > 4.15 && t < 4.55)) {
      drawLightning(ctx, w * (0.28 + Math.sin(t * 7) * 0.2), 0, w * 0.5, h * 0.58, '#bae6fd');
      ctx.fillStyle = 'rgba(224,242,254,0.22)';
      ctx.fillRect(0, 0, w, h);
    }

    // 8 bóng đen bao vây tiến sát dần
    const close = t / 8.5;
    for (let i = 0; i < 8; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const sx = w * 0.5 + side * (w * 0.42 - close * w * 0.14 + (i % 4) * 28);
      drawShadowFigure(ctx, sx, h * 0.68 + (i % 3) * 14, 1.05 + (i % 2) * 0.2, t, '#ff2a3c', true);
    }
  } else if (t < 16.5) {
    // CAO TRÀO: Cột phong ấn phóng lên bầu trời, 3 sóng xung kích vàng-xanh quét sạch quái vật!
    const p = (t - 8.5) / 8;
    const shake = p < 0.35 ? 16 * (1 - p * 2.2) : 2.5;
    applyShake(ctx, Math.max(0, shake), t);

    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#04122b');
    sky.addColorStop(1, '#0c294a');
    ctx.fillStyle = sky;
    ctx.fillRect(-30, -30, w + 60, h + 60);

    // Tia sáng mặt trời/phong ấn quay tỏa tròn
    drawLightRays(ctx, w * 0.5, h * 0.6, 18, Math.max(w, h) * 0.9, 'rgba(56,189,248,0.2)', t * 0.45);
    drawBaseSilhouette(ctx, w * 0.5, h * 0.69, '#7dd3fc', '#152236');

    // Cột sáng siêu năng lượng trung tâm
    const beamW = 36 + Math.sin(t * 24) * 14 + (1 - p) * 28;
    const beamGrad = ctx.createLinearGradient(w * 0.5 - beamW, 0, w * 0.5 + beamW, 0);
    beamGrad.addColorStop(0, 'rgba(56,189,248,0)');
    beamGrad.addColorStop(0.5, 'rgba(255,255,255,0.92)');
    beamGrad.addColorStop(1, 'rgba(56,189,248,0)');
    ctx.fillStyle = beamGrad;
    ctx.fillRect(w * 0.5 - beamW, 0, beamW * 2, h * 0.72);

    // 3 vòng sóng xung kích nối tiếp
    drawShockwave(ctx, w * 0.5, h * 0.6, p, Math.hypot(w, h) * 0.85, '#fde68a', 18);
    if (p > 0.14) drawShockwave(ctx, w * 0.5, h * 0.6, (p - 0.14) * 1.15, Math.hypot(w, h) * 0.8, '#38bdf8', 12);
    if (p > 0.28) drawShockwave(ctx, w * 0.5, h * 0.6, (p - 0.28) * 1.25, Math.hypot(w, h) * 0.7, '#ffffff', 8);

    // Hạt nổ tỏa ra khắp màn hình
    drawEmberBurst(ctx, w * 0.5, h * 0.6, p, Math.min(w, h) * 0.85, '#fde68a', '#38bdf8');

    // Quái vật bị đánh bay và tan rã thành bụi sáng
    const alpha = Math.max(0, 1 - p * 1.35);
    if (alpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = alpha;
      drawShadowFigure(ctx, w * 0.25 - p * 180, h * 0.67 - p * 35, 1.3, t, '#fca5a5', true);
      drawShadowFigure(ctx, w * 0.75 + p * 180, h * 0.67 - p * 35, 1.3, t, '#fca5a5', true);
      ctx.restore();
    }

    // Chớp sáng trắng vàng mở màn
    if (p < 0.16) {
      ctx.fillStyle = `rgba(255,250,220,${(1 - p / 0.16) * 0.9})`;
      ctx.fillRect(0, 0, w, h);
    }
  } else if (t < 22.5) {
    // Khoảng lặng hồi hộp → ánh bình minh hửng dần
    const p = (t - 16.5) / 6;
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#050a14');
    grad.addColorStop(0.65, '#0e1d36');
    grad.addColorStop(1, `rgba(251, 191, 36, ${p * 0.42})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    drawStars(ctx, w, h * 0.65, t, 1 - p * 0.7);
  } else if (t < 38.5) {
    // Bình minh rực rỡ, tia nắng xoay, tàu di cư lao xuống qua biển lửa hạ cánh mạnh!
    const p = (t - 22.5) / 16;
    const landingImpact = t >= 35.2 && t < 36.2 ? (1 - (t - 35.2)) * 14 : 0;
    applyShake(ctx, landingImpact, t);

    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.66);
    sky.addColorStop(0, '#0c4a6e');
    sky.addColorStop(0.5, '#38bdf8');
    sky.addColorStop(1, '#fef08a');
    ctx.fillStyle = sky;
    ctx.fillRect(-20, -20, w + 40, h + 40);

    const sunY = h * (0.56 - p * 0.16);
    drawLightRays(ctx, w * 0.5, sunY, 14, w * 0.65, 'rgba(254,240,138,0.22)', t * 0.16);
    const sunHalo = ctx.createRadialGradient(w * 0.5, sunY, 12, w * 0.5, sunY, 180);
    sunHalo.addColorStop(0, 'rgba(255,255,230,0.98)');
    sunHalo.addColorStop(0.45, 'rgba(253,224,71,0.55)');
    sunHalo.addColorStop(1, 'rgba(253,224,71,0)');
    ctx.fillStyle = sunHalo;
    ctx.beginPath();
    ctx.arc(w * 0.5, sunY, 180, 0, Math.PI * 2);
    ctx.fill();

    // Đồi cỏ xanh & hồ lấp lánh
    ctx.fillStyle = '#14532d';
    ctx.fillRect(0, h * 0.62, w, h * 0.38);
    ctx.fillStyle = '#166534';
    ctx.fillRect(0, h * 0.66, w, h * 0.34);
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.ellipse(w * 0.28, h * 0.78, w * 0.2, h * 0.065, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(254,240,138,${0.32 + Math.sin(t * 4) * 0.1})`;
    ctx.fillRect(w * 0.2, h * 0.76, w * 0.16, 4);

    // Đàn chim vỗ cánh
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.6;
    for (let i = 0; i < 8; i++) {
      const bx = ((w * 0.08 + i * 95 + t * 44) % (w + 120)) - 60;
      const by = h * 0.2 + (i % 4) * 24 + Math.sin(t * 8 + i) * 7;
      const wing = Math.sin(t * 14 + i * 1.2) * 8;
      ctx.beginPath();
      ctx.moveTo(bx - 12, by + wing);
      ctx.quadraticCurveTo(bx - 5, by - 5, bx, by);
      ctx.quadraticCurveTo(bx + 5, by - 5, bx + 12, by + wing);
      ctx.stroke();
    }

    // Mưa nắng lấp lánh
    ctx.fillStyle = 'rgba(224,242,254,0.5)';
    for (let i = 0; i < 70; i++) {
      ctx.fillRect((i * 73) % w, (i * 97 + t * 310) % h, 2, 13);
    }

    // Tàu di cư rực lửa hạ cánh xuống căn cứ (giây 29 -> 35.3)
    if (t >= 29) {
      const lp = Math.min(1, (t - 29) / 6.3);
      const eased = 1 - Math.pow(1 - lp, 2.4);
      const shipY = h * 0.05 + eased * (h * 0.56);

      // Vệt lửa khí quyển bùng cháy sau đuôi tàu
      if (lp < 0.98) {
        const flame = ctx.createLinearGradient(0, shipY - 120, 0, shipY + 120);
        flame.addColorStop(0, 'rgba(251,146,60,0)');
        flame.addColorStop(0.7, 'rgba(251,146,60,0.65)');
        flame.addColorStop(1, 'rgba(254,240,138,0.95)');
        ctx.fillStyle = flame;
        ctx.beginPath();
        ctx.moveTo(w * 0.5 - 52, shipY + 10);
        ctx.lineTo(w * 0.5, shipY + 115 + Math.sin(t * 42) * 18);
        ctx.lineTo(w * 0.5 + 52, shipY + 10);
        ctx.fill();
      }
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(w * 0.5, shipY - 104);
      ctx.lineTo(w * 0.5 + 52, shipY + 12);
      ctx.lineTo(w * 0.5 - 52, shipY + 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(w * 0.5 - 12, shipY - 56, 24, 16);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(w * 0.5 - 32, shipY - 18, 64, 8);

      // Sóng bụi vàng bùng nổ khi chạm đất
      if (t >= 35.2) {
        const sp = Math.min(1, (t - 35.2) / 1.8);
        drawShockwave(ctx, w * 0.5, h * 0.64, sp, w * 0.55, '#fde68a', 14);
        drawEmberBurst(ctx, w * 0.5, h * 0.64, sp, w * 0.36, '#fde68a', '#fb923c');
      }
    }
  } else {
    // Cảnh kết: Thành phố xanh rực sáng dưới cực quang & title bùng nổ hào quang
    const p = (t - 38.5) / 13.5;
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#071426');
    sky.addColorStop(0.52, '#0c4a6e');
    sky.addColorStop(1, '#14532d');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Dải cực quang xanh lục uốn lượn
    drawAurora(ctx, w, h * 0.48, t, 'rgba(52,211,153,0.34)', 'rgba(56,189,248,0.28)');
    drawStars(ctx, w, h * 0.55, t, 0.85);

    // Thành phố tương lai sáng đèn ấm áp
    for (let i = 0; i < 14; i++) {
      const bx = w * 0.08 + i * (w * 0.062);
      const bh = 74 + ((i * 41) % 112);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(bx, h * 0.66 - bh, 42, bh);
      ctx.fillStyle = '#fde68a';
      for (let wy = 14; wy < bh - 12; wy += 16) {
        if ((i + wy) % 3 !== 0) {
          ctx.fillRect(bx + 8, h * 0.66 - bh + wy, 6, 6);
          ctx.fillRect(bx + 24, h * 0.66 - bh + wy, 6, 6);
        }
      }
    }
    ctx.fillStyle = '#166534';
    ctx.fillRect(0, h * 0.66, w, h * 0.34);

    // Hạt đom đóm xanh vàng bay lên trời
    for (let i = 0; i < 42; i++) {
      const fx = (i * 89 + Math.sin(t + i) * 32) % w;
      const fy = h * 0.9 - ((t * 36 + i * 27) % (h * 0.72));
      ctx.fillStyle = i % 2 === 0 ? 'rgba(253,224,71,0.75)' : 'rgba(52,211,153,0.75)';
      ctx.fillRect(fx, fy, 3.5, 3.5);
    }

    drawEpicTitle(
      ctx,
      w * 0.5,
      h * 0.32,
      'NEW EARTH: TÍN HIỆU CUỐI CÙNG',
      'KẾT 1 – BÌNH MINH CỦA NHÂN LOẠI',
      '#34d399',
      Math.min(1, p * 3.5),
      t,
      false
    );
  }
}

/* ==================== KẾT 2: TÍN HIỆU CUỐI CÙNG ==================== */
function drawBadEnding(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
  if (t < 8.5) {
    // Báo động đỏ chớp giật, tia lửa điện phát nổ quanh căn cứ!
    const knockBoom = (t < 0.7 || (t > 5.0 && t < 5.7)) ? 14 : 3.5;
    applyShake(ctx, knockBoom, t);
    ctx.fillStyle = '#060204';
    ctx.fillRect(-20, -20, w + 40, h + 40);
    const alarm = Math.pow(Math.sin(t * 7.5) * 0.5 + 0.5, 1.5);
    ctx.fillStyle = `rgba(220,38,38,${alarm * 0.48})`;
    ctx.fillRect(0, 0, w, h);

    drawBaseSilhouette(ctx, w * 0.5, h * 0.67, alarm > 0.45 ? '#ef4444' : '#450a0a', '#16070a');
    drawShockwave(ctx, w * 0.5, h * 0.65, (t % 1.4) / 1.4, w * 0.55, '#ef4444', 6);
    if (t > 2.9 && t < 5.8) {
      drawEmberBurst(ctx, w * 0.5 + Math.sin(t * 11) * 90, h * 0.62, ((t - 2.9) * 1.4) % 1, 220, '#fde047', '#ef4444');
    }
    drawScanlines(ctx, w, h, 0.25);
    drawStaticNoise(ctx, w, h, 0.18);
  } else if (t < 17.5) {
    // Hành lang rượt đuổi cực căng, đèn pin chập chờn, bóng đen lao sát!
    const p = (t - 8.5) / 9;
    applyShake(ctx, 6 + p * 10, t);
    ctx.fillStyle = '#040204';
    ctx.fillRect(-30, -30, w + 60, h + 60);

    // Các khung hành lang zoom lao tới
    for (let i = 0; i < 6; i++) {
      const z = ((t * 1.9 + i * 0.2) % 1);
      const rw = w * (0.18 + z * 0.92);
      const rh = h * (0.18 + z * 0.85);
      ctx.strokeStyle = `rgba(127,29,29,${0.25 + z * 0.5})`;
      ctx.lineWidth = 3 + z * 4;
      ctx.strokeRect((w - rw) * 0.5, (h - rh) * 0.5, rw, rh);
    }

    // Đèn pin chập chờn yếu dần
    const lightOn = Math.sin(t * 34) > -0.55;
    if (lightOn) {
      const r = Math.max(90, 320 - p * 190);
      const cone = ctx.createRadialGradient(w * 0.5, h * 0.5, 10, w * 0.5, h * 0.5, r);
      cone.addColorStop(0, 'rgba(254,240,138,0.38)');
      cone.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = cone;
      ctx.fillRect(0, 0, w, h);
    }

    // Bóng đen khổng lồ lao vào từ hai bên và chính giữa
    drawShadowFigure(ctx, w * (0.18 + p * 0.16), h * 0.66, 1.2 + p * 0.8, t, '#ff2a3c', true);
    drawShadowFigure(ctx, w * (0.82 - p * 0.16), h * 0.66, 1.2 + p * 0.8, t, '#ff2a3c', true);
    if (p > 0.55) {
      drawShadowFigure(ctx, w * 0.5, h * 0.69, 1.1 + (p - 0.55) * 3.2, t, '#ff2a3c', true);
    }
    drawScanlines(ctx, w, h, 0.28);
  } else if (t < 19.4) {
    // CAO TRÀO: Jumpscare xé màn hình + kính vỡ + sét đỏ!
    const phase = Math.min(1, (t - 17.5) / 1.3);
    applyShake(ctx, 22, t);
    drawJumpscare(ctx, w, h, 'stalker', phase);
    drawGlassCracks(ctx, w, h, '#fca5a5', 0.85);
    if (phase < 0.25) {
      ctx.fillStyle = 'rgba(255,40,40,0.45)';
      ctx.fillRect(0, 0, w, h);
    }
  } else if (t < 21.5) {
    // Cắt phụt đen kịt — im lặng nghẹt thở
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, h);
  } else if (t < 43.0) {
    // CCTV xanh rợn, kính nứt, vệt nhiễu VHS cuộn ngang, bóng đen lướt sát ống kính!
    const p = (t - 21.5) / 21.5;
    ctx.fillStyle = '#07120e';
    ctx.fillRect(0, 0, w, h);
    drawBaseSilhouette(ctx, w * 0.5, h * 0.68, '#1e3a2f', '#0d1a14');
    // Dấu chân dài kéo vào sương mù
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    for (let i = 0; i < 11; i++) {
      ctx.fillRect(w * 0.48 + i * 24, h * 0.7 + i * 7, 18, 7);
    }
    // Bóng đen lướt sát camera giây 28-30
    if (t > 27.5 && t < 30.2) {
      const sp = (t - 27.5) / 2.7;
      drawShadowFigure(ctx, w * (0.1 + sp * 0.85), h * 0.9, 2.8, t, '#ff2a3c', true);
    }
    // Sóng radar/ping radio
    const pingP = (t % 4) / 4;
    if (t > 30) {
      drawShockwave(ctx, w * 0.5, h * 0.44, pingP, w * 0.4, '#34d399', 4);
    }
    // Thanh cuộn VHS glitch
    const bandY = (t * 210) % h;
    ctx.fillStyle = 'rgba(226,232,240,0.14)';
    ctx.fillRect(0, bandY, w, 24);
    drawGlassCracks(ctx, w, h, 'rgba(226,232,240,0.45)', 0.5);
    drawScanlines(ctx, w, h, 0.32);
    drawStaticNoise(ctx, w, h, 0.24 + (Math.sin(t * 9) > 0.75 ? 0.22 : 0));

    ctx.fillStyle = Math.sin(t * 6) > 0 ? '#ef4444' : '#7f1d1d';
    ctx.beginPath();
    ctx.arc(46, 76, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 16px "JetBrains Mono", monospace';
    ctx.fillText(`CAM-02 · TÍN HIỆU SUY GIẢM ${Math.max(0, Math.round(100 - p * 98))}%`, 66, 82);
  } else {
    // Màn kết glitch đỏ bùng nổ!
    applyShake(ctx, 5, t);
    ctx.fillStyle = '#030102';
    ctx.fillRect(-20, -20, w + 40, h + 40);
    drawGlassCracks(ctx, w, h, 'rgba(239,68,68,0.48)', 0.65);
    drawStaticNoise(ctx, w, h, 0.22);
    drawScanlines(ctx, w, h, 0.36);
    drawEpicTitle(
      ctx,
      w * 0.5,
      h * 0.45,
      'MẤT TÍN HIỆU TIÊN PHONG',
      'KẾT 2 – TÍN HIỆU CUỐI CÙNG',
      '#ef4444',
      1,
      t,
      true
    );
  }
}

/* ==================== KẾT 3: GIẤC NGỦ VĨNH CỬU ==================== */
function drawChoiceEnding(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  if (t < 9) {
    sky.addColorStop(0, '#0f172a');
    sky.addColorStop(0.55, '#1e293b');
    sky.addColorStop(1, '#451a03');
  } else {
    sky.addColorStop(0, '#0c1320');
    sky.addColorStop(0.65, '#334155');
    sky.addColorStop(1, '#1e293b');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(-20, -20, w + 40, h + 40);

  if (t < 9) {
    // Cỗ máy khí quyển gầm vang, tia điện hổ phách phóng ra trước khi bị tắt
    applyShake(ctx, 3 + Math.sin(t * 20) * 1.5, t);
    drawLightRays(ctx, w * 0.5, h * 0.62, 12, w * 0.5, 'rgba(251,191,36,0.18)', -t * 0.25);
    drawBaseSilhouette(ctx, w * 0.5, h * 0.67, '#fbbf24', '#1e293b');
    drawEmberBurst(ctx, w * 0.5, h * 0.64, (t * 0.55) % 1, 240, '#fde68a', '#f59e0b');
  } else if (t < 18) {
    // CAO TRÀO: Sóng băng xám lạnh bùng nổ từ máy tắt, đóng băng toàn bộ bầu trời & sương mù cuộn tràn!
    const p = (t - 9) / 9;
    applyShake(ctx, p < 0.22 ? 12 * (1 - p / 0.22) : 1.5, t);
    drawBaseSilhouette(ctx, w * 0.5, h * 0.68, p < 0.35 ? '#fbbf24' : '#475569', '#1e293b');
    drawShockwave(ctx, w * 0.5, h * 0.62, p, Math.hypot(w, h) * 0.85, '#94a3b8', 16);
    drawFogBands(ctx, w, h, t, `rgba(148,163,184,${0.18 + p * 0.25})`, 65);
    drawEmberBurst(ctx, w * 0.5, h * 0.62, p, Math.min(w, h) * 0.72, '#cbd5e1', '#64748b');
    if (p < 0.14) {
      ctx.fillStyle = `rgba(226,232,240,${(1 - p / 0.14) * 0.65})`;
      ctx.fillRect(0, 0, w, h);
    }
  } else {
    // Mái vòm năng lượng kính khép kín rực ấm giữa bão tuyết xám lạnh & bóng đen đứng lặng ngoài xa
    const p = (t - 18) / 32;
    drawFogBands(ctx, w, h, t, 'rgba(148,163,184,0.2)', 38);

    const domeR = Math.min(250, w * 0.28);
    const domeGlow = ctx.createRadialGradient(w * 0.5, h * 0.68, 20, w * 0.5, h * 0.68, domeR * 1.25);
    domeGlow.addColorStop(0, 'rgba(251,191,36,0.34)');
    domeGlow.addColorStop(0.75, 'rgba(251,191,36,0.12)');
    domeGlow.addColorStop(1, 'rgba(251,191,36,0)');
    ctx.fillStyle = domeGlow;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.69, domeR * 1.25, Math.PI, 0);
    ctx.fill();

    // Viền lưới mái vòm kính
    ctx.strokeStyle = 'rgba(226,232,240,0.6)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.69, domeR, Math.PI, 0);
    ctx.stroke();
    if (t < 21.5) {
      drawShockwave(ctx, w * 0.5, h * 0.69, (t - 18) / 3.5, domeR * 1.6, '#fde68a', 6);
    }
    drawBaseSilhouette(ctx, w * 0.5, h * 0.69, '#fde68a', '#1e293b');

    // Bóng đen khổng lồ xa xa ngoài vòm
    ctx.save();
    ctx.globalAlpha = t < 27 ? 0.92 : 0.48;
    drawShadowFigure(ctx, w * 0.85, h * 0.69, 0.95, t, '#94a3b8', true);
    ctx.restore();

    if (t >= 34) {
      drawEpicTitle(
        ctx,
        w * 0.5,
        h * 0.3,
        'CHIẾC LỒNG KÍNH AN TOÀN',
        'KẾT 3 – GIẤC NGỦ VĨNH CỬU',
        '#fbbf24',
        Math.min(1, (t - 34) / 2.2),
        t,
        false
      );
    }
    void p;
  }

  // Bão tuyết xám bay chéo mượt mà
  ctx.fillStyle = 'rgba(226,232,240,0.45)';
  for (let i = 0; i < 85; i++) {
    const sx = (i * 89 + t * (48 + (i % 4) * 20)) % w;
    const sy = (i * 53 + t * (55 + (i % 3) * 18)) % h;
    ctx.fillRect(sx, sy, 2.5 + (i % 2), 2.5 + (i % 2));
  }
}

/* ==================== KẾT BÍ MẬT: VÒNG LẶP DI CƯ ==================== */
function drawSecretEnding(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
  if (t < 19) {
    // Mở cổng Lõi Hành Tinh — xác tàu cổ đại bùng tia sét năng lượng & vòng xoáy ký ức!
    const p = t / 19;
    applyShake(ctx, t < 1.2 || (t > 9.3 && t < 10.6) ? 14 : 2.5, t);
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#040a18');
    bg.addColorStop(1, '#082c4b');
    ctx.fillStyle = bg;
    ctx.fillRect(-25, -25, w + 50, h + 50);

    drawStars(ctx, w, h, t, 0.9);
    drawLightRays(ctx, w * 0.5, h * 0.52, 16, Math.max(w, h) * 0.72, 'rgba(56,189,248,0.22)', t * 0.35);

    // 3 vòng năng lượng đồng tâm xoay
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.translate(w * 0.5, h * 0.52);
      ctx.rotate(t * (i % 2 === 0 ? 0.8 : -0.65));
      ctx.strokeStyle = i === 1 ? 'rgba(253,224,71,0.58)' : 'rgba(56,189,248,0.68)';
      ctx.lineWidth = 4 - i * 0.8;
      ctx.setLineDash([28, 16]);
      ctx.beginPath();
      ctx.arc(0, 0, 118 + i * 52 + Math.sin(t * 3 + i) * 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Xác tàu cổ đại khổng lồ nghiêng phát sáng logo Trái Đất cũ
    ctx.save();
    ctx.translate(w * 0.5, h * 0.55);
    ctx.rotate(-0.2 + Math.sin(t * 0.8) * 0.02);
    ctx.fillStyle = '#334155';
    ctx.fillRect(-150, -38, 300, 76);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(-140, -28, 280, 14);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-18, -16, 36, 32);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(-8, -8, 16, 16);
    ctx.restore();

    if (t > 9.3) {
      const mp = Math.min(1, (t - 9.3) / 6);
      drawShockwave(ctx, w * 0.5, h * 0.52, mp, Math.hypot(w, h) * 0.78, '#7dd3fc', 12);
      drawEmberBurst(ctx, w * 0.5, h * 0.52, mp, Math.min(w, h) * 0.72, '#7dd3fc', '#fde68a');
    }
    if (p < 0.08) {
      ctx.fillStyle = `rgba(125,211,252,${(1 - p / 0.08) * 0.8})`;
      ctx.fillRect(0, 0, w, h);
    }
  } else {
    // Bình minh cực quang vàng-xanh huyền ảo: con người & sinh vật cổ đại hòa giải hai bên hồ gương!
    const p = Math.min(1, (t - 19) / 16);
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.65);
    sky.addColorStop(0, '#09152b');
    sky.addColorStop(0.5, '#0369a1');
    sky.addColorStop(1, '#fde68a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    drawAurora(ctx, w, h * 0.45, t, 'rgba(56,189,248,0.4)', 'rgba(253,224,71,0.3)');
    drawStars(ctx, w, h * 0.48, t, 0.75);

    const sunY = h * (0.58 - p * 0.12);
    drawLightRays(ctx, w * 0.5, sunY, 16, w * 0.62, 'rgba(186,230,253,0.22)', t * 0.18);
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(w * 0.5, sunY, 54, 0, Math.PI * 2);
    ctx.fill();

    // Hồ nước phản chiếu & bờ cỏ xanh
    ctx.fillStyle = '#0c4a6e';
    ctx.fillRect(0, h * 0.62, w, h * 0.38);
    ctx.fillStyle = 'rgba(253,224,71,0.28)';
    for (let i = 0; i < 6; i++) {
      ctx.fillRect(w * 0.44 - i * 12, h * 0.64 + i * 18, w * 0.12 + i * 24, 5);
    }
    ctx.fillStyle = '#14532d';
    ctx.fillRect(0, h * 0.62, w * 0.32, h * 0.38);
    ctx.fillRect(w * 0.68, h * 0.62, w * 0.32, h * 0.38);

    // Con người (trái) & hậu duệ biến đổi (phải)
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(w * 0.25, h * 0.55, 22, 44);
    ctx.beginPath();
    ctx.arc(w * 0.25 + 11, h * 0.52, 13, 0, Math.PI * 2);
    ctx.fill();
    drawShadowFigure(ctx, w * 0.73, h * 0.63, 1.28, t, '#7dd3fc', true);

    // Xoáy hạt ký ức xanh-vàng dâng lên trời giữa hồ
    for (let i = 0; i < 42; i++) {
      const ang = t * 1.6 + i * 0.45;
      const rad = 40 + (i % 5) * 32;
      const px = w * 0.5 + Math.cos(ang) * rad;
      const py = h * 0.62 - ((t * 42 + i * 19) % (h * 0.48));
      ctx.fillStyle = i % 2 === 0 ? '#7dd3fc' : '#fde68a';
      ctx.fillRect(px, py, 4.5, 4.5);
    }

    if (t >= 37.5) {
      drawShockwave(ctx, w * 0.5, h * 0.34, ((t - 37.5) % 4) / 4, w * 0.42, '#7dd3fc', 5);
      drawEpicTitle(
        ctx,
        w * 0.5,
        h * 0.31,
        'CHÚNG TA TÌM THẤY CHÍNH MÌNH',
        'KẾT BÍ MẬT – VÒNG LẶP DI CƯ',
        '#7dd3fc',
        Math.min(1, (t - 37.5) / 2.2),
        t,
        false
      );
    }
  }
}

/* ==================== KẾT ẨN: CHÂN TRỜI THỨ HAI ==================== */
function drawHiddenEnding(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
  const cx = w * 0.5;
  const cy = h * 0.5;

  if (t < 17.5) {
    // Pha 1: 3 đài đá tím đồng loạt nổ xung — khe nứt không gian xé toạc bầu trời
    const p = t / 17.5;
    applyShake(ctx, t < 1.6 || (t > 8.2 && t < 9.8) ? 15 : 3.2, t);
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#090218');
    bg.addColorStop(0.55, '#1e0b3f');
    bg.addColorStop(1, '#090414');
    ctx.fillStyle = bg;
    ctx.fillRect(-30, -30, w + 60, h + 60);

    drawStars(ctx, w, h, t, 0.95);
    drawFogBands(ctx, w, h, t, 'rgba(168,85,247,0.16)', 38);
    drawLightRays(ctx, cx, cy, 18, Math.max(w, h) * 0.78, 'rgba(232,121,249,0.2)', t * 0.45);

    // 3 trụ đá tím tỏa tia hội tụ vào tâm
    const pillarPos = [
      [w * 0.22, h * 0.72],
      [w * 0.78, h * 0.72],
      [cx, h * 0.84],
    ];
    for (const [px, py] of pillarPos) {
      ctx.strokeStyle = 'rgba(232,121,249,0.75)';
      ctx.lineWidth = 4 + Math.sin(t * 14) * 2;
      ctx.beginPath();
      ctx.moveTo(px, py - 24);
      ctx.lineTo(cx, cy);
      ctx.stroke();
      ctx.fillStyle = '#2e1065';
      ctx.fillRect(px - 10, py - 34, 20, 40);
      ctx.fillStyle = '#e879f9';
      ctx.fillRect(px - 5, py - 30, 10, 26);
    }

    // Khe nứt xoáy mở rộng dần theo p
    const riftW = 16 + p * 96 + Math.sin(t * 8) * 6;
    const riftH = 60 + p * 170;
    const riftGlow = ctx.createRadialGradient(cx, cy, 10, cx, cy, riftH * 1.15);
    riftGlow.addColorStop(0, '#fdf4ff');
    riftGlow.addColorStop(0.3, 'rgba(232,121,249,0.85)');
    riftGlow.addColorStop(0.68, 'rgba(126,34,206,0.38)');
    riftGlow.addColorStop(1, 'rgba(9,2,24,0)');
    ctx.fillStyle = riftGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, riftH * 1.15, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#140328';
    ctx.beginPath();
    ctx.ellipse(cx, cy, riftW, riftH, Math.sin(t * 0.7) * 0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f0abfc';
    ctx.lineWidth = 4;
    ctx.stroke();

    if (t > 8.2) {
      const mp = Math.min(1, (t - 8.2) / 5);
      drawShockwave(ctx, cx, cy, mp, Math.hypot(w, h) * 0.78, '#e879f9', 10);
      drawEmberBurst(ctx, cx, cy, mp, Math.min(w, h) * 0.68, '#f0abfc', '#38bdf8');
      drawStaticNoise(ctx, w, h, Math.max(0, 0.25 - mp * 0.2));
    }
    if (p < 0.09) {
      ctx.fillStyle = `rgba(240,171,252,${(1 - p / 0.09) * 0.85})`;
      ctx.fillRect(0, 0, w, h);
    }
  } else {
    // Pha 2: Cầu ánh sáng tím mở sang Trái Đất thứ hai xanh biếc rực sáng cực quang
    const p = Math.min(1, (t - 17.5) / 14);
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#090320');
    sky.addColorStop(0.45, '#3b0764');
    sky.addColorStop(0.76, '#0c4a6e');
    sky.addColorStop(1, '#022c22');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    drawStars(ctx, w, h * 0.75, t, 0.9);
    drawAurora(ctx, w, h * 0.42, t, 'rgba(232,121,249,0.42)', 'rgba(56,189,248,0.34)');

    // Chớp sáng chuyển cảnh khi bước qua khe nứt
    if (t < 19.2) {
      const fp = 1 - (t - 17.5) / 1.7;
      ctx.fillStyle = `rgba(253,244,255,${fp * 0.92})`;
      ctx.fillRect(0, 0, w, h);
    }

    // Trái Đất thứ hai lơ lửng phía chân trời
    const planetY = h * (0.44 - p * 0.06);
    const planetR = Math.min(w, h) * (0.16 + p * 0.04);
    drawLightRays(ctx, cx, planetY, 16, planetR * 3.1, 'rgba(232,121,249,0.22)', t * 0.2);

    const halo = ctx.createRadialGradient(cx, planetY, planetR * 0.75, cx, planetY, planetR * 1.45);
    halo.addColorStop(0, 'rgba(125,211,252,0.55)');
    halo.addColorStop(0.6, 'rgba(232,121,249,0.28)');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, planetY, planetR * 1.45, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, planetY, planetR, 0, Math.PI * 2);
    ctx.clip();
    const ocean = ctx.createRadialGradient(cx - planetR * 0.3, planetY - planetR * 0.3, 10, cx, planetY, planetR);
    ocean.addColorStop(0, '#38bdf8');
    ocean.addColorStop(0.65, '#0369a1');
    ocean.addColorStop(1, '#082f49');
    ctx.fillStyle = ocean;
    ctx.fillRect(cx - planetR, planetY - planetR, planetR * 2, planetR * 2);

    // Lục địa xanh trôi chậm
    ctx.fillStyle = '#34d399';
    const drift = Math.sin(t * 0.25) * 18;
    ctx.beginPath();
    ctx.ellipse(cx - planetR * 0.22 + drift, planetY - planetR * 0.1, planetR * 0.36, planetR * 0.2, 0.3, 0, Math.PI * 2);
    ctx.ellipse(cx + planetR * 0.28 + drift, planetY + planetR * 0.18, planetR * 0.3, planetR * 0.22, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(cx - planetR, planetY - planetR * 0.42, planetR * 2, 10);
    ctx.fillRect(cx - planetR, planetY + planetR * 0.32, planetR * 2, 8);
    ctx.restore();

    // Vòng cổng sao nghiêng bao quanh hành tinh
    ctx.save();
    ctx.translate(cx, planetY);
    ctx.rotate(-0.18);
    ctx.strokeStyle = 'rgba(240,171,252,0.72)';
    ctx.lineWidth = 4;
    ctx.setLineDash([22, 14]);
    ctx.beginPath();
    ctx.ellipse(0, 0, planetR * 1.42, planetR * 0.38, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Cầu ánh sáng nối người chơi tiến thẳng về phía Trái Đất thứ hai
    const bridgeGrad = ctx.createLinearGradient(cx, h, cx, planetY + planetR * 0.7);
    bridgeGrad.addColorStop(0, 'rgba(232,121,249,0.75)');
    bridgeGrad.addColorStop(0.55, 'rgba(168,85,247,0.48)');
    bridgeGrad.addColorStop(1, 'rgba(125,211,252,0.18)');
    ctx.fillStyle = bridgeGrad;
    ctx.beginPath();
    ctx.moveTo(cx - 190, h);
    ctx.lineTo(cx + 190, h);
    ctx.lineTo(cx + 34, planetY + planetR * 0.72);
    ctx.lineTo(cx - 34, planetY + planetR * 0.72);
    ctx.closePath();
    ctx.fill();

    // Bóng dáng phi hành gia bước đi trên cầu ánh sáng
    const walkY = h * 0.86 - p * h * 0.14;
    const walkS = 1.25 - p * 0.45;
    ctx.save();
    ctx.translate(cx, walkY);
    ctx.scale(walkS, walkS);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-10, -40, 20, 40);
    ctx.beginPath();
    ctx.arc(0, -48, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f0abfc';
    ctx.fillRect(-6, -52, 12, 6);
    ctx.restore();

    // Hạt sao tím & xanh bay ngược lên trời
    for (let i = 0; i < 46; i++) {
      const s = BURST_SEEDS[i];
      const py = h - ((t * 58 + i * 27) % (h * 0.85));
      const px = cx + Math.cos(s.angle + t * 0.4) * (w * 0.45 * s.phase + 25);
      ctx.fillStyle = i % 3 === 0 ? '#f0abfc' : i % 3 === 1 ? '#7dd3fc' : '#fef08a';
      ctx.globalAlpha = 0.75;
      ctx.fillRect(px, py, s.size * 0.9, s.size * 0.9);
    }
    ctx.globalAlpha = 1;

    if (t >= 35.5) {
      drawShockwave(ctx, cx, h * 0.3, ((t - 35.5) % 4) / 4, w * 0.45, '#e879f9', 6);
      drawEpicTitle(
        ctx,
        cx,
        h * 0.28,
        'NGOÀI MỌI VÒNG LẶP DI CƯ',
        'KẾT ẨN – CHÂN TRỜI THỨ HAI',
        '#e879f9',
        Math.min(1, (t - 35.5) / 2.2),
        t,
        t < 37.2
      );
    }
  }
}

/* ==================== CÁC HIỆU ỨNG VFX DÙNG CHUNG ==================== */
function applyShake(ctx: CanvasRenderingContext2D, amount: number, t: number): void {
  if (amount <= 0.1) return;
  const dx = Math.sin(t * 91.3) * amount;
  const dy = Math.cos(t * 77.9) * amount;
  ctx.translate(dx, dy);
}

function drawShockwave(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  progress: number,
  maxRadius: number,
  color: string,
  lineWidth: number
): void {
  if (progress <= 0 || progress >= 1) return;
  ctx.save();
  ctx.globalAlpha = Math.max(0, 1 - progress);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, lineWidth * (1 - progress * 0.65));
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(8, progress * maxRadius), 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawLightRays(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  count: number,
  len: number,
  color: string,
  rotation: number
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a - 0.08) * len, Math.sin(a - 0.08) * len);
    ctx.lineTo(Math.cos(a + 0.08) * len, Math.sin(a + 0.08) * len);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawEmberBurst(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  progress: number,
  maxDist: number,
  colorA: string,
  colorB: string
): void {
  ctx.save();
  BURST_SEEDS.forEach((s, i) => {
    const dist = ((progress + s.phase) % 1) * maxDist * (0.45 + (s.speed / 550));
    const x = cx + Math.cos(s.angle) * dist;
    const y = cy + Math.sin(s.angle) * dist;
    const a = Math.max(0, 1 - dist / maxDist);
    ctx.globalAlpha = a;
    ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
    ctx.fillRect(x, y, s.size, s.size);
  });
  ctx.restore();
}

function drawAurora(
  ctx: CanvasRenderingContext2D,
  w: number,
  baseY: number,
  t: number,
  color1: string,
  color2: string
): void {
  ctx.save();
  for (let b = 0; b < 2; b++) {
    ctx.fillStyle = b === 0 ? color1 : color2;
    ctx.beginPath();
    ctx.moveTo(0, baseY);
    for (let x = 0; x <= w; x += 28) {
      const y = baseY - 60 + Math.sin(x * 0.006 + t * (1.2 + b * 0.4) + b * 2) * 38;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, baseY + 60);
    ctx.lineTo(0, baseY + 60);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawStars(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, alpha: number): void {
  if (alpha <= 0.02) return;
  ctx.save();
  for (const s of STARS) {
    const a = alpha * (0.45 + 0.55 * Math.sin(t * 2.4 + s.twinkle));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect((s.x / 1000) * w, (s.y / 1000) * h, s.size, s.size);
  }
  ctx.restore();
}

function drawLightning(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 18;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  const steps = 8;
  for (let i = 1; i < steps; i++) {
    const p = i / steps;
    ctx.lineTo(x1 + (x2 - x1) * p + (Math.random() - 0.5) * 60, y1 + (y2 - y1) * p);
  }
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

function drawFogBands(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  color: string,
  speed: number
): void {
  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i < 4; i++) {
    const x = ((t * speed * (0.6 + i * 0.25) + i * 260) % (w + 480)) - 240;
    const y = h * (0.52 + i * 0.09);
    ctx.beginPath();
    ctx.ellipse(x, y, 260, 44, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawGlassCracks(ctx: CanvasRenderingContext2D, w: number, h: number, color: string, alpha: number): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  const cx = w * 0.52;
  const cy = h * 0.46;
  const rays = [
    [0, 0, -280, -210], [0, 0, 260, -180], [0, 0, -320, 120],
    [0, 0, 310, 190], [0, 0, 80, -310], [0, 0, -90, 290],
  ];
  for (const [, , dx, dy] of rays) {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + dx * 0.45 + 14, cy + dy * 0.42 - 10);
    ctx.lineTo(cx + dx, cy + dy);
    ctx.stroke();
  }
  ctx.restore();
}

function drawScanlines(ctx: CanvasRenderingContext2D, w: number, h: number, alpha: number): void {
  ctx.save();
  ctx.fillStyle = `rgba(0,0,0,${alpha})`;
  for (let y = 0; y < h; y += 4) {
    ctx.fillRect(0, y, w, 1.5);
  }
  ctx.restore();
}

function drawEpicTitle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  topText: string,
  mainText: string,
  accent: string,
  alpha: number,
  t: number,
  glitch: boolean
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  const gx = glitch ? (Math.random() - 0.5) * 8 : 0;

  ctx.fillStyle = '#e2e8f0';
  ctx.font = `bold ${Math.min(26, Math.floor(cx * 0.055))}px "Oswald", sans-serif`;
  ctx.fillText(topText, cx + gx * 0.5, cy - 36);

  if (glitch) {
    ctx.fillStyle = 'rgba(56,189,248,0.65)';
    ctx.font = `bold ${Math.min(54, Math.floor(cx * 0.1))}px "Oswald", sans-serif`;
    ctx.fillText(mainText, cx + gx - 5, cy + 16);
    ctx.fillStyle = 'rgba(239,68,68,0.75)';
    ctx.fillText(mainText, cx - gx + 5, cy + 16);
  }
  ctx.shadowColor = accent;
  ctx.shadowBlur = 24 + Math.sin(t * 4) * 8;
  ctx.fillStyle = accent;
  ctx.font = `bold ${Math.min(54, Math.floor(cx * 0.1))}px "Oswald", sans-serif`;
  ctx.fillText(mainText, cx + gx, cy + 16);
  ctx.restore();
}

function drawBaseSilhouette(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  lightColor: string,
  bodyColor: string
): void {
  ctx.fillStyle = bodyColor;
  ctx.fillRect(cx - 126, cy - 54, 252, 58);
  ctx.fillRect(cx - 60, cy - 90, 120, 40);
  ctx.fillStyle = lightColor;
  ctx.fillRect(cx - 92, cy - 30, 30, 16);
  ctx.fillRect(cx - 15, cy - 72, 30, 18);
  ctx.fillRect(cx + 62, cy - 30, 30, 16);
}

function drawShadowFigure(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  t: number,
  eyeColor: string,
  glowEyes = false
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const sway = Math.sin(t * 3 + x * 0.01) * 3.5;
  ctx.fillStyle = '#06080d';
  ctx.fillRect(-10, -76 + sway, 20, 80);
  ctx.fillRect(-20, -56, 8, 56 + sway);
  ctx.fillRect(12, -56, 8, 56 - sway);
  ctx.beginPath();
  ctx.ellipse(0, -86 + sway, 13, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  if (glowEyes) {
    ctx.shadowColor = eyeColor;
    ctx.shadowBlur = 14;
  }
  ctx.fillStyle = eyeColor;
  ctx.fillRect(-6, -90 + sway, 4.5, 4.5);
  ctx.fillRect(2, -88 + sway, 4.5, 4.5);
  ctx.restore();
}

function drawStaticNoise(ctx: CanvasRenderingContext2D, w: number, h: number, alpha: number): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  for (let i = 0; i < 220; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#e2e8f0' : '#475569';
    ctx.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 18, 2);
  }
  ctx.restore();
}
