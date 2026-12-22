/**
 * Ứng dụng chính "NEW EARTH: TÍN HIỆU CUỐI CÙNG"
 * - Nếu mở kèm ?controller=XXXX (hoặc bấm "Dùng làm tay cầm") -> chuyển sang màn hình Tay cầm ĐT riêng
 * - Trên máy tính (PC): chơi sạch sẽ không nút cảm ứng đè màn hình, có nút "Tay cầm ĐT" mở QR + mã 4 số để ghép đôi điện thoại
 */

import { useEffect, useRef, useState } from 'react';
import {
  Volume2,
  VolumeX,
  AlertTriangle,
  Play,
  FastForward,
  SlidersHorizontal,
  X,
  Check,
  Award,
  Smartphone,
} from 'lucide-react';
import { GameHUD } from './components/GameHUD';
import { IntroCutscene } from './components/IntroCutscene';
import { PhoneControllerScreen } from './components/PhoneControllerScreen';
import { RemotePairingModal } from './components/RemotePairingModal';
import { UnlockedEndingsModal } from './components/UnlockedEndingsModal';
import { BASE_CREATURE_COUNT, DIFFICULTIES, getDifficultyConfig } from './game/crafting';
import { GameEngine } from './game/engine';
import {
  HostRemoteBridge,
  type HostConnectionStatus,
  type RemoteActionName,
} from './game/remoteController';
import { sound } from './game/sound';
import type { AudioSettings, DifficultyId, HudSnapshot } from './game/types';

function getInitialControllerCode(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const code = params.get('controller');
  return code !== null ? code : null;
}

