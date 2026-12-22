/**
 * Giao diện HUD & Modal tiếng Việt tối giản, rõ ràng cho "NEW EARTH: TÍN HIỆU CUỐI CÙNG"
 * - Chỉ hiển thị 3 chỉ số lớn: Khí quyển %, Ngày, Mảnh di vật
 * - 5 trái tim máu lớn + số thức ăn dự trữ
 * - 1 nhiệm vụ ngắn duy nhất + khoảng cách + 1 nút HÀNH ĐỘNG vàng duy nhất
 * - Kết nối tay cầm không dây riêng trên điện thoại (không hiển thị nút di chuyển đè lên màn hình máy tính)
 */

import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Flame,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Star,
  Volume2,
  VolumeX,
  X,
  Utensils,
  Sun,
  Moon,
  Sparkles,
  AlertTriangle,
  Award,
  Home,
  Lightbulb,
  LightbulbOff,
  Smartphone,
  Zap,
} from 'lucide-react';
import { MATERIALS, MATERIAL_LIST, getDifficultyConfig, type CraftRecipe } from '../game/crafting';
import { HIDDEN_NOTE_LINES, HIDDEN_NOTE_TITLE } from '../game/quests';
import type { AudioSettings, EndingType, HudSnapshot } from '../game/types';
import { CraftingModal } from './CraftingModal';
import { ENDING_META, EndingCutscene } from './EndingCutscene';
import { UnlockedEndingsModal } from './UnlockedEndingsModal';

interface GameHUDProps {
  hud: HudSnapshot;
  audio: AudioSettings;
  remoteConnected: boolean;
  craftingOpen: boolean;
  craftConfirmTick: number;
  onCraftingOpenChange: (open: boolean) => void;
  onAction: () => void;
  onEatFood: () => void;
  onUseFlare: () => void;
  onCraft: (recipe: CraftRecipe) => boolean;
  onToggleLights: () => void;
  onOpenRemotePairing: () => void;
  onPauseToggle: () => void;
  onRetryCheckpoint: () => void;
  onNewGame: () => void;
  onSkipTutorial: () => void;
  onUpdateAudio: (next: Partial<AudioSettings>) => void;
  onMarkLogsRead: () => void;
  onChooseEndingOption: (opt: 'continue' | 'stop' | 'decipher') => void;
  onToggleMute: () => void;
  onReturnMenu: () => void;
  onWatchEnding: (type: EndingType) => void;
  onCloseHiddenNote: () => void;
}