export default function App() {
  const initialControllerParam = useRef<string | null>(getInitialControllerCode());
  const [controllerMode, setControllerMode] = useState<boolean>(
    initialControllerParam.current !== null
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const hostRef = useRef<HostRemoteBridge | null>(null);
  const prevHealthRef = useRef<number | null>(null);
  const prevJumpscareRef = useRef(false);
  const prevFrenzyRef = useRef(false);
  const hudRef = useRef<HudSnapshot | null>(null);

  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [audio, setAudio] = useState<AudioSettings>(sound.getSettings());
  const [difficulty, setDifficulty] = useState<DifficultyId>('normal');
  const [showDiffModal, setShowDiffModal] = useState(false);
  const [showEndingsModal, setShowEndingsModal] = useState(false);

  // Trạng thái ghép đôi Tay cầm ĐT
  const [showPairingModal, setShowPairingModal] = useState(false);
  const [remoteStatus, setRemoteStatus] = useState<HostConnectionStatus>('idle');
  const [remoteCode, setRemoteCode] = useState('');
  const [remoteError, setRemoteError] = useState<string | null>(null);
  const [craftingOpen, setCraftingOpen] = useState(false);
  const [craftConfirmTick, setCraftConfirmTick] = useState(0);
  const craftingOpenRef = useRef(false);

  // Khởi tạo GameEngine trên chế độ máy tính (tắt hẳn khi điện thoại mở chế độ Tay cầm riêng)
  useEffect(() => {
    if (controllerMode) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new GameEngine(canvas, (snapshot) => {
      hudRef.current = snapshot;
      setHud(snapshot);
    });
    engineRef.current = engine;
    engine.startLoop();

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [controllerMode]);

  // Dọn dẹp kết nối WebRTC khi rời app hoặc chuyển sang chế độ Tay cầm
  useEffect(() => {
    if (controllerMode) {
      hostRef.current?.destroy();
      hostRef.current = null;
      setRemoteStatus('idle');
    }
    return () => {
      hostRef.current?.destroy();
      hostRef.current = null;
    };
  }, [controllerMode]);

  // Đồng bộ trạng thái đóng/mở Bàn chế tạo với engine để khóa di chuyển khi đang chế tạo
  useEffect(() => {
    craftingOpenRef.current = craftingOpen;
    engineRef.current?.setCraftingModalOpen(craftingOpen);
  }, [craftingOpen]);

  // Tự đóng Bàn chế tạo nếu rời trạng thái PLAYING
  useEffect(() => {
    if (hud?.screen !== 'PLAYING' && craftingOpen) {
      setCraftingOpen(false);
    }
  }, [hud?.screen, craftingOpen]);

  // Khi đang mở Bàn chế tạo: bấm nút Hành động (E / Space / Enter) hoặc Esc để thoát
  useEffect(() => {
    if (!craftingOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'e' || k === ' ' || k === 'enter' || k === 'escape') {
        e.preventDefault();
        e.stopPropagation();
        setCraftingOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [craftingOpen]);

  // Đồng bộ trạng thái HUD + rung phản hồi ngược về Tay cầm ĐT
  useEffect(() => {
    if (!hud || !hostRef.current?.isConnected()) return;

    hostRef.current.sendGameState({
      screen: hud.screen,
      health: hud.health,
      maxHealth: hud.maxHealth,
      foodReserve: hud.foodReserve,
      maxFoodReserve: hud.maxFoodReserve,
      flares: hud.flares,
      atmosphere: hud.atmosphere,
      day: hud.day,
      isNight: hud.isNight,
      canAct: hud.canAct,
      actionHint: hud.actionHint,
      lightsOn: hud.lightsOn,
      lampOutageActive: hud.lampOutageActive,
      frenzyActive: hud.frenzyActive,
      chased: hud.chased,
      lowHealth: hud.lowHealth,
      questTitle: hud.questTitle,
      questDistance: hud.questDistance,
      jumpscareActive: hud.jumpscareActive,
      pillarsSealed: hud.pillarsSealed,
      craftingOpen,
      energy: hud.energy,
      lowEnergy: hud.lowEnergy,
    });

    if (prevHealthRef.current !== null && hud.health < prevHealthRef.current) {
      hostRef.current.sendHaptic([80, 40, 120]);
    }
    prevHealthRef.current = hud.health;

    if (hud.jumpscareActive && !prevJumpscareRef.current) {
      hostRef.current.sendHaptic([160, 60, 220]);
    }
    prevJumpscareRef.current = hud.jumpscareActive;

    if (hud.frenzyActive && !prevFrenzyRef.current) {
      hostRef.current.sendHaptic([120, 60, 120, 60, 180]);
    }
    prevFrenzyRef.current = hud.frenzyActive;
  }, [hud, craftingOpen]);

  const handleRemoteAction = (name: RemoteActionName) => {
    const engine = engineRef.current;
    if (!engine) return;
    switch (name) {
      case 'action':
        if (craftingOpenRef.current) {
          setCraftingOpen(false);
        } else {
          engine.performAction();
        }
        break;
      case 'craft_confirm':
        if (craftingOpenRef.current) {
          setCraftConfirmTick((v) => v + 1);
        }
        break;
      case 'flare':
        engine.useFlare();
        break;
      case 'light':
        engine.toggleLights();
        break;
      case 'eat':
        engine.consumeFood();
        break;
      case 'pause': {
        if (craftingOpenRef.current) {
          setCraftingOpen(false);
          break;
        }
        const cur = hudRef.current;
        if (!cur) break;
        if (cur.screen === 'PLAYING') engine.setScreen('PAUSED');
        else if (cur.screen === 'PAUSED') engine.setScreen('PLAYING');
        break;
      }
    }
  };

  const ensureHostStarted = (forceNewCode = false) => {
    if (!hostRef.current) {
      hostRef.current = new HostRemoteBridge({
        onStatus: (status, code, error) => {
          setRemoteStatus(status);
          setRemoteCode(code);
          setRemoteError(error || null);
        },
        onMove: (x, y) => engineRef.current?.setTouchMove(x, y),
        onAction: (name) => handleRemoteAction(name),
      });
    }
    if (forceNewCode || remoteStatus === 'idle' || remoteStatus === 'error') {
      hostRef.current.start(forceNewCode);
    }
  };

  const openRemotePairing = () => {
    setShowPairingModal(true);
    ensureHostStarted(false);
  };

  const exitControllerMode = () => {
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('controller');
      window.history.replaceState({}, '', url.toString());
    }
    initialControllerParam.current = null;
    setControllerMode(false);
  };

  // Nếu đang mở trên Điện thoại làm tay cầm riêng
  if (controllerMode) {
    return (
      <PhoneControllerScreen
        initialCode={initialControllerParam.current || ''}
        onExit={exitControllerMode}
      />
    );
  }

  const updateAudio = (next: Partial<AudioSettings>) => {
    sound.unlock();
    sound.updateSettings(next);
    setAudio(sound.getSettings());
  };

  const toggleMute = () => updateAudio({ muted: !audio.muted });

  const selectDifficulty = (id: DifficultyId) => {
    setDifficulty(id);
    engineRef.current?.setDifficulty(id);
  };

  const currentDiff = getDifficultyConfig(difficulty);
  const remoteConnected = remoteStatus === 'connected';

  return (
    <div
      className={`relative w-screen h-screen overflow-hidden bg-[#05080d] ${
        hud?.glitchActive ? 'animate-glitch' : ''
      }`}
    >
      {/* Canvas thế giới pixel art 2D chạy toàn màn hình */}
      <canvas ref={canvasRef} className="w-full h-full block pixel-canvas" />

      {/* Màn hình bắt đầu (Title) */}
      {hud?.screen === 'TITLE' && (
        <div className="fixed inset-0 z-40 bg-gradient-to-t from-black/85 via-black/45 to-black/75 flex flex-col items-center justify-center p-6 text-center">
          <button
            onClick={toggleMute}
            className="absolute top-5 right-5 z-20 p-3 rounded-xl bg-slate-900/75 border border-slate-700/70 text-slate-200 hover:bg-slate-800 cursor-pointer"
            title="Bật/tắt tiếng"
          >
            {audio.muted ? <VolumeX className="w-5 h-5 text-red-400" /> : <Volume2 className="w-5 h-5" />}
          </button>

          <p className="text-xs sm:text-sm tracking-[0.26em] text-slate-300/90 font-medium">
            KHÁM PHÁ · SINH TỒN · CHẾ TẠO · KINH DỊ VIỄN TƯỞNG
          </p>
          <h1 className="mt-3 font-display text-6xl sm:text-8xl font-bold tracking-wider text-slate-100 drop-shadow-[0_6px_28px_rgba(0,0,0,0.85)]">
            NEW EARTH
          </h1>
          <p className="mt-1 font-display text-2xl sm:text-4xl tracking-[0.22em] text-amber-400">
            TÍN HIỆU CUỐI CÙNG
          </p>

          <div className="relative z-10 mt-8 flex flex-col sm:flex-row flex-wrap items-center gap-3 w-full max-w-2xl justify-center">
            <button
              onClick={() => {
                engineRef.current?.setDifficulty(difficulty);
                engineRef.current?.startNewGame(false);
              }}
              className="w-full sm:w-auto px-10 py-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display text-2xl font-bold tracking-wider flex items-center justify-center gap-2 shadow-[0_0_28px_rgba(245,158,11,0.4)] transition-transform active:scale-95 cursor-pointer"
            >
              <Play className="w-5 h-5 fill-slate-950" />
              <span>CHƠI</span>
            </button>

            <button
              onClick={() => setShowDiffModal(true)}
              className="w-full sm:w-auto px-6 py-4 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-600/80 text-slate-100 font-semibold text-sm sm:text-base flex items-center justify-center gap-2 cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4 text-amber-400" />
              <span>Chế độ: {currentDiff.name}</span>
            </button>

            {hud.hasSave && (
              <button
                onClick={() => engineRef.current?.loadSaveAndPlay()}
                className="w-full sm:w-auto px-6 py-4 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-600/70 text-slate-100 font-semibold text-sm sm:text-base flex items-center justify-center gap-2 cursor-pointer"
              >
                <FastForward className="w-4 h-4 text-emerald-400" />
                <span>Tiếp tục</span>
              </button>
            )}

            <button
              onClick={openRemotePairing}
              className={`w-full sm:w-auto px-5 py-4 rounded-xl border font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer ${
                remoteConnected
                  ? 'bg-emerald-950/85 border-emerald-400/70 text-emerald-200'
                  : 'bg-slate-900/90 hover:bg-slate-800 border-sky-500/45 text-sky-200'
              }`}
            >
              <Smartphone className="w-4 h-4 text-sky-400" />
              <span>{remoteConnected ? 'ĐT đã kết nối' : 'Tay cầm ĐT'}</span>
            </button>

            <button
              onClick={() => setShowEndingsModal(true)}
              className="w-full sm:w-auto px-5 py-4 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-amber-500/45 text-amber-200 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Award className="w-4 h-4 text-amber-400" />
              <span>Kết thúc ({hud.unlockedEndings.length}/5)</span>
            </button>
          </div>

          <p className="relative z-10 mt-4 text-xs text-slate-200/90 max-w-2xl drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
            Đang chọn <span className="text-amber-300 font-semibold">{currentDiff.name}</span> — Máu {currentDiff.maxHealth} tim · {BASE_CREATURE_COUNT + currentDiff.extraCreatures} quái · {currentDiff.resourceNodeCount} mỏ · {currentDiff.fuelNodeCount} nhiên liệu · Điện tụt ×{currentDiff.energyDrainMult}
            {currentDiff.nightmareAmbush ? ' · Phục kích trước mặt' : ''}
          </p>

          {/* Cảnh báo Jumpscare & Âm thanh lớn */}
          <div className="relative z-10 mt-6 max-w-md flex items-center gap-2.5 text-left px-4 py-2.5 rounded-xl bg-red-950/65 border border-red-700/60 text-xs text-red-100/95 backdrop-blur-xs">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              Cảnh báo: Trò chơi có cảnh nổ mạnh ở intro, jumpscare, đèn chớp tắt và âm thanh lớn từ Ngày 4 trở đi. Nên đeo tai nghe vừa phải.
            </span>
          </div>

          {/* Modal chọn chế độ chơi & mô tả chi tiết từng chế độ có gì */}
          {showDiffModal && (
            <div className="fixed inset-0 z-50 bg-black/82 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="max-w-3xl w-full max-h-[88vh] flex flex-col bg-[#0c121c] border border-slate-700 rounded-2xl overflow-hidden text-left shadow-2xl">
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
                  <div>
                    <h2 className="font-display text-3xl font-bold text-slate-100">Chọn Chế Độ Chơi</h2>
                    <p className="text-xs text-slate-400">
                      Càng khó: máu tối đa càng thấp, quái vật càng đông và nhanh hơn. Ác mộng có thể phục kích ngay trước mặt!
                    </p>
                  </div>
                  <button
                    onClick={() => setShowDiffModal(false)}
                    className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-4">
                  {DIFFICULTIES.map((d) => {
                    const selected = d.id === difficulty;
                    return (
                      <button
                        key={d.id}
                        onClick={() => selectDifficulty(d.id)}
                        className={`text-left p-5 rounded-xl border-2 transition-all cursor-pointer ${
                          selected
                            ? `bg-slate-800/95 ${d.accentClass}`
                            : 'bg-slate-900/70 border-slate-800 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h3 className={`font-display text-2xl font-bold ${selected ? 'text-white' : 'text-slate-200'}`}>
                            {d.name}
                          </h3>
                          {selected && (
                            <span className="flex items-center gap-1 text-xs font-bold text-amber-400">
                              <Check className="w-4 h-4" /> Đã chọn
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-slate-400">{d.tagline}</p>

                        <div className="mt-3 pt-3 border-t border-slate-700/60 space-y-1.5">
                          {d.features.map((f, idx) => (
                            <div key={idx} className="text-xs text-slate-200 flex items-start gap-2">
                              <span className="text-amber-400">•</span>
                              <span>{f}</span>
                            </div>
                          ))}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="px-6 py-4 border-t border-slate-800 flex items-center justify-end gap-3">
                  <button
                    onClick={() => setShowDiffModal(false)}
                    className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm cursor-pointer"
                  >
                    Xác nhận chế độ: {currentDiff.name}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Modal xem các kết thúc đã mở khóa */}
          {showEndingsModal && (
            <UnlockedEndingsModal
              unlocked={hud.unlockedEndings}
              onWatchEnding={(type) => {
                setShowEndingsModal(false);
                engineRef.current?.playUnlockedEnding(type);
              }}
              onClose={() => setShowEndingsModal(false)}
            />
          )}
        </div>
      )}

      {/* Cutscene mở đầu 40 giây bùng nổ */}
      {hud?.screen === 'INTRO' && (
        <IntroCutscene
          muted={audio.muted}
          onToggleMute={toggleMute}
          onFinish={() => engineRef.current?.finishIntro()}
        />
      )}

      {/* HUD trong khi chơi / tạm dừng / game over / kết thúc */}
      {hud && hud.screen !== 'TITLE' && hud.screen !== 'INTRO' && (
        <GameHUD
          hud={hud}
          audio={audio}
          remoteConnected={remoteConnected}
          craftingOpen={craftingOpen}
          craftConfirmTick={craftConfirmTick}
          onCraftingOpenChange={setCraftingOpen}
          onAction={() => engineRef.current?.performAction()}
          onEatFood={() => engineRef.current?.consumeFood()}
          onUseFlare={() => engineRef.current?.useFlare()}
          onCraft={(recipe) => engineRef.current?.craftRecipe(recipe) ?? false}
          onToggleLights={() => engineRef.current?.toggleLights()}
          onOpenRemotePairing={openRemotePairing}
          onPauseToggle={() =>
            engineRef.current?.setScreen(hud.screen === 'PAUSED' ? 'PLAYING' : 'PAUSED')
          }
          onRetryCheckpoint={() => engineRef.current?.retryFromCheckpoint()}
          onNewGame={() => engineRef.current?.startNewGame(false)}
          onSkipTutorial={() => engineRef.current?.skipTutorial()}
          onUpdateAudio={updateAudio}
          onMarkLogsRead={() => engineRef.current?.markLogsRead()}
          onChooseEndingOption={(opt) => engineRef.current?.chooseEndingOption(opt)}
          onToggleMute={toggleMute}
          onReturnMenu={() => engineRef.current?.returnToMenu()}
          onWatchEnding={(type) => engineRef.current?.playUnlockedEnding(type)}
          onCloseHiddenNote={() => engineRef.current?.closeHiddenNote()}
        />
      )}

      {/* Hộp thoại ghép đôi Tay cầm Điện thoại (QR + mã 4 số) */}
      {showPairingModal && (
        <RemotePairingModal
          status={remoteStatus}
          roomCode={remoteCode}
          error={remoteError}
          onRefreshCode={() => ensureHostStarted(true)}
          onDisconnectPhone={() => hostRef.current?.disconnectPhone()}
          onOpenPhoneController={() => {
            setShowPairingModal(false);
            setControllerMode(true);
          }}
          onClose={() => setShowPairingModal(false)}
        />
      )}

      {/* Chữ ký tác giả luôn hiển thị ở góc dưới màn hình */}
      <div className="fixed bottom-2.5 left-1/2 -translate-x-1/2 z-[60] pointer-events-none select-none text-[11px] sm:text-xs font-medium tracking-wide text-slate-200/80 drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)] whitespace-nowrap">
        nguyễn phạm hữu lợi
      </div>
    </div>
  );
}