export function GameHUD({
  hud,
  audio,
  remoteConnected,
  craftingOpen,
  craftConfirmTick,
  onCraftingOpenChange,
  onAction,
  onEatFood,
  onUseFlare,
  onCraft,
  onToggleLights,
  onOpenRemotePairing,
  onPauseToggle,
  onRetryCheckpoint,
  onNewGame,
  onSkipTutorial,
  onUpdateAudio,
  onMarkLogsRead,
  onChooseEndingOption,
  onToggleMute,
  onReturnMenu,
  onWatchEnding,
  onCloseHiddenNote,
}: GameHUDProps) {
  const [showLogs, setShowLogs] = useState(false);
  const [showAudio, setShowAudio] = useState(false);
  const [showUnlockedEndings, setShowUnlockedEndings] = useState(false);
  const [endingCutsceneDone, setEndingCutsceneDone] = useState(false);
  const lastEndingType = useRef<EndingType | null>(null);
  const lastCraftTrigger = useRef(0);
  const diff = getDifficultyConfig(hud.difficulty);

  useEffect(() => {
    if (hud.screen === 'ENDING' && hud.endingType !== lastEndingType.current) {
      lastEndingType.current = hud.endingType;
      setEndingCutsceneDone(false);
      setShowUnlockedEndings(false);
    } else if (hud.screen !== 'ENDING') {
      lastEndingType.current = null;
    }
  }, [hud.screen, hud.endingType]);

  useEffect(() => {
    if (hud.openCraftingTrigger > 0 && hud.openCraftingTrigger !== lastCraftTrigger.current) {
      lastCraftTrigger.current = hud.openCraftingTrigger;
      onCraftingOpenChange(true);
    }
  }, [hud.openCraftingTrigger, onCraftingOpenChange]);

  if (hud.screen === 'ENDING' && hud.endingType) {
    if (!endingCutsceneDone) {
      return (
        <EndingCutscene
          endingType={hud.endingType}
          muted={audio.muted}
          onToggleMute={onToggleMute}
          onFinish={() => setEndingCutsceneDone(true)}
        />
      );
    }

    const meta = ENDING_META[hud.endingType];
    return (
      <div className="fixed inset-0 z-50 bg-black/88 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="max-w-2xl w-full bg-[#0d131d]/95 border border-slate-700/75 rounded-2xl p-6 sm:p-8 text-center shadow-2xl">
          <div className={`text-xs font-mono-data font-semibold tracking-[0.22em] ${meta.accent}`}>
            {meta.fullTitle}
          </div>
          <h2 className="mt-2 font-display text-4xl sm:text-5xl font-bold text-slate-100">
            {meta.title}
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
            {meta.summaryDesc}
          </p>

          <div className="mt-6 pt-5 border-t border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-4 font-mono-data">
            <div>
              <div className="text-xs text-slate-400">Ngày sống sót</div>
              <div className="text-2xl font-semibold text-slate-100">{hud.endingStats.days}/10</div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Khí quyển</div>
              <div className="text-2xl font-semibold text-emerald-400">{hud.endingStats.atmosphere}%</div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Di vật</div>
              <div className="text-2xl font-semibold text-amber-400">{hud.endingStats.relics}/3</div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Lần jumpscare</div>
              <div className="text-2xl font-semibold text-red-400">{hud.endingStats.jumpscares}</div>
            </div>
          </div>

          <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {hud.endingType === 'BAD' && (
              <button
                onClick={onRetryCheckpoint}
                className="sm:col-span-2 w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Chơi lại đầu Ngày {hud.day}</span>
              </button>
            )}
            <button
              onClick={onNewGame}
              className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Chơi lại từ đầu</span>
            </button>
            <button
              onClick={onReturnMenu}
              className="w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600/70 text-slate-100 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Home className="w-4 h-4" />
              <span>Về menu chính</span>
            </button>
            <button
              onClick={() => setShowUnlockedEndings(true)}
              className="sm:col-span-2 w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-amber-500/45 text-amber-200 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Award className="w-4 h-4 text-amber-400" />
              <span>Xem các kết thúc đã mở khóa ({hud.unlockedEndings.length}/5)</span>
            </button>
          </div>
        </div>

        {showUnlockedEndings && (
          <UnlockedEndingsModal
            unlocked={hud.unlockedEndings}
            onWatchEnding={(type) => {
              setShowUnlockedEndings(false);
              setEndingCutsceneDone(false);
              lastEndingType.current = type;
              onWatchEnding(type);
            }}
            onClose={() => setShowUnlockedEndings(false)}
          />
        )}
      </div>
    );
  }

  if (hud.screen === 'GAME_OVER') {
    return (
      <div className="fixed inset-0 z-50 bg-[#0b0406]/92 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#120a0d] border border-red-900/70 rounded-2xl p-8 text-center">
          <div className="text-xs font-mono-data tracking-[0.22em] text-red-400">MẤT TÍN HIỆU SINH HIỆU</div>
          <h2 className="mt-2 font-display text-5xl font-bold text-slate-100">Bạn đã ngã xuống</h2>
          <p className="mt-3 text-sm text-slate-300">
            Sinh vật cổ đại đã bắt kịp bạn ở Ngày {hud.day}. Hãy giữ ánh sáng đèn pin và thu hoạch thức ăn trong Nhà kính khi bị thương.
          </p>
          <div className="mt-7 flex flex-col gap-3">
            <button
              onClick={onRetryCheckpoint}
              className="w-full py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Chơi lại đầu Ngày {hud.day}</span>
            </button>
            <button
              onClick={onNewGame}
              className="w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm cursor-pointer"
            >
              Bắt đầu ván mới
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Viền đỏ nhấp nháy khi máu thấp (<= 2) */}
      {hud.lowHealth && hud.screen === 'PLAYING' && (
        <div
          className="fixed inset-0 pointer-events-none z-20 animate-low-health"
          style={{
            boxShadow: 'inset 0 0 110px 38px rgba(220, 38, 38, 0.72)',
          }}
        />
      )}

      {/* Viền tối / đỏ khi bị truy đuổi hoặc quái nổi điên */}
      {(hud.chased || hud.frenzyActive) && hud.screen === 'PLAYING' && (
        <div
          className="fixed inset-0 pointer-events-none z-20"
          style={{
            boxShadow: hud.frenzyActive
              ? 'inset 0 0 155px 56px rgba(185, 28, 28, 0.72)'
              : 'inset 0 0 140px 52px rgba(0, 0, 0, 0.75)',
          }}
        />
      )}

      {/* Banner khẩn cấp khi hết năng lượng, tắt đèn hoặc hỏng đèn ở Giai đoạn 3 */}
      {(hud.frenzyActive || hud.lampOutageActive || hud.energy <= 0) && hud.screen === 'PLAYING' && (
        <div className="fixed top-36 sm:top-36 left-1/2 -translate-x-1/2 z-30 max-w-xl w-[calc(100%-24px)] pointer-events-none">
          <div className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-red-950/90 border border-red-500/80 text-red-100 text-xs sm:text-sm font-bold tracking-wide text-center shadow-[0_0_24px_rgba(239,68,68,0.5)]">
            <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 animate-pulse" />
            <span>
              {hud.energy <= 0
                ? 'HẾT NĂNG LƯỢNG · ĐÈN TỰ TẮT — HÃY NHẶT THAN, DẦU, CỦI HOẶC PIN!'
                : 'ĐÈN TẮT / HỎNG · TẤT CẢ TỐI ĐEN · QUÁI VẬT ĐANG NỔI ĐIÊN — HÃY SỬA/BẬT ĐÈN!'}
            </span>
          </div>
        </div>
      )}

      {/* THANH TRÊN: 3 chỉ số lớn + trái tim máu + thức ăn dự trữ */}
      <div className="fixed top-3 left-3 right-3 z-30 flex items-start justify-between gap-2 sm:gap-3 pointer-events-none">
        {/* Bên trái: trái tim máu & thức ăn dự trữ */}
        <div className="flex flex-col gap-1.5 sm:gap-2 pointer-events-auto">
          <div className="flex items-center gap-1 sm:gap-1.5 bg-[#0a1019]/82 border border-slate-700/60 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl backdrop-blur-sm">
            {Array.from({ length: hud.maxHealth }).map((_, idx) => (
              <Heart
                key={idx}
                className={`w-4.5 h-4.5 sm:w-7 sm:h-7 transition-transform ${
                  idx < hud.health
                    ? 'fill-red-500 text-red-400 scale-100'
                    : 'fill-slate-800 text-slate-600 scale-90'
                }`}
              />
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={onEatFood}
              disabled={hud.foodReserve <= 0 || hud.health >= hud.maxHealth}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-mono-data transition-colors cursor-pointer ${
                hud.foodReserve > 0 && hud.health < hud.maxHealth
                  ? 'bg-emerald-950/90 border-emerald-500/70 text-emerald-200 hover:bg-emerald-900'
                  : 'bg-[#0a1019]/75 border-slate-700/50 text-slate-300 disabled:cursor-default'
              }`}
              title="Bấm để ăn thức ăn dự trữ (phím F)"
            >
              <Utensils className="w-3.5 h-3.5 text-emerald-400" />
              <span>Thức ăn: {hud.foodReserve}/{hud.maxFoodReserve}</span>
            </button>

            <button
              onClick={onUseFlare}
              disabled={hud.flares <= 0}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0a1019]/75 border border-orange-500/50 text-xs font-mono-data text-orange-200 hover:bg-orange-950/60 disabled:opacity-45 cursor-pointer disabled:cursor-default"
              title="Ném pháo sáng đẩy lùi quái vật (phím Q)"
            >
              <Flame className="w-3.5 h-3.5 text-orange-400" />
              <span>{hud.flares} (Q)</span>
            </button>

            <div
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-mono-data select-none ${
                hud.energy <= 0
                  ? 'bg-red-950/92 border-red-500 text-red-200 animate-pulse'
                  : hud.lowEnergy
                    ? 'bg-amber-950/88 border-amber-400 text-amber-200 animate-pulse'
                    : 'bg-[#0a1019]/80 border-sky-500/45 text-sky-200'
              }`}
              title="Năng lượng đèn căn cứ — nhặt Than đá, Thùng dầu, Củi khô hoặc Pin để nạp thêm!"
            >
              <Zap
                className={`w-3.5 h-3.5 shrink-0 ${
                  hud.energy <= 0
                    ? 'text-red-400'
                    : hud.lowEnergy
                      ? 'text-amber-300'
                      : 'text-sky-400'
                }`}
              />
              <div className="w-12 sm:w-16 h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all duration-200 ${
                    hud.energy <= 20
                      ? 'bg-red-500'
                      : hud.energy <= 50
                        ? 'bg-amber-400'
                        : 'bg-sky-400'
                  }`}
                  style={{ width: `${Math.max(0, Math.min(100, hud.energy))}%` }}
                />
              </div>
              <span className="min-w-[2.2rem] text-right font-semibold">{hud.energy}%</span>
            </div>
          </div>

          {/* Thanh nguyên liệu hiện có (chỉ đọc — tới Bàn chế tạo để chế tạo) */}
          <div
            className="self-start flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-[#0a1019]/78 border border-slate-700/60 text-[11px] font-mono-data text-slate-200 select-none"
            title="Nguyên liệu hiện có (Tới Bàn chế tạo để chế tạo)"
          >
            {MATERIAL_LIST.map((m) => (
              <span key={m} className="flex items-center gap-1">
                <span
                  className="w-2.5 h-2.5 rounded-xs"
                  style={{ backgroundColor: MATERIALS[m].color }}
                />
                <span>{hud.inventory[m]}</span>
              </span>
            ))}
          </div>
        </div>

        {/* Giữa: 3 chỉ số lớn duy nhất (Khí quyển %, Ngày, Mảnh di vật) */}
        <div className="hidden md:flex items-center gap-6 bg-[#0a1019]/82 border border-slate-700/60 px-5 py-2.5 rounded-xl backdrop-blur-sm font-mono-data">
          <div>
            <div className="text-[11px] text-slate-400">Khí quyển</div>
            <div className="text-xl font-bold text-emerald-400">{hud.atmosphere}%</div>
          </div>
          <div className="h-7 w-px bg-slate-700/70" />
          <div>
            <div className="text-[11px] text-slate-400 flex items-center gap-1">
              {hud.isNight ? <Moon className="w-3 h-3 text-indigo-300" /> : <Sun className="w-3 h-3 text-amber-300" />}
              <span>Ngày</span>
            </div>
            <div className="text-xl font-bold text-slate-100">{hud.day}/10</div>
          </div>
          <div className="h-7 w-px bg-slate-700/70" />
          <div>
            <div className="text-[11px] text-slate-400">Di vật</div>
            <div className="text-xl font-bold text-amber-400">{hud.relics}/3</div>
          </div>
        </div>

        {/* Bên phải: Nút Đèn, Nhật kí, Tay cầm ĐT, Âm thanh, Tạm dừng */}
        <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto">
          <button
            onClick={onToggleLights}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${
              hud.lightsOn && !hud.lampOutageActive
                ? 'bg-[#0a1019]/82 border-amber-400/50 text-amber-200 hover:bg-slate-800'
                : 'bg-red-950/90 border-red-500/80 text-red-200 hover:bg-red-900'
            }`}
            title="Bật/tắt đèn căn cứ (phím L). Từ Giai đoạn 3 tắt đèn sẽ làm tất cả tối đen và quái vật nổi điên!"
          >
            {hud.lightsOn && !hud.lampOutageActive ? (
              <Lightbulb className="w-4 h-4 text-amber-300" />
            ) : (
              <LightbulbOff className="w-4 h-4 text-red-400" />
            )}
            <span className="hidden sm:inline">
              {hud.lightsOn && !hud.lampOutageActive ? 'Đèn (L)' : 'Bật đèn'}
            </span>
          </button>
          <button
            onClick={() => {
              setShowLogs(true);
              onMarkLogsRead();
            }}
            className="relative p-2.5 rounded-xl bg-[#0a1019]/82 border border-slate-700/60 text-slate-200 hover:bg-slate-800 cursor-pointer"
            title="Nhật kí nghiên cứu"
          >
            <BookOpen className="w-5 h-5" />
            {hud.unreadLogs > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-500 text-[10px] font-bold text-slate-950 flex items-center justify-center">
                {hud.unreadLogs}
              </span>
            )}
          </button>
          <button
            onClick={onOpenRemotePairing}
            className={`relative p-2.5 rounded-xl border cursor-pointer ${
              remoteConnected
                ? 'bg-emerald-950/85 border-emerald-400/70 text-emerald-300'
                : 'bg-[#0a1019]/82 border-slate-700/60 text-slate-200 hover:bg-slate-800'
            }`}
            title="Kết nối tay cầm điều khiển riêng trên điện thoại"
          >
            <Smartphone className="w-5 h-5" />
            {remoteConnected && (
              <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-emerald-400 border-2 border-[#0a1019]" />
            )}
          </button>
          <button
            onClick={() => setShowAudio((v) => !v)}
            className="p-2.5 rounded-xl bg-[#0a1019]/82 border border-slate-700/60 text-slate-200 hover:bg-slate-800 cursor-pointer"
            title="Âm thanh"
          >
            {audio.muted ? <VolumeX className="w-5 h-5 text-red-400" /> : <Volume2 className="w-5 h-5" />}
          </button>
          <button
            onClick={onPauseToggle}
            className="p-2.5 rounded-xl bg-[#0a1019]/82 border border-slate-700/60 text-slate-200 hover:bg-slate-800 cursor-pointer"
            title="Tạm dừng"
          >
            {hud.screen === 'PAUSED' ? <Play className="w-5 h-5" /> : <Pause className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Chỉ số gọn cho màn hình điện thoại */}
      <div className="fixed top-24 left-3 z-30 flex md:hidden items-center gap-3 bg-[#0a1019]/80 border border-slate-700/60 px-3 py-1.5 rounded-lg text-xs font-mono-data pointer-events-none">
        <span className="text-emerald-400">{hud.atmosphere}%</span>
        <span className="text-slate-600">·</span>
        <span className="text-slate-100">Ngày {hud.day}/10</span>
        <span className="text-slate-600">·</span>
        <span className="text-amber-400">{hud.relics}/3</span>
      </div>

      {/* NHIỆM VỤ HIỆN TẠI DUY NHẤT */}
      <div className="fixed top-20 md:top-20 left-1/2 -translate-x-1/2 z-20 max-w-md w-[calc(100%-24px)] pointer-events-none hidden sm:flex flex-col items-center">
        <div className="bg-[#0a1019]/86 border border-amber-500/45 rounded-xl px-4 py-2 text-center backdrop-blur-sm">
          <div className="text-[11px] text-amber-300/90 font-medium">
            {hud.currentZoneName} · Còn {hud.questDistance}m · {diff.name}
            {hud.day === 10 && hud.isNight && ` · Phong ấn ${hud.pillarsSealed}/4`}
          </div>
          <div className="text-sm sm:text-base font-semibold text-slate-100 mt-0.5">
            {hud.questTitle}
          </div>
          {hud.missingBuildHint && (
            <div
              className={`text-[11px] font-medium mt-0.5 ${
                hud.arrowTargetIsMaterial ? 'text-emerald-300' : 'text-red-300'
              }`}
            >
              {hud.missingBuildHint}
            </div>
          )}
        </div>
        {hud.hiddenQuestHint && (
          <div className="mt-1.5 bg-[#190a2a]/88 border border-fuchsia-400/50 rounded-lg px-3 py-1 text-[11px] text-fuchsia-200 backdrop-blur-sm shadow-[0_0_16px_rgba(232,121,249,0.22)]">
            {hud.hiddenQuestHint}
          </div>
        )}
      </div>

      {/* Banner chuyển chương / ngày */}
      {hud.progressBanner && (
        <div className="fixed top-1/4 left-1/2 -translate-x-1/2 z-40 pointer-events-none text-center px-6 py-2.5 bg-black/75 border-y border-amber-400/50">
          <div className="font-display text-2xl sm:text-4xl font-bold tracking-[0.14em] text-amber-300">
            {hud.progressBanner}
          </div>
        </div>
      )}

      {/* Phụ đề cốt truyện / hướng dẫn */}
      {hud.subtitle && (
        <div className="fixed bottom-28 sm:bottom-24 left-1/2 -translate-x-1/2 z-30 max-w-2xl w-[calc(100%-32px)] pointer-events-none">
          <div
            className={`px-4 py-2.5 rounded-xl bg-black/82 border text-center backdrop-blur-sm ${
              hud.subtitleTone === 'horror'
                ? 'border-red-500/60 text-red-100'
                : hud.subtitleTone === 'warning'
                  ? 'border-amber-500/60 text-amber-100'
                  : 'border-slate-700/70 text-slate-100'
            }`}
          >
            <div className="flex items-center justify-center gap-3 text-[11px] font-semibold tracking-wider opacity-80">
              <span>{hud.subtitleSpeaker}</span>
              {hud.tutorialStep >= 0 && (
                <button
                  onClick={onSkipTutorial}
                  className="underline text-amber-300 hover:text-amber-200 pointer-events-auto cursor-pointer"
                >
                  Bỏ qua hướng dẫn
                </button>
              )}
            </div>
            <p className="text-sm sm:text-base mt-0.5 leading-snug">{hud.subtitle}</p>
          </div>
        </div>
      )}

      {/* Nút HÀNH ĐỘNG duy nhất trên màn hình máy tính (đã xóa nút di chuyển đt trong game) */}
      <div className="fixed bottom-7 right-5 z-30 flex flex-col items-end gap-2 pointer-events-none">
        <div className="sm:hidden max-w-[200px] text-right bg-[#0a1019]/84 border border-amber-500/40 rounded-lg px-2.5 py-1.5 text-xs text-slate-100">
          <div className="text-amber-300 text-[10px]">{hud.questDistance}m</div>
          <div className="font-semibold leading-tight">{hud.questTitle}</div>
        </div>

        <button
          onClick={onAction}
          className={`pointer-events-auto min-w-[160px] sm:min-w-[184px] h-16 sm:h-20 px-6 rounded-2xl font-display text-xl sm:text-2xl font-bold tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer ${
            hud.canAct
              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 animate-target-pulse'
              : 'bg-slate-800/85 border border-slate-600/60 text-slate-300 hover:bg-slate-700'
          }`}
        >
          <Star className={`w-6 h-6 ${hud.canAct ? 'fill-slate-950' : 'text-amber-400'}`} />
          <span>{hud.canAct ? hud.actionHint : 'HÀNH ĐỘNG'}</span>
        </button>
        <span className="hidden md:block text-[11px] text-slate-400 font-mono-data">
          {remoteConnected
            ? 'Đã kết nối Tay cầm ĐT · WASD / E / Q / L vẫn dùng song song'
            : 'WASD di chuyển · Phím E / Space hành động (chế tạo tại bàn) · Q pháo sáng · L đèn'}
        </span>
      </div>

      {/* Bảng chỉnh âm thanh nhanh */}
      {showAudio && (
        <div className="fixed top-16 right-3 z-40 w-72 bg-[#0b111b]/95 border border-slate-700/80 rounded-xl p-4 shadow-2xl">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-semibold text-slate-100">Cài đặt âm thanh</span>
            <button onClick={() => setShowAudio(false)} className="text-slate-400 hover:text-white cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <label className="flex items-center justify-between text-xs text-slate-300 mb-3 cursor-pointer">
            <span>Tắt toàn bộ tiếng</span>
            <input
              type="checkbox"
              checked={audio.muted}
              onChange={(e) => onUpdateAudio({ muted: e.target.checked })}
              className="accent-amber-500"
            />
          </label>
          <div className="mb-3">
            <div className="flex justify-between text-xs text-slate-300 mb-1">
              <span>Nhạc nền</span>
              <span className="font-mono-data">{Math.round(audio.musicVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={audio.musicVolume}
              onChange={(e) => onUpdateAudio({ musicVolume: Number(e.target.value) })}
              className="w-full audio-slider"
            />
          </div>
          <div className="mb-3">
            <div className="flex justify-between text-xs text-slate-300 mb-1">
              <span>Hiệu ứng & Kinh dị</span>
              <span className="font-mono-data">{Math.round(audio.sfxVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={audio.sfxVolume}
              onChange={(e) => onUpdateAudio({ sfxVolume: Number(e.target.value) })}
              className="w-full audio-slider"
            />
          </div>
          <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
            <span>Giọng đọc lời dẫn</span>
            <input
              type="checkbox"
              checked={audio.voiceEnabled}
              onChange={(e) => onUpdateAudio({ voiceEnabled: e.target.checked })}
              className="accent-amber-500"
            />
          </label>
        </div>
      )}

      {/* Bảng đọc tờ giấy gợi ý cũ ở căn cứ (Ngày 1–2) */}
      {hud.hiddenNoteOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/72 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={onCloseHiddenNote}
        >
          <div
            className="max-w-md w-full bg-[#f5e7c4] text-[#3a2614] border-4 border-[#926234] rounded-xl p-6 shadow-2xl relative text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={onCloseHiddenNote}
              className="absolute top-3 right-3 p-1.5 rounded-lg text-[#6b4423] hover:bg-[#e5cfa0] cursor-pointer"
              title="Đóng"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="text-[11px] font-mono-data uppercase tracking-[0.2em] text-[#8a5a2b]">
              Ghi chép nhặt được
            </div>
            <h3 className="font-display text-2xl font-bold mt-1 text-[#2c1a0a]">
              {HIDDEN_NOTE_TITLE}
            </h3>
            <div className="mt-4 space-y-2.5 text-sm leading-relaxed italic font-medium text-[#3d2613]">
              {HIDDEN_NOTE_LINES.map((line, idx) => (
                <p key={idx}>{line}</p>
              ))}
            </div>
            <div className="mt-6 flex justify-end">
              <button
                onClick={onCloseHiddenNote}
                className="px-4 py-2 rounded-lg bg-[#6b4423] hover:bg-[#523318] text-amber-50 text-xs font-bold cursor-pointer"
              >
                Gấp lại (E / ESC)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bảng Nhật kí nghiên cứu & Kiến thức khoa học */}
      {showLogs && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-2xl w-full max-h-[82vh] flex flex-col bg-[#0c121c] border border-slate-700 rounded-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
              <div>
                <h3 className="font-display text-2xl font-bold text-slate-100">Nhật kí & Nghiên cứu</h3>
                <p className="text-xs text-slate-400">Đã thu thập {hud.collectedLogs.length}/12 bản ghi</p>
              </div>
              <button onClick={() => setShowLogs(false)} className="p-2 text-slate-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4">
              {hud.collectedLogs.length === 0 ? (
                <p className="text-sm text-slate-400 text-center py-8">
                  Chưa có bản ghi nào. Hoàn thành nhiệm vụ và khám phá các khu vực để mở khóa nhật kí.
                </p>
              ) : (
                hud.collectedLogs.map((log) => (
                  <div key={log.id} className="pb-4 border-b border-slate-800/80 last:border-b-0">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span className={log.category === 'KHOA HỌC' ? 'text-emerald-400' : log.category === 'TÍN HIỆU LẠ' ? 'text-red-400' : 'text-amber-400'}>
                        {log.category}
                      </span>
                      <span>·</span>
                      <span>Ngày {log.day}</span>
                    </div>
                    <h4 className="mt-1 text-base font-semibold text-slate-100">{log.title}</h4>
                    <p className="mt-1 text-sm text-slate-300 leading-relaxed">{log.summary}</p>
                    {log.scienceNote && (
                      <p className="mt-2 text-xs text-emerald-300/90 bg-emerald-950/40 rounded-lg px-3 py-2 flex items-start gap-2">
                        <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{log.scienceNote}</span>
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Lựa chọn cốt truyện lớn ở Lõi Hành Tinh (Ngày 9) */}
      {hud.choiceModal && (
        <div className="fixed inset-0 z-50 bg-black/82 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-xl w-full bg-[#0d131d] border border-amber-500/50 rounded-2xl p-6 sm:p-8">
            <div className="text-xs font-mono-data text-amber-400 tracking-wider">QUYẾT ĐỊNH QUAN TRỌNG</div>
            <h3 className="mt-2 font-display text-3xl font-bold text-slate-100">{hud.choiceModal.question}</h3>
            <p className="mt-2 text-sm text-slate-300">{hud.choiceModal.subtitle}</p>
            <div className="mt-5 space-y-3">
              {hud.choiceModal.options.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => onChooseEndingOption(opt.id)}
                  disabled={opt.id === 'decipher' && hud.relics < 3}
                  className="w-full text-left p-4 rounded-xl bg-slate-900/90 border border-slate-700 hover:border-amber-400 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <div className="font-semibold text-slate-100">
                    {opt.label}
                    {opt.id === 'decipher' && hud.relics < 3 && hud.collectedLogs.length < 12
                      ? ` (Cần 3 di vật hoặc 12 nhật kí — hiện có ${hud.relics}/3 di vật, ${hud.collectedLogs.length}/12 nhật kí)`
                      : ''}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Menu Tạm dừng */}
      {hud.screen === 'PAUSED' && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-sm w-full bg-[#0d131d] border border-slate-700 rounded-2xl p-6 text-center">
            <h3 className="font-display text-4xl font-bold text-slate-100">Tạm dừng</h3>
            <p className="mt-2 text-xs text-slate-400 font-mono-data">
              Ngày {hud.day}/10 · Khí quyển {hud.atmosphere}% · Tiến trình đã tự lưu
            </p>
            <div className="mt-5 flex flex-col gap-3">
              <button
                type="button"
                onClick={onOpenRemotePairing}
                className={`w-full py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer ${
                  remoteConnected
                    ? 'bg-emerald-950/75 border-emerald-500/60 text-emerald-200'
                    : 'bg-slate-800/85 hover:bg-slate-700 border-slate-600/70 text-slate-200'
                }`}
              >
                <Smartphone className="w-4 h-4 text-amber-400" />
                <span>{remoteConnected ? 'Tay cầm ĐT: Đang kết nối' : 'Kết nối Tay cầm ĐT'}</span>
              </button>
              <button
                onClick={onPauseToggle}
                className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold cursor-pointer"
              >
                Tiếp tục chơi
              </button>
              <button
                onClick={onNewGame}
                className="w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm cursor-pointer"
              >
                Chơi lại từ đầu
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Bàn Chế Tạo 3x3 kiểu Minecraft (chỉ mở tại Bàn chế tạo) */}
      {craftingOpen && (
        <CraftingModal
          difficulty={hud.difficulty}
          inventory={hud.inventory}
          hasDrill={hud.hasDrill}
          requiredCraftId={hud.requiredCraftId}
          craftConfirmTick={craftConfirmTick}
          onCraft={onCraft}
          onClose={() => onCraftingOpenChange(false)}
        />
      )}
    </>
  );
}
