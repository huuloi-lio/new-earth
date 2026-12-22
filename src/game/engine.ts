/**
 * Bộ máy mô phỏng chính (Game Engine) cho "NEW EARTH: TÍN HIỆU CUỐI CÙNG"
 * - Quản lý vòng lặp game 60fps, va chạm, ánh sáng, đèn pin tự chiếu sinh vật
 * - Xử lý 10 ngày, kinh dị tăng dần (Ngày 1-3 yên bình, 4-5 hù tâm lí, 6-9 truy đuổi, 10 đêm cuối)
 * - Tự động lưu tiến trình vào localStorage theo ngày/nhiệm vụ
 */

import {
  CRAFT_RECIPES,
  MATERIALS,
  STRUCTURE_BUILD_COSTS,
  getDifficultyConfig,
  getRecipeCosts,
  type CraftRecipe,
} from './crafting';
import { drawJumpscare } from './jumpscare';
import {
  CHOICE_QUESTS,
  DRAGON_NEST,
  HIDDEN_NOTE_POS,
  HIDDEN_QUEST_STEPS,
  QUESTS,
  SECRET_QUESTS,
  STORY_LOGS,
  TUTORIAL_STEPS,
} from './quests';
import { sound } from './sound';
import {
  drawBabyDragon,
  drawClueNote,
  drawCollectibles,
  drawColonyShipLanding,
  drawCompassArrow,
  drawCreature,
  drawFoodDrops,
  drawFootsteps,
  drawFrenziedEyesOverlay,
  drawFuelBeaconsOverlay,
  drawFuelDrops,
  drawHarvestNodes,
  drawHiddenBeacon,
  drawLightingOverlay,
  drawParticles,
  drawPlayer,
  drawResourceNodes,
  drawStructure,
  drawTargetRing,
  drawTerrain,
  drawTrees,
  drawWorldProps,
} from './sprites';
import type {
  Collectible,
  Creature,
  CreatureType,
  DifficultyId,
  EndingType,
  FoodDrop,
  FootstepMark,
  FuelDrop,
  HarvestNode,
  HudSnapshot,
  MaterialId,
  Particle,
  QuestDef,
  ResourceNode,
  SaveData,
  ScreenMode,
  Structure,
  WorldTree,
} from './types';
import {
  BASE_CENTER_X,
  BASE_CENTER_Y,
  FUEL_META,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  createInitialCollectibles,
  createInitialCreatures,
  createInitialFoodDrops,
  createInitialFuelDrops,
  createInitialHarvestNodes,
  createInitialResourceNodes,
  createInitialStructures,
  createInitialTrees,
  getSurfaceAt,
  getZoneAt,
} from './worldData';

const SAVE_KEY = 'new_earth_last_signal_save_v1';
const UNLOCKED_ENDINGS_KEY = 'new_earth_unlocked_endings_v1';

function normalizeAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private lightCanvas: HTMLCanvasElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;

  private rafId: number | null = null;
  private lastTime = 0;
  private hudEmitTimer = 0;
  private elapsed = 0;

  private screen: ScreenMode = 'TITLE';
  private difficulty: DifficultyId = 'normal';
  private endingType: EndingType | null = null;

  // Trạng thái người chơi
  private playerX = BASE_CENTER_X;
  private playerY = BASE_CENTER_Y + 95;
  private playerDir = -Math.PI / 2;
  private flashAngle = -Math.PI / 2;
  private health = 5;
  private maxHealth = 5;
  private foodReserve = 0;
  private readonly maxFoodReserve = 5;
  private energy = 100;
  private lowEnergyWarned = false;
  private inventory: Record<MaterialId, number> = { scrap: 2, ice: 1, biomass: 1, crystal: 1 };
  private flares = 1;
  private hasDrill = false;
  private repairKits = 0;
  private batteryBoostTimer = 0;
  private invulnTimer = 0;
  private footstepTimer = 0;
  private breathTimer = 0;
  private markTimer = 0;
  private knockVx = 0;
  private knockVy = 0;

  // Điều khiển bàn phím + cảm ứng
  private keys = new Set<string>();
  private touchVec = { x: 0, y: 0 };

  // Camera & hiệu ứng
  private camX = BASE_CENTER_X - 600;
  private camY = BASE_CENTER_Y - 350;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private scareFlash = 0;
  private glitchTimer = 0;

  // Jumpscare
  private jumpscareTimer = 0;
  private jumpscareDuration = 0.85;
  private jumpscareCreature: CreatureType = 'stalker';
  private jumpscareCount = 0;
  private unlockedEndings: EndingType[] = [];

  // Tiến trình thế giới
  private day = 1;
  private chapter = 1;
  private questIndex = 0;
  private atmosphere = 4;
  private relics = 0;
  private isNight = false;
  private timeOfDay = 0.25;
  private blackout = false;
  private radiationStorm = false;
  private radStormTimer = 0;
  private arrowGlitch = false;
  private lampFlicker = 1;
  private terraformingHalted = false;
  private hasSeenHurtHint = false;
  private crewRescued = false;
  private greenhouseHandprint = false;
  private greenhouseDarkTimer = 0;
  private finalNightTimer = 0;
  private shipLandingProgress = 0;
  private sideQuestsDone: string[] = [];
  private lampOutageActive = false;
  private lightsOn = true;
  private frenzyActive = false;
  private openCraftingTrigger = 0;
  private craftingModalOpen = false;
  private endingBranch: 'GOOD' | 'CHOICE' | 'SECRET' | null = null;
  private branchQuestIndex = 0;
  private hiddenQuestStep = 0;
  private collectedHiddenShardIds = new Set<string>();
  private shardShockwaves: Array<{
    x: number;
    y: number;
    age: number;
    maxAge: number;
    maxR: number;
    color: string;
  }> = [];
  private hiddenNoteOpen = false;
  private nightmareAmbushTimer = 9;

  // Hướng dẫn & phụ đề
  private tutorialStep = -1;
  private tutorialTimer = 0;
  private subtitle: string | null = null;
  private subtitleSpeaker: string | null = null;
  private subtitleTone: 'normal' | 'warning' | 'horror' | 'science' = 'normal';
  private subtitleTimer = 0;
  private progressBanner: string | null = null;
  private progressBannerTimer = 0;
  private choiceModal: QuestDef['optionalChoice'] | null = null;
  private missingBuildHint: string | null = null;

  // Thực thể thế giới
  private structures: Structure[] = createInitialStructures();
  private harvestNodes: HarvestNode[] = createInitialHarvestNodes();
  private resourceNodes: ResourceNode[] = createInitialResourceNodes();
  private foodDrops: FoodDrop[] = createInitialFoodDrops(10);
  private fuelDrops: FuelDrop[] = createInitialFuelDrops();
  private collectibles: Collectible[] = createInitialCollectibles();
  private trees: WorldTree[] = createInitialTrees();
  private creatures: Creature[] = createInitialCreatures(2);
  private footsteps: FootstepMark[] = [];
  private particles: Particle[] = [];

  private collectedLogIds = new Set<string>();
  private unreadLogs = 0;
  private lastWhisperTimer = 14;
  private ambientScareTimer = 22;

  constructor(canvas: HTMLCanvasElement, onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Không thể khởi tạo Canvas 2D');
    this.ctx = context;
    this.lightCanvas = document.createElement('canvas');
    this.onHudUpdate = onHudUpdate;

    this.loadUnlockedEndings();
    this.seedStrangeMarks();
    this.handleResize();
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    this.canvas.addEventListener('pointerdown', this.handleCanvasPointerDown);
  }

  private loadUnlockedEndings(): void {
    try {
      const raw = localStorage.getItem(UNLOCKED_ENDINGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          this.unlockedEndings = parsed.filter((e): e is EndingType =>
            ['GOOD', 'BAD', 'CHOICE', 'SECRET', 'HIDDEN'].includes(e)
          );
        }
      }
    } catch {
      this.unlockedEndings = [];
    }
  }

  private unlockEnding(type: EndingType): void {
    if (!this.unlockedEndings.includes(type)) {
      this.unlockedEndings = [...this.unlockedEndings, type];
      try {
        localStorage.setItem(UNLOCKED_ENDINGS_KEY, JSON.stringify(this.unlockedEndings));
      } catch {
        // Bỏ qua lỗi lưu trữ
      }
    }
  }

  public playUnlockedEnding(type: EndingType): void {
    sound.unlock();
    this.endingType = type;
    this.screen = 'ENDING';
    this.emitHud();
  }

  public returnToMenu(): void {
    sound.stopSpeech();
    this.endingType = null;
    this.choiceModal = null;
    this.hiddenNoteOpen = false;
    this.screen = 'TITLE';
    this.emitHud();
  }

  public startLoop(): void {
    if (this.rafId !== null) return;
    this.lastTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
    this.emitHud();
  }

  public destroy(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.canvas.removeEventListener('pointerdown', this.handleCanvasPointerDown);
    sound.stopSpeech();
  }

  private handleCanvasPointerDown = (e: PointerEvent): void => {
    if (this.screen !== 'PLAYING' || this.choiceModal || this.craftingModalOpen || this.hiddenNoteOpen) return;
    if (this.day >= 4) return;
    const rect = this.canvas.getBoundingClientRect();
    const worldX = e.clientX - rect.left + this.camX;
    const worldY = e.clientY - rect.top + this.camY;
    if (Math.hypot(worldX - HIDDEN_NOTE_POS.x, worldY - HIDDEN_NOTE_POS.y) <= 44) {
      this.openHiddenNote();
    }
  };

  public openHiddenNote(): void {
    this.hiddenNoteOpen = true;
    this.keys.clear();
    this.touchVec = { x: 0, y: 0 };
    sound.playAutoPickup();
    this.emitHud();
  }

  public closeHiddenNote(): void {
    if (!this.hiddenNoteOpen) return;
    this.hiddenNoteOpen = false;
    this.emitHud();
  }

  private handleWindowBlur = (): void => {
    this.keys.clear();
    this.touchVec.x = 0;
    this.touchVec.y = 0;
  };

  private handleVisibilityChange = (): void => {
    if (document.hidden) {
      this.handleWindowBlur();
    }
  };

  private handleResize = (): void => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
      e.preventDefault();
    }
    this.keys.add(k);

    if (this.craftingModalOpen) return;

    if (this.hiddenNoteOpen) {
      if (k === 'escape' || k === 'e' || k === ' ' || k === 'enter') {
        this.closeHiddenNote();
      }
      return;
    }

    if (this.screen === 'PLAYING' && !this.choiceModal) {
      if (k === ' ' || k === 'e' || k === 'enter') {
        this.performAction();
      } else if (k === 'f' || k === 'h') {
        this.consumeFood();
      } else if (k === 'q') {
        this.useFlare();
      } else if (k === 'l') {
        this.toggleLights();
      } else if (k === 'escape' || k === 'p') {
        this.setScreen('PAUSED');
      }
    } else if (this.screen === 'PAUSED' && (k === 'escape' || k === 'p')) {
      this.setScreen('PLAYING');
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.key.toLowerCase());
  };

  public setTouchMove(x: number, y: number): void {
    this.touchVec.x = x;
    this.touchVec.y = y;
  }

  public setCraftingModalOpen(open: boolean): void {
    this.craftingModalOpen = open;
    if (open) {
      this.handleWindowBlur();
    }
  }

  public setDifficulty(id: DifficultyId): void {
    this.difficulty = id;
    if (this.screen === 'TITLE') {
      const diff = getDifficultyConfig(id);
      this.maxHealth = diff.maxHealth;
      this.health = diff.maxHealth;
    }
    this.emitHud();
  }

  public getDifficulty(): DifficultyId {
    return this.difficulty;
  }

  public setScreen(mode: ScreenMode): void {
    this.screen = mode;
    if (mode === 'PLAYING') {
      sound.unlock();
    } else {
      this.handleWindowBlur();
    }
    this.emitHud();
  }

  public startNewGame(skipIntro = false): void {
    sound.unlock();
    this.resetWorldState();
    if (skipIntro) {
      this.screen = 'PLAYING';
      this.beginTutorial();
    } else {
      this.screen = 'INTRO';
    }
    this.emitHud();
  }

  public finishIntro(): void {
    this.screen = 'PLAYING';
    this.beginTutorial();
    this.showBanner('NGÀY 1 · HẠ CÁNH');
    this.emitHud();
  }

  private beginTutorial(): void {
    this.tutorialStep = 0;
    this.tutorialTimer = 5.5;
    this.showSubtitle(TUTORIAL_STEPS[0], 'HƯỚNG DẪN', 'normal', 5.2, true);
  }

  public skipTutorial(): void {
    this.tutorialStep = -1;
    this.subtitle = null;
    this.subtitleTimer = 0;
    sound.stopSpeech();
    this.emitHud();
  }

  public resetWorldState(): void {
    const diff = getDifficultyConfig(this.difficulty);
    this.day = 1;
    this.chapter = 1;
    this.questIndex = 0;
    this.atmosphere = 4;
    this.relics = 0;
    this.maxHealth = diff.maxHealth;
    this.health = diff.maxHealth;
    this.foodReserve = this.difficulty === 'easy' ? 2 : 1;
    this.energy = 100;
    this.lowEnergyWarned = false;
    this.inventory =
      this.difficulty === 'easy'
        ? { scrap: 3, ice: 2, biomass: 2, crystal: 2 }
        : this.difficulty === 'normal'
          ? { scrap: 2, ice: 1, biomass: 1, crystal: 1 }
          : { scrap: 1, ice: 0, biomass: 0, crystal: 0 };
    this.flares = this.difficulty === 'easy' ? 2 : 1;
    this.hasDrill = false;
    this.repairKits = 0;
    this.batteryBoostTimer = 0;
    this.missingBuildHint = null;
    this.isNight = false;
    this.timeOfDay = 0.25;
    this.blackout = false;
    this.radiationStorm = false;
    this.radStormTimer = 0;
    this.arrowGlitch = false;
    this.lampFlicker = 1;
    this.terraformingHalted = false;
    this.hasSeenHurtHint = false;
    this.crewRescued = false;
    this.greenhouseHandprint = false;
    this.greenhouseDarkTimer = 0;
    this.finalNightTimer = 0;
    this.shipLandingProgress = 0;
    this.endingType = null;
    this.choiceModal = null;
    this.sideQuestsDone = [];
    this.lampOutageActive = false;
    this.lightsOn = true;
    this.frenzyActive = false;
    this.endingBranch = null;
    this.branchQuestIndex = 0;
    this.hiddenQuestStep = 0;
    this.collectedHiddenShardIds.clear();
    this.shardShockwaves = [];
    this.hiddenNoteOpen = false;
    this.nightmareAmbushTimer = 9;
    this.collectedLogIds.clear();
    this.unreadLogs = 0;

    this.playerX = BASE_CENTER_X;
    this.playerY = BASE_CENTER_Y + 95;
    this.playerDir = -Math.PI / 2;
    this.invulnTimer = 0;
    this.jumpscareTimer = 0;
    this.jumpscareCount = 0;
    this.scareFlash = 0;
    this.glitchTimer = 0;

    this.structures = createInitialStructures();
    this.harvestNodes = createInitialHarvestNodes();
    this.resourceNodes = createInitialResourceNodes(diff.resourceNodeCount);
    this.foodDrops = createInitialFoodDrops(diff.foodDropBonus);
    this.fuelDrops = createInitialFuelDrops(diff.fuelNodeCount);
    this.collectibles = createInitialCollectibles();
    this.trees = createInitialTrees();
    this.creatures = createInitialCreatures(diff.extraCreatures);
    this.particles = [];
    this.footsteps = [];
    this.seedStrangeMarks();
    this.saveProgress();
  }

  private seedStrangeMarks(): void {
    // Dấu chân lạ dài trên băng phía Bắc căn cứ
    for (let i = 0; i < 6; i++) {
      this.footsteps.push({
        x: 1855 + Math.sin(i * 0.7) * 14,
        y: 1125 - i * 24,
        angle: -Math.PI / 2 + 0.12,
        age: -99999, // không biến mất
        strange: true,
      });
    }
  }

  public hasSave(): boolean {
    try {
      return Boolean(localStorage.getItem(SAVE_KEY));
    } catch {
      return false;
    }
  }

  public saveProgress(): void {
    try {
      const data: SaveData = {
        difficulty: this.difficulty,
        day: this.day,
        chapter: this.chapter,
        questIndex: this.questIndex,
        atmosphere: this.atmosphere,
        relics: this.relics,
        health: this.health,
        foodReserve: this.foodReserve,
        energy: Math.round(this.energy),
        inventory: { ...this.inventory },
        hasDrill: this.hasDrill,
        flares: this.flares,
        repairKits: this.repairKits,
        collectedLogIds: Array.from(this.collectedLogIds),
        collectedIds: this.collectibles.filter((c) => c.collected).map((c) => c.id),
        builtStructureIds: this.structures.filter((s) => s.built).map((s) => s.id),
        terraformingHalted: this.terraformingHalted,
        hasSeenTutorial: this.tutorialStep === -1,
        hasSeenHurtHint: this.hasSeenHurtHint,
        sideQuestsDone: this.sideQuestsDone,
        jumpscares: this.jumpscareCount,
        endingBranch: this.endingBranch,
        branchQuestIndex: this.branchQuestIndex,
        hiddenQuestStep: this.collectedHiddenShardIds.size,
        collectedHiddenShardIds: Array.from(this.collectedHiddenShardIds),
        timestamp: Date.now(),
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch {
      // Bỏ qua nếu bộ nhớ đầy
    }
  }

  public loadSaveAndPlay(): boolean {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw) as SaveData;
      if (data.difficulty) this.difficulty = data.difficulty;
      this.resetWorldState();
      this.day = data.day || 1;
      this.chapter = data.chapter || 1;
      this.questIndex = clamp(data.questIndex || 0, 0, QUESTS.length - 1);
      this.atmosphere = clamp(data.atmosphere || 4, 4, 100);
      this.relics = clamp(data.relics || 0, 0, 3);
      this.health = clamp(data.health || this.maxHealth, 1, this.maxHealth);
      this.foodReserve = clamp(data.foodReserve || 1, 0, this.maxFoodReserve);
      this.energy = clamp(data.energy ?? 100, 0, 100);
      this.lowEnergyWarned = this.energy <= 20;
      if (data.inventory) this.inventory = { ...data.inventory };
      this.hasDrill = Boolean(data.hasDrill);
      this.flares = data.flares ?? 1;
      this.repairKits = data.repairKits ?? 0;
      this.terraformingHalted = Boolean(data.terraformingHalted);
      this.hasSeenHurtHint = Boolean(data.hasSeenHurtHint);
      this.sideQuestsDone = data.sideQuestsDone || [];
      this.jumpscareCount = data.jumpscares || 0;
      this.endingBranch = data.endingBranch ?? null;
      this.branchQuestIndex = data.branchQuestIndex ?? 0;
      this.collectedHiddenShardIds.clear();
      if (Array.isArray(data.collectedHiddenShardIds)) {
        for (const id of data.collectedHiddenShardIds) {
          this.collectedHiddenShardIds.add(id);
        }
      } else {
        const legacyCount = clamp(data.hiddenQuestStep ?? 0, 0, HIDDEN_QUEST_STEPS.length);
        for (let i = 0; i < legacyCount; i++) {
          this.collectedHiddenShardIds.add(HIDDEN_QUEST_STEPS[i].id);
        }
      }
      this.hiddenQuestStep = this.collectedHiddenShardIds.size;
      this.collectedLogIds = new Set(data.collectedLogIds || []);

      const colSet = new Set(data.collectedIds || []);
      for (const c of this.collectibles) {
        c.collected = colSet.has(c.id);
      }
      const builtSet = new Set(data.builtStructureIds || []);
      for (const s of this.structures) {
        if (builtSet.has(s.id)) {
          s.built = true;
          s.buildProgress = 1;
          s.active = !s.broken;
        }
      }
      if (this.day >= 4) this.isNight = false;
      const curQ = this.getCurrentQuest();
      if (curQ.day === 10 && curQ.triggerNight) this.isNight = true;
      if (curQ.id === 'q23b_repair_lamp_west') {
        const lw = this.structures.find((s) => s.id === 'lamp_west');
        if (lw) {
          lw.built = true;
          lw.broken = true;
          lw.active = false;
        }
        this.triggerStage3LampOutage(false);
      } else if (this.day >= 7 && this.isNight) {
        this.wakeNightCreatures(true);
      }

      this.tutorialStep = -1;
      this.playerX = BASE_CENTER_X;
      this.playerY = BASE_CENTER_Y + 95;
      this.screen = 'PLAYING';
      sound.unlock();
      this.showBanner(`NGÀY ${this.day} · TIẾP TỤC`);
      this.emitHud();
      return true;
    } catch {
      return false;
    }
  }

  /** Chơi lại từ đầu ngày/nhiệm vụ gần nhất khi hết máu */
  public retryFromCheckpoint(): void {
    this.health = this.maxHealth;
    this.foodReserve = Math.max(1, this.foodReserve);
    this.energy = Math.max(55, this.energy);
    this.lowEnergyWarned = false;
    this.playerX = BASE_CENTER_X;
    this.playerY = BASE_CENTER_Y + 95;
    this.invulnTimer = 2.6;
    this.jumpscareTimer = 0;
    this.scareFlash = 0;
    this.glitchTimer = 0;
    this.blackout = false;
    const curQ = this.getCurrentQuest();
    if (curQ.id === 'q23b_repair_lamp_west') {
      const lw = this.structures.find((s) => s.id === 'lamp_west');
      if (lw) {
        lw.built = true;
        lw.broken = true;
        lw.active = false;
      }
      this.lightsOn = false;
      this.lampOutageActive = true;
      this.frenzyActive = true;
      this.isNight = true;
    } else {
      this.lightsOn = true;
      this.lampOutageActive = false;
      this.frenzyActive = false;
    }
    for (const c of this.creatures) {
      c.x = c.homeX;
      c.y = c.homeY;
      c.state = this.frenzyActive ? 'frenzy' : 'dormant';
      c.alpha = this.frenzyActive ? 0.98 : 0;
    }
    this.screen = 'PLAYING';
    this.showBanner(`NGÀY ${this.day} · HỒI SINH TẠI CĂN CỨ`);
    this.emitHud();
  }

  public markLogsRead(): void {
    this.unreadLogs = 0;
    this.emitHud();
  }

  public chooseEndingOption(opt: 'continue' | 'stop' | 'decipher'): void {
    const curQ = this.getCurrentQuest();
    if (opt === 'stop') {
      this.choiceModal = null;
      this.terraformingHalted = true;
      this.endingBranch = 'CHOICE';
      this.branchQuestIndex = 0;
      this.day = 10;
      this.chapter = 5;
      this.isNight = false;
      this.timeOfDay = 0.22;
      this.radiationStorm = false;
      this.showBanner('CHƯƠNG 5 · GIẤC NGỦ VĨNH HẰNG');
      this.showSubtitle(
        'Bạn chọn dừng cải tạo. Hoàn thành 3 nhiệm vụ cuối để niêm phong mái vòm căn cứ!',
        'LỰA CHỌN CUỐI',
        'warning',
        5.2,
        true
      );
      sound.playSealActivate();
      this.saveProgress();
      this.emitHud();
      return;
    }
    if (opt === 'decipher') {
      if (this.relics >= 3 || this.collectedLogIds.size >= 12) {
        this.choiceModal = null;
        this.endingBranch = 'SECRET';
        this.branchQuestIndex = 0;
        this.day = 10;
        this.chapter = 5;
        this.isNight = false;
        this.timeOfDay = 0.22;
        this.radiationStorm = false;
        this.showBanner('CHƯƠNG 5 · KÝ ỨC VÒNG LẶP');
        this.showSubtitle(
          '3 mảnh di vật đã cộng hưởng! Hoàn thành 3 nhiệm vụ cuối để mở sự thật vòng lặp!',
          'BÍ MẬT CỔ ĐẠI',
          'science',
          5.2,
          true
        );
        sound.playSealActivate();
        this.saveProgress();
        this.emitHud();
        return;
      } else {
        this.choiceModal = curQ.optionalChoice || null;
        this.showSubtitle(
          'Cần đủ 3 Mảnh Di Vật hoặc 12 nhật kí ký ức để mở nhánh bí mật.',
          'HỆ THỐNG',
          'warning',
          4
        );
        this.emitHud();
        return;
      }
    }
    // Tiếp tục cải tạo sang Ngày 10 (nhánh Kết tốt)
    this.choiceModal = null;
    this.endingBranch = 'GOOD';
    this.branchQuestIndex = 0;
    this.completeCurrentQuest();
    this.emitHud();
  }

  private getCurrentQuest(): QuestDef {
    if (this.endingBranch === 'CHOICE') {
      return CHOICE_QUESTS[clamp(this.branchQuestIndex, 0, CHOICE_QUESTS.length - 1)];
    }
    if (this.endingBranch === 'SECRET') {
      return SECRET_QUESTS[clamp(this.branchQuestIndex, 0, SECRET_QUESTS.length - 1)];
    }
    return QUESTS[clamp(this.questIndex, 0, QUESTS.length - 1)];
  }

  private showSubtitle(
    text: string,
    speaker: string,
    tone: 'normal' | 'warning' | 'horror' | 'science',
    duration = 4.5,
    speakVoice = false
  ): void {
    this.subtitle = text;
    this.subtitleSpeaker = speaker;
    this.subtitleTone = tone;
    this.subtitleTimer = duration;
    if (speakVoice) {
      sound.speak(text, tone === 'horror' ? 'whisper' : tone === 'warning' ? 'serious' : 'calm');
    }
  }

  private showBanner(text: string): void {
    this.progressBanner = text;
    this.progressBannerTimer = 2.8;
  }

  /** Nút HÀNH ĐỘNG duy nhất — tự làm mọi việc phù hợp theo ngữ cảnh */
  public performAction(): void {
    if (this.hiddenNoteOpen) {
      this.closeHiddenNote();
      return;
    }
    if (this.screen !== 'PLAYING' || this.choiceModal) return;
    sound.unlock();

    // 1. Ưu tiên khai thác mỏ tài nguyên nếu đứng ngay sát mỏ
    const resNode = this.resourceNodes.find(
      (n) => n.amount > 0 && Math.hypot(this.playerX - n.x, this.playerY - n.y) < 62
    );

    const quest = this.getCurrentQuest();
    const dQuest = Math.hypot(this.playerX - quest.targetX, this.playerY - quest.targetY);

    // 2. Ưu tiên nhiệm vụ hiện tại nếu đang trong vòng sáng mục tiêu
    if (dQuest <= quest.targetRadius + 32) {
      if (quest.kind === 'craft') {
        this.openCraftingTrigger += 1;
        this.emitHud();
        return;
      }
      if (quest.kind === 'choice_terra' && quest.optionalChoice) {
        this.choiceModal = quest.optionalChoice;
        this.keys.clear();
        this.touchVec = { x: 0, y: 0 };
        this.emitHud();
        return;
      }
      if (quest.kind === 'ending_ship') {
        const type: EndingType = this.health > 0 ? 'GOOD' : 'BAD';
        this.endingType = type;
        this.unlockEnding(type);
        this.shipLandingProgress = 0.05;
        this.isNight = false;
        this.screen = 'ENDING';
        sound.playSealActivate();
        this.emitHud();
        return;
      }
      if (quest.kind === 'ending_branch') {
        const type: EndingType = this.endingBranch === 'SECRET' ? 'SECRET' : 'CHOICE';
        this.endingType = type;
        this.unlockEnding(type);
        this.isNight = false;
        this.screen = 'ENDING';
        sound.playSealActivate();
        this.emitHud();
        return;
      }
      // Ở chế độ Khó / Ác Mộng, kiểm tra nguyên liệu trước khi dựng công trình
      if (quest.kind === 'build' && quest.structureId && !this.tryPayBuildCost(quest.structureId)) {
        return;
      }
      this.completeCurrentQuest();
      return;
    }

    // 2b. Sửa trực tiếp tháp đèn hỏng nếu đang đứng gần tháp đèn khi mất điện
    const brokenLamp = this.structures.find(
      (s) => s.kind === 'lamp' && s.broken && Math.hypot(this.playerX - s.x, this.playerY - s.y) < 92
    );
    if (brokenLamp) {
      brokenLamp.broken = false;
      brokenLamp.active = true;
      this.vanishFrenziedCreatures();
      this.emitHud();
      return;
    }

    // 2c. Mở Bàn Chế Tạo riêng biệt khi đứng gần nó
    const bench = this.structures.find((s) => s.id === 'crafting_bench');
    if (bench && Math.hypot(this.playerX - bench.x, this.playerY - bench.y) < 82) {
      this.openCraftingTrigger += 1;
      this.emitHud();
      return;
    }

    // 2d. Tờ giấy gợi ý ở căn cứ (chỉ xuất hiện Ngày 1–3, biến mất từ Ngày 4)
    if (this.day <= 3 && Math.hypot(this.playerX - HIDDEN_NOTE_POS.x, this.playerY - HIDDEN_NOTE_POS.y) < 76) {
      this.openHiddenNote();
      return;
    }

    // 2e. Thu thập mảnh hắc ám đã mở khóa theo ngày (Ngày 3, 6, 9) — bùng nổ mạnh khi nhặt!
    const shard = HIDDEN_QUEST_STEPS.find(
      (s) =>
        this.day >= s.unlockDay &&
        !this.collectedHiddenShardIds.has(s.id) &&
        Math.hypot(this.playerX - s.x, this.playerY - s.y) < 88
    );
    if (shard) {
      this.collectedHiddenShardIds.add(shard.id);
      this.hiddenQuestStep = this.collectedHiddenShardIds.size;

      // Hiệu ứng bùng nổ lớn khi nhặt 1 mảnh hắc ám
      this.spawnBurst(shard.x, shard.y - 16, '#f0abfc', 36, 'seal');
      this.spawnBurst(shard.x, shard.y - 16, '#a855f7', 30, 'spark');
      this.spawnBurst(shard.x, shard.y - 16, '#38bdf8', 20, 'spark');
      this.spawnBurst(shard.x, shard.y - 16, '#ffffff', 16, 'build');
      this.shardShockwaves.push(
        { x: shard.x, y: shard.y - 12, age: 0, maxAge: 0.95, maxR: 260, color: '#f0abfc' },
        { x: shard.x, y: shard.y - 12, age: -0.14, maxAge: 1.05, maxR: 340, color: '#a855f7' },
        { x: shard.x, y: shard.y - 12, age: -0.26, maxAge: 1.1, maxR: 180, color: '#ffffff' }
      );
      this.scareFlash = 0.92;
      this.glitchTimer = 0.52;
      this.shakeTimer = 0.78;
      this.shakeIntensity = 13;
      sound.playFlareBoom();
      sound.playCinematicBoom(1.2);
      sound.playSealActivate();

      this.saveProgress();
      this.showBanner(
        this.hiddenQuestStep >= HIDDEN_QUEST_STEPS.length
          ? 'MẢNH HẮC ÁM 3/3!'
          : `MẢNH HẮC ÁM ${this.hiddenQuestStep}/${HIDDEN_QUEST_STEPS.length}`
      );
      this.showSubtitle(
        this.hiddenQuestStep >= HIDDEN_QUEST_STEPS.length
          ? 'Năng lượng bùng phát dữ dội! Bạn đã thu đủ cả 3 mảnh hắc ám.'
          : shard.narration,
        shard.speaker,
        'science',
        5.4
      );
      this.emitHud();
      return;
    }

    // 2f. Con rồng nhỏ ở vùng yên tĩnh không bóng quái vật — ăn đủ 3 mảnh hắc ám để mở KẾT ẨN
    if (Math.hypot(this.playerX - DRAGON_NEST.x, this.playerY - DRAGON_NEST.y) < 98) {
      if (this.hiddenQuestStep >= HIDDEN_QUEST_STEPS.length) {
        this.spawnBurst(DRAGON_NEST.x, DRAGON_NEST.y - 14, '#f0abfc', 42, 'seal');
        this.endingType = 'HIDDEN';
        this.unlockEnding('HIDDEN');
        this.isNight = false;
        this.screen = 'ENDING';
        sound.playSealActivate();
        this.emitHud();
      } else {
        sound.playBirdChirp();
        this.spawnBurst(DRAGON_NEST.x, DRAGON_NEST.y - 14, '#bae6fd', 10, 'spark');
        this.showSubtitle(
          `Con rồng nhỏ khẽ rúc vào tay bạn... (${this.hiddenQuestStep}/${HIDDEN_QUEST_STEPS.length} mảnh hắc ám).`,
          'RỒNG NHỎ',
          'science',
          4.2
        );
        this.emitHud();
      }
      return;
    }

    // 3. Khai thác mỏ nguyên liệu (cho chế tạo kiểu Minecraft)
    if (resNode) {
      this.mineResourceNode(resNode);
      return;
    }

    // 4. Thu hoạch thức ăn nếu đứng cạnh luống cây trong Nhà Kính
    const gh = this.structures.find((s) => s.id === 'greenhouse');
    if (gh?.built) {
      const node = this.harvestNodes.find(
        (n) => n.ready && Math.hypot(this.playerX - n.x, this.playerY - n.y) < 70
      );
      if (node) {
        this.harvestFoodNode(node);
        return;
      }
    }

    // 5. Nếu đang bị thương & có thức ăn dự trữ -> ăn ngay để hồi 1 máu
    if (this.health < this.maxHealth && this.foodReserve > 0) {
      this.consumeFood();
      return;
    }

    // 5b. Nhặt nhiên liệu năng lượng gần người chơi (Than / Dầu / Củi / Pin)
    const fuel = this.fuelDrops.find(
      (f) => !f.collected && Math.hypot(this.playerX - f.x, this.playerY - f.y) < 68
    );
    if (fuel) {
      this.collectFuelDrop(fuel);
      return;
    }

    // 6. Thu thập vật phẩm phụ gần người chơi
    const col = this.collectibles.find(
      (c) => !c.collected && Math.hypot(this.playerX - c.x, this.playerY - c.y) < 72
    );
    if (col) {
      this.collectItem(col);
    }
  }

  private getRequiredBuildCost(structureId: string): Record<MaterialId, number> {
    const base = STRUCTURE_BUILD_COSTS[structureId];
    const diff = getDifficultyConfig(this.difficulty);
    const out: Record<MaterialId, number> = { scrap: 0, ice: 0, biomass: 0, crystal: 0 };
    if (!base) return out;
    // Ở Dễ / Thường nhiệm vụ dựng chính không bắt buộc trừ nguyên liệu để giữ nhịp mượt
    if (this.difficulty === 'easy' || this.difficulty === 'normal') return out;
    (Object.keys(base) as MaterialId[]).forEach((m) => {
      out[m] = Math.ceil((base[m] || 0) * (diff.resourceCostMult - 0.5));
    });
    return out;
  }

  private tryPayBuildCost(structureId: string): boolean {
    const cost = this.getRequiredBuildCost(structureId);
    const missing: string[] = [];
    (Object.keys(cost) as MaterialId[]).forEach((m) => {
      if (this.inventory[m] < cost[m]) {
        missing.push(`${cost[m] - this.inventory[m]} ${MATERIALS[m].shortName}`);
      }
    });
    if (missing.length > 0) {
      if (this.repairKits > 0) {
        this.repairKits -= 1;
        this.missingBuildHint = null;
        this.showSubtitle('Đã dùng Bộ sửa chữa công trình để thay thế nguyên liệu thiếu!', 'CHẾ TẠO', 'normal', 3.2);
        return true;
      }
      this.missingBuildHint = `Thiếu: ${missing.join(', ')}`;
      this.showSubtitle(
        `Chế độ này cần thu thập thêm nguyên liệu: ${missing.join(', ')}. Khai thác mỏ xung quanh căn cứ!`,
        'THIẾU NGUYÊN LIỆU',
        'warning',
        4.2
      );
      this.emitHud();
      return false;
    }
    (Object.keys(cost) as MaterialId[]).forEach((m) => {
      this.inventory[m] -= cost[m];
    });
    this.missingBuildHint = null;
    return true;
  }

  private mineResourceNode(node: ResourceNode): void {
    const diff = getDifficultyConfig(this.difficulty);
    node.amount -= 1;
    if (node.amount <= 0) node.respawnTimer = diff.resourceRespawnSec;
    const gain = this.hasDrill ? 2 : 1;
    this.inventory[node.material] += gain;
    sound.playMineHit();
    this.spawnBurst(node.x, node.y, MATERIALS[node.material].color, 10, 'build');
    this.showSubtitle(
      `Đã khai thác +${gain} ${MATERIALS[node.material].name}. (Tới Bàn chế tạo để chế tạo)`,
      'THU THẬP',
      'normal',
      2.4
    );
    this.emitHud();
  }

  /** Chế tạo vật phẩm/công trình từ bàn chế tạo 3x3 kiểu Minecraft */
  public craftRecipe(recipe: CraftRecipe): boolean {
    const diff = getDifficultyConfig(this.difficulty);
    const costs = getRecipeCosts(recipe, diff.resourceCostMult);
    const canAfford = (Object.keys(costs) as MaterialId[]).every(
      (m) => this.inventory[m] >= costs[m]
    );
    if (!canAfford) {
      this.showSubtitle('Chưa đủ nguyên liệu để chế tạo vật phẩm này.', 'CHẾ TẠO', 'warning', 2.8);
      this.emitHud();
      return false;
    }
    (Object.keys(costs) as MaterialId[]).forEach((m) => {
      this.inventory[m] -= costs[m];
    });

    sound.playCraftSuccess();
    this.spawnBurst(this.playerX, this.playerY, recipe.iconColor, 18, 'build');

    switch (recipe.id) {
      case 'portable_lamp': {
        this.structures.push({
          id: `portable_${Date.now()}` as Structure['id'],
          name: 'Đèn dã ngoại',
          x: this.playerX + Math.cos(this.playerDir) * 34,
          y: this.playerY + Math.sin(this.playerDir) * 34,
          width: 34,
          height: 68,
          built: true,
          buildProgress: 1,
          active: true,
          lightRadius: 210,
          kind: 'lamp',
        });
        this.showSubtitle('Đã chế tạo & đặt Đèn dã ngoại an toàn ngay cạnh bạn!', 'CHẾ TẠO', 'normal', 3.4);
        break;
      }
      case 'med_ration':
        this.foodReserve = Math.min(this.maxFoodReserve, this.foodReserve + recipe.baseYield);
        this.showSubtitle(`Đã chế tạo +${recipe.baseYield} khẩu phần cứu thương!`, 'CHẾ TẠO', 'normal', 3);
        break;
      case 'flare':
        this.flares += 1;
        this.showSubtitle('Đã chế tạo +1 Pháo sáng! Bấm Q để đẩy lùi quái vật xung quanh.', 'CHẾ TẠO', 'normal', 3.5);
        break;
      case 'battery_pack':
        this.blackout = false;
        this.batteryBoostTimer = 45;
        this.energy = clamp(this.energy + 45, 0, 100);
        this.lowEnergyWarned = false;
        this.showSubtitle(
          `Pin năng lượng đã kích hoạt! +45% năng lượng (${Math.round(this.energy)}%) & đèn pin tăng tầm 45s.`,
          'CHẾ TẠO',
          'normal',
          3.8
        );
        break;
      case 'mining_drill':
        this.hasDrill = true;
        this.showSubtitle('Đã chế tạo Mũi khoan! Từ nay mỗi lần khai thác nhận gấp đôi.', 'CHẾ TẠO', 'normal', 3.8);
        break;
      case 'oxygen_kit':
        this.atmosphere = clamp(this.atmosphere + 3, 0, 100);
        this.health = Math.min(this.maxHealth, this.health + 1);
        this.showSubtitle('Lõi lọc khí nén kích hoạt! +3% Khí quyển & hồi 1 máu.', 'CHẾ TẠO', 'normal', 3.5);
        break;
      case 'repair_kit':
        this.repairKits += 1;
        this.showSubtitle('Đã chế tạo Bộ sửa chữa công trình (+1).', 'CHẾ TẠO', 'normal', 3.2);
        break;
    }

    // Nếu đang làm nhiệm vụ yêu cầu chế tạo đúng vật phẩm này thì tự động hoàn thành!
    const activeQ = this.getCurrentQuest();
    if (activeQ.kind === 'craft' && activeQ.requiredCraftId === recipe.id) {
      this.completeCurrentQuest();
      return true;
    }

    this.saveProgress();
    this.emitHud();
    return true;
  }

  /** Bật/tắt đèn căn cứ (ở Giai đoạn 3+, tắt đèn khiến tất cả tối đen và quái vật nổi điên truy đuổi) */
  public toggleLights(): void {
    if (this.screen !== 'PLAYING') return;
    sound.unlock();
    const anyBrokenLamp = this.structures.some((s) => s.kind === 'lamp' && s.broken);
    if (this.lightsOn) {
      if (this.day >= 6 || this.chapter >= 3) {
        this.triggerStage3LampOutage(false);
      } else {
        this.lightsOn = false;
        this.showSubtitle('Đã tắt đèn căn cứ. (Từ Giai đoạn 3 tắt đèn sẽ làm quái vật nổi điên!)', 'HỆ THỐNG ĐÈN', 'warning', 3.4);
      }
    } else {
      if (this.energy <= 0) {
        this.showSubtitle(
          'Hết năng lượng (0%)! Hãy đi nhặt Than, Dầu, Củi hoặc Pin xung quanh để có điện lại!',
          'HẾT NĂNG LƯỢNG',
          'horror',
          4.2
        );
      } else if (anyBrokenLamp) {
        this.showSubtitle(
          'Có tháp đèn đang bị hỏng! Hãy đi theo vòng sáng mục tiêu để sửa đèn!',
          'ĐÈN HỎNG',
          'horror',
          3.8
        );
      } else {
        this.vanishFrenziedCreatures();
      }
    }
    this.emitHud();
  }

  private collectFuelDrop(f: FuelDrop): void {
    const diff = getDifficultyConfig(this.difficulty);
    f.collected = true;
    f.respawnTimer = diff.fuelRespawnSec;
    const meta = FUEL_META[f.kind];
    const gained = Math.max(8, Math.round(f.amount * diff.fuelGainMult));
    const wasEmpty = this.energy <= 0;
    this.energy = clamp(this.energy + gained, 0, 100);
    if (this.energy > 28) this.lowEnergyWarned = false;
    sound.playAutoPickup();
    this.spawnBurst(f.x, f.y, meta.color, 12, 'build');
    if (wasEmpty && !this.lightsOn) {
      this.showSubtitle(
        `Đã nhặt ${meta.name} (+${gained}% năng lượng)! Bấm L (hoặc nút Đèn) để bật đèn trở lại!`,
        'NĂNG LƯỢNG',
        'warning',
        3.8
      );
    } else {
      this.showSubtitle(
        `Đã nhặt ${meta.name} (+${gained}% năng lượng · Hiện có ${Math.round(this.energy)}%)`,
        'NĂNG LƯỢNG',
        'normal',
        2.5
      );
    }
    this.emitHud();
  }

  /** Kích hoạt sự cố mất đèn Giai đoạn 3: tất cả tối đen, quái vật nổi điên truy đuổi */
  private triggerStage3LampOutage(breakLamp = true, outOfEnergy = false): void {
    this.lightsOn = false;
    this.lampOutageActive = true;
    this.frenzyActive = true;
    this.isNight = true;
    this.arrowGlitch = true;
    this.glitchTimer = 0.75;
    this.shakeTimer = 0.55;
    this.shakeIntensity = 11;
    sound.playPsychologicalSting(0);
    sound.playCreatureGrowl(0, 1.0);

    if (breakLamp) {
      const lw = this.structures.find((s) => s.id === 'lamp_west') || this.structures.find((s) => s.kind === 'lamp');
      if (lw) {
        lw.built = true;
        lw.broken = true;
        lw.active = false;
      }
    }

    // Đưa tất cả sinh vật vào trạng thái điên cuồng và áp sát từ nhiều hướng
    this.creatures.forEach((c, idx) => {
      c.harmless = false;
      c.state = 'frenzy';
      c.alpha = 1;
      const dist = Math.hypot(c.x - this.playerX, c.y - this.playerY);
      if (dist > 640 || dist < 170) {
        const angle = (idx / Math.max(1, this.creatures.length)) * Math.PI * 2 + 0.4;
        c.x = clamp(this.playerX + Math.cos(angle) * (320 + idx * 45), 140, WORLD_WIDTH - 140);
        c.y = clamp(this.playerY + Math.sin(angle) * (320 + idx * 45), 140, WORLD_HEIGHT - 140);
      }
    });

    this.showSubtitle(
      outOfEnergy
        ? 'HẾT NĂNG LƯỢNG! ĐÈN TỰ TẮT — QUÁI VẬT NỔI ĐIÊN! NHẶT THAN/DẦU/CỦI/PIN RỒI BẬT ĐÈN!'
        : breakLamp
          ? 'CẢNH BÁO! ĐÈN BỊ HỎNG — TẤT CẢ TỐI ĐEN! QUÁI VẬT ĐÃ NỔI ĐIÊN — SỬA ĐÈN NGAY!'
          : 'ĐÈN ĐÃ TẮT — TẤT CẢ TỐI ĐEN! QUÁI VẬT ĐÃ NỔI ĐIÊN — BẬT LẠI ĐÈN ĐỂ CHÚNG BIẾN MẤT!',
      'KHẨN CẤP',
      'horror',
      5.5,
      true
    );
  }

  /** Khi đèn được sửa/bật lại: ánh sáng bùng lên và toàn bộ quái vật điên cuồng biến mất */
  private vanishFrenziedCreatures(): void {
    this.lightsOn = true;
    this.lampOutageActive = false;
    this.frenzyActive = false;
    this.blackout = false;
    this.arrowGlitch = false;
    for (const s of this.structures) {
      if (s.kind === 'lamp' && s.built) {
        s.broken = false;
        s.active = true;
      }
    }
    this.scareFlash = 0.8;
    this.shakeTimer = 0.25;
    this.shakeIntensity = 6;
    sound.playSealActivate();

    for (const c of this.creatures) {
      if (c.state === 'frenzy' || c.state === 'chase' || c.state === 'stare') {
        this.spawnBurst(c.x, c.y - 16, '#fde68a', 20, 'seal');
        c.state = 'vanished';
        c.stateTimer = 18;
        c.alpha = 0;
        c.x = c.homeX;
        c.y = c.homeY;
      }
    }

    this.showSubtitle(
      'Đèn đã sáng trở lại! Tất cả quái vật điên cuồng đã biến mất vào bóng tối.',
      'AN TOÀN',
      'normal',
      4.5,
      true
    );
  }

  public useFlare(): void {
    if (this.flares <= 0 || this.screen !== 'PLAYING') return;
    this.flares -= 1;
    this.scareFlash = 0.85;
    this.shakeTimer = 0.35;
    this.shakeIntensity = 8;
    sound.playFlareBoom();
    this.spawnBurst(this.playerX, this.playerY, '#fde68a', 36, 'seal');

    let stunned = 0;
    for (const c of this.creatures) {
      if (Math.hypot(c.x - this.playerX, c.y - this.playerY) < 420 && c.state !== 'dormant') {
        c.state = 'retreat';
        c.stateTimer = 6.0;
        stunned += 1;
      }
    }
    this.showSubtitle(
      stunned > 0
        ? `Pháo sáng bùng nổ! Đã đẩy lùi ${stunned} sinh vật trong bóng tối.`
        : 'Pháo sáng đã kích hoạt!',
      'PHÁO SÁNG',
      'warning',
      3.0
    );
    this.emitHud();
  }

  public consumeFood(): void {
    if (this.foodReserve <= 0 || this.health >= this.maxHealth) return;
    this.foodReserve -= 1;
    this.health = Math.min(this.maxHealth, this.health + 1);
    sound.playHeal();
    this.spawnBurst(this.playerX, this.playerY, '#4ade80', 12, 'build');
    this.showSubtitle('Đã ăn 1 phần thức ăn. Hồi 1 máu.', 'SỨC KHỎE', 'normal', 2.4);
    this.emitHud();
  }

  private harvestFoodNode(node: HarvestNode): void {
    node.ready = false;
    node.growth = 0.1;
    node.respawnTimer = 18;
    sound.playHeal();
    if (this.health < this.maxHealth) {
      this.health += 1;
      this.showSubtitle('Đã thu hoạch và ăn ngay. Hồi 1 máu!', 'NHÀ KÍNH', 'normal', 2.6);
    } else if (this.foodReserve < this.maxFoodReserve) {
      this.foodReserve += 1;
      this.showSubtitle(`Đã cất 1 phần thức ăn dự trữ (${this.foodReserve}/${this.maxFoodReserve}).`, 'NHÀ KÍNH', 'normal', 2.6);
    } else {
      this.showSubtitle('Túi thức ăn dự trữ đã đầy.', 'NHÀ KÍNH', 'normal', 2.2);
    }
    this.spawnBurst(node.x, node.y, '#4ade80', 10, 'build');
    this.emitHud();
  }

  private collectItem(col: Collectible): void {
    col.collected = true;
    sound.playActionBuild();
    if (col.kind === 'supply') {
      this.foodReserve = Math.min(this.maxFoodReserve, this.foodReserve + 2);
      this.showSubtitle('Nhặt được hộp tiếp tế (+2 thức ăn dự trữ).', 'TIẾP TẾ', 'normal', 3);
    } else if (col.kind === 'relic') {
      this.relics = Math.min(3, this.relics + 1);
      sound.playSealActivate();
      this.showSubtitle(`Đã thu thập ${col.title}! (${this.relics}/3)`, 'DI VẬT CỔ', 'warning', 4);
    } else if (col.kind === 'crew') {
      this.crewRescued = true;
      this.showSubtitle('Đã giải cứu Kỹ sư Minh! Đưa về vùng sáng an toàn.', 'CỨU HỘ', 'normal', 3.8);
    } else {
      this.showSubtitle(`Đã ghi nhận: ${col.title}`, 'KHÁM PHÁ', 'science', 3.2);
    }
    if (col.logId) {
      this.unlockLog(col.logId);
    }
    this.spawnBurst(col.x, col.y, col.kind === 'relic' ? '#fbbf24' : '#38bdf8', 18, 'build');
  }

  private unlockLog(logId: string): void {
    if (!STORY_LOGS[logId] || this.collectedLogIds.has(logId)) return;
    this.collectedLogIds.add(logId);
    this.unreadLogs += 1;
  }

  private completeCurrentQuest(): void {
    const q = this.getCurrentQuest();

    // Dựng hoặc sửa công trình
    if (q.structureId) {
      const s = this.structures.find((st) => st.id === q.structureId);
      if (s) {
        if (!s.built) {
          s.built = true;
          s.buildProgress = 0.25;
        }
        s.broken = false;
        s.active = !(q.id === 'c1_freeze_heater' || q.id === 'c2_lock_scrubber');
        if (q.kind === 'seal_pillar') {
          sound.playSealActivate();
          this.spawnBurst(s.x, s.y - 40, '#38bdf8', 28, 'seal');
          this.shakeTimer = 0.35;
          this.shakeIntensity = 7;
        } else {
          sound.playActionBuild();
          this.spawnBurst(s.x, s.y, '#fbbf24', 20, 'build');
        }
        if (q.id === 'q30_repair_power') {
          this.blackout = false;
          this.vanishFrenziedCreatures();
        } else if (s.kind === 'lamp' && (this.lampOutageActive || this.frenzyActive || q.kind === 'repair')) {
          this.vanishFrenziedCreatures();
        }
      }
    }

    // Thu hoạch nhiệm vụ
    if (q.kind === 'harvest') {
      const readyNode = this.harvestNodes.find((n) => n.ready) || this.harvestNodes[0];
      this.harvestFoodNode(readyNode);
    }

    // Thu thập vật phẩm nhiệm vụ
    if (q.collectibleId) {
      const col = this.collectibles.find((c) => c.id === q.collectibleId);
      if (col && !col.collected) {
        this.collectItem(col);
      }
    }

    if (q.logId) {
      this.unlockLog(q.logId);
    }

    if (q.isSideQuest && !this.sideQuestsDone.includes(q.id)) {
      this.sideQuestsDone.push(q.id);
    }

    // Khôi phục bầu khí quyển
    if (!this.terraformingHalted && q.atmosphereGain > 0) {
      this.atmosphere = clamp(this.atmosphere + q.atmosphereGain, 0, 100);
    }

    // Hiệu ứng sợ hãi theo cốt truyện
    if (q.scareEvent) {
      this.triggerScareEvent(q.scareEvent);
    } else if (q.narration) {
      this.showSubtitle(q.narration, q.chapterTitle.toUpperCase(), q.day >= 4 ? 'warning' : 'normal', 4.6, false);
    }

    // Đẩy bước hướng dẫn nếu đang trong phần tutorial
    if (this.tutorialStep >= 0 && q.id === 'q1_oxygen') {
      this.tutorialStep = 2;
      this.tutorialTimer = 4.8;
      this.showSubtitle(TUTORIAL_STEPS[2], 'HƯỚNG DẪN', 'normal', 4.6, true);
    } else if (this.tutorialStep >= 0 && q.id === 'q3_harvest_tutorial') {
      this.tutorialStep = 4;
      this.tutorialTimer = 5.5;
      this.showSubtitle(TUTORIAL_STEPS[4], 'HƯỚNG DẪN', 'normal', 5.2, true);
    } else if (q.id === 'q4_lamp_north') {
      this.tutorialStep = -1;
      this.showSubtitle(TUTORIAL_STEPS[6], 'CẢNH BÁO', 'warning', 5.2, true);
    }

    // Chuyển ngày / đêm
    if (q.triggerNight) {
      this.isNight = true;
      this.timeOfDay = 0.78;
      if (q.day === 10) {
        this.finalNightTimer = 180;
        this.spawnFinalNightSwarm();
      } else if (this.day >= 6 && q.scareEvent !== 'stage3_lamp_out') {
        this.wakeNightCreatures(true);
      }
    }
    if (q.advanceDay) {
      this.day = Math.min(10, this.day + 1);
      this.isNight = false;
      this.timeOfDay = 0.2;
      this.radiationStorm = false;
      // Đánh thức lại sinh vật cho các đêm 7, 8, 9 sau khi từng biến mất ở sự kiện sửa đèn
      if (this.day >= 7 && !this.lampOutageActive && !this.frenzyActive) {
        this.wakeNightCreatures(false);
      }
      this.showBanner(`NGÀY ${this.day} · BÌNH MINH`);
      if (this.day === 4) {
        this.showBanner('CHƯƠNG 2 · HÀNH TINH THỨC GIẤC');
      } else if (this.day === 6) {
        this.showBanner('CHƯƠNG 3 · SINH VẬT ĐÃ THỨC TỈNH');
      } else if (this.day === 8) {
        this.showBanner('CHƯƠNG 4 · ĐÊM KHÔNG TRĂNG');
      } else if (this.day === 10) {
        this.showBanner('CHƯƠNG 5 · TÍN HIỆU CUỐI CÙNG');
      }
    }

    // Chuyển sang nhiệm vụ kế tiếp (theo nhánh nếu đã chọn ở Ngày 9)
    if (this.endingBranch === 'CHOICE') {
      if (this.branchQuestIndex < CHOICE_QUESTS.length - 1) {
        this.branchQuestIndex += 1;
      }
      this.chapter = this.getCurrentQuest().chapter;
    } else if (this.endingBranch === 'SECRET') {
      if (this.branchQuestIndex < SECRET_QUESTS.length - 1) {
        this.branchQuestIndex += 1;
      }
      this.chapter = this.getCurrentQuest().chapter;
    } else if (this.questIndex < QUESTS.length - 1) {
      this.questIndex += 1;
      const nextQ = this.getCurrentQuest();
      this.chapter = nextQ.chapter;
    }

    this.saveProgress();
    this.emitHud();
  }

  private triggerScareEvent(event: NonNullable<QuestDef['scareEvent']>): void {
    switch (event) {
      case 'radio_whisper':
        sound.playRadioStatic(0.9, 0.22, 0.4);
        this.glitchTimer = 0.45;
        this.showSubtitle('...rè rè... "Chỉ huy... nghe rõ không?" ...tín hiệu mất...', 'RADIO', 'warning', 4.5, false);
        break;
      case 'greenhouse_shadow':
        // Cảnh hù đầu tiên trong Nhà Kính ngày 4!
        this.greenhouseDarkTimer = 2.0;
        this.greenhouseHandprint = true;
        this.scareFlash = 0.9;
        this.glitchTimer = 0.7;
        this.shakeTimer = 0.5;
        this.shakeIntensity = 9;
        sound.playPsychologicalSting(0.6);
        // Hiện bóng đen ngay sau kính nhà kính rồi biến mất
        const st = this.creatures.find((c) => c.id === 'cr_stalker_2');
        if (st) {
          st.x = 2040;
          st.y = 1320;
          st.state = 'stare';
          st.stateTimer = 1.9;
          st.harmless = true;
          st.alpha = 0.95;
        }
        this.showSubtitle('Đèn tắt 2 giây... Có bóng người đứng ngay sau kính nhà kính!', 'CẢNH BÁO', 'horror', 4.8, true);
        break;
      case 'door_knock':
        sound.playDoorKnock(-0.5);
        this.shakeTimer = 0.25;
        this.shakeIntensity = 4;
        this.showSubtitle('Cộc... cộc... cộc... Có ai đó đang gõ cửa từ ngoài không có oxy.', 'ÂM THANH LẠ', 'horror', 4.4, false);
        break;
      case 'blackout_start':
        this.blackout = true;
        this.isNight = true;
        this.timeOfDay = 0.84;
        this.glitchTimer = 0.65;
        this.arrowGlitch = true;
        sound.playPsychologicalSting(0);
        this.showSubtitle('MẤT ĐIỆN TOÀN CĂN CỨ! Quay về khởi động lại Máy tạo oxy ngay!', 'KHẨN CẤP', 'horror', 5.2, true);
        break;
      case 'stage3_lamp_out':
        this.triggerStage3LampOutage(true);
        break;
      case 'rad_storm':
        this.radiationStorm = true;
        this.radStormTimer = 25;
        sound.playRadioStatic(0.8, 0.25, 0);
        this.showSubtitle('BÃO BỨC XẠ! Đứng gần Lá chắn bức xạ hoặc vùng sáng căn cứ!', 'CẢNH BÁO', 'warning', 4.5, false);
        break;
      case 'final_swarm':
        this.isNight = true;
        this.timeOfDay = 0.88;
        this.shakeTimer = 0.6;
        this.shakeIntensity = 10;
        sound.playCreatureGrowl(0, 1.0);
        this.showSubtitle('Chúng bao vây căn cứ rồi! Kích hoạt cả 4 Trụ Phong Ấn!', 'ĐÊM CUỐI CÙNG', 'horror', 5.5, true);
        break;
    }
  }

  private spawnFinalNightSwarm(): void {
    const spots = [
      [1420, 1080], [2180, 1100], [2240, 1680], [1420, 1740],
      [1780, 960], [1820, 1890],
    ];
    this.creatures.forEach((c, idx) => {
      const spot = spots[idx % spots.length];
      c.x = spot[0];
      c.y = spot[1];
      c.harmless = false;
      c.state = 'chase';
      c.alpha = 0.92;
      c.speed = Math.max(c.speed, 138);
    });
  }

  private update(dt: number): void {
    // Tạm dừng toàn bộ thế giới & quái vật khi bảng chọn ending Ngày 9 hoặc tờ giấy gợi ý đang mở
    if (this.screen === 'PLAYING' && (this.choiceModal || this.hiddenNoteOpen)) {
      sound.updateAmbience(dt, {
        day: this.day,
        isNight: this.isNight,
        chased: false,
        lowHealth: this.health <= (this.maxHealth <= 3 ? 1 : 2),
        raining: this.atmosphere >= 45 && !this.radiationStorm,
        radiationStorm: this.radiationStorm,
        oxygenDistanceFactor: 0,
        blackout: this.blackout,
        playing: false,
      });
      return;
    }

    this.elapsed += dt;

    // Hiệu ứng tàu hạ cánh khi kết thúc tốt
    if (this.screen === 'ENDING' && this.endingType === 'GOOD') {
      this.shipLandingProgress = Math.min(1, this.shipLandingProgress + dt * 0.35);
      return;
    }

    // Màn hình Title vẫn chạy nền sống động
    if (this.screen === 'TITLE') {
      this.camX = BASE_CENTER_X - window.innerWidth * 0.5 + Math.sin(this.elapsed * 0.2) * 80;
      this.camY = BASE_CENTER_Y - window.innerHeight * 0.5 + Math.cos(this.elapsed * 0.16) * 40;
      this.updateParticles(dt);
      return;
    }

    if (this.screen !== 'PLAYING') return;

    // Hết thời gian phụ đề / banner
    if (this.subtitleTimer > 0) {
      this.subtitleTimer -= dt;
      if (this.subtitleTimer <= 0) this.subtitle = null;
    }
    if (this.progressBannerTimer > 0) {
      this.progressBannerTimer -= dt;
      if (this.progressBannerTimer <= 0) this.progressBanner = null;
    }
    if (this.tutorialStep >= 0 && this.tutorialStep < 2) {
      this.tutorialTimer -= dt;
      if (this.tutorialTimer <= 0) {
        this.tutorialStep += 1;
        this.tutorialTimer = 5.0;
        this.showSubtitle(TUTORIAL_STEPS[this.tutorialStep], 'HƯỚNG DẪN', 'normal', 4.8, true);
      }
    }

    // Đếm ngược jumpscare
    if (this.jumpscareTimer > 0) {
      this.jumpscareTimer -= dt;
      if (this.jumpscareTimer <= 0) {
        this.jumpscareTimer = 0;
        if (this.health <= 0) {
          this.endingType = 'BAD';
          this.unlockEnding('BAD');
          this.screen = 'ENDING';
          this.saveProgress();
          this.emitHud();
          return;
        }
      }
    }

    // Giảm hiệu ứng chớp / rung / mất đèn nhà kính
    if (this.scareFlash > 0) this.scareFlash = Math.max(0, this.scareFlash - dt * 2.2);
    if (this.glitchTimer > 0) this.glitchTimer = Math.max(0, this.glitchTimer - dt);
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.greenhouseDarkTimer > 0) this.greenhouseDarkTimer = Math.max(0, this.greenhouseDarkTimer - dt);
    if (this.radStormTimer > 0) {
      this.radStormTimer -= dt;
      if (this.radStormTimer <= 0) this.radiationStorm = false;
    }
    if (this.day === 10 && this.isNight && this.finalNightTimer > 0) {
      this.finalNightTimer = Math.max(0, this.finalNightTimer - dt);
    }

    // Đèn chớp tắt vào ban đêm từ ngày 4 trở đi
    if (this.greenhouseDarkTimer > 0) {
      this.lampFlicker = 0.05;
    } else if (this.day >= 4 && this.isNight && !this.blackout) {
      const f = Math.sin(this.elapsed * 19) * Math.sin(this.elapsed * 7.3);
      this.lampFlicker = f < -0.78 && this.day === 10 ? 0.2 : f < -0.92 ? 0.35 : 1;
    } else {
      this.lampFlicker = 1;
    }

    this.arrowGlitch = this.day >= 8 && this.isNight && Math.sin(this.elapsed * 3.1) > 0.72;

    // Công trình tự hoàn thiện animation
    for (const s of this.structures) {
      if (s.built && s.buildProgress < 1) {
        s.buildProgress = Math.min(1, s.buildProgress + dt * 1.9);
      }
    }

    // Giảm hiệu ứng pin năng lượng
    if (this.batteryBoostTimer > 0) {
      this.batteryBoostTimer = Math.max(0, this.batteryBoostTimer - dt);
    }

    // Tiêu hao & nạp năng lượng (Than / Dầu / Củi / Pin) — tụt nhanh hơn ở chế độ khó!
    const energyDiff = getDifficultyConfig(this.difficulty);
    const solar = this.structures.find((s) => s.id === 'solar_array');
    const solarCharging = Boolean(solar?.built && solar.active && !this.isNight);
    const solarRate =
      this.difficulty === 'easy' ? 0.65 : this.difficulty === 'hard' ? 0.32 : this.difficulty === 'nightmare' ? 0.2 : 0.48;
    if (this.lightsOn && !this.lampOutageActive && !this.blackout) {
      if (this.batteryBoostTimer <= 0) {
        const baseDrain = this.day <= 3 ? (this.isNight ? 0.92 : 0.54) : this.isNight ? 1.28 : 0.74;
        const drain = baseDrain * energyDiff.energyDrainMult;
        const net = (solarCharging ? solarRate : 0) - drain;
        this.energy = clamp(this.energy + net * dt, 0, 100);
        if (this.energy <= 20 && this.energy > 0 && !this.lowEnergyWarned) {
          this.lowEnergyWarned = true;
          this.showSubtitle(
            'Năng lượng sắp cạn (dưới 20%)! Hãy đi nhặt Than, Dầu, Củi hoặc Pin để giữ đèn sáng.',
            'CẢNH BÁO ĐIỆN',
            'warning',
            4.2
          );
        }
        if (this.energy <= 0) {
          this.energy = 0;
          if (this.day >= 6 || this.chapter >= 3) {
            this.triggerStage3LampOutage(false, true);
          } else {
            this.lightsOn = false;
            sound.playRadioStatic(0.6, 0.25, 0);
            this.showSubtitle(
              'HẾT NĂNG LƯỢNG! Đèn căn cứ đã tự tắt. Hãy đi nhặt Than, Dầu, Củi hoặc Pin để nạp điện!',
              'MẤT ĐIỆN',
              'horror',
              4.8,
              true
            );
          }
        }
      }
    } else if (solarCharging && this.energy < 100) {
      this.energy = clamp(this.energy + solarRate * 1.6 * dt, 0, 100);
    }

    // Mỏ nguyên liệu tái tạo lại dần
    for (const r of this.resourceNodes) {
      if (r.amount <= 0) {
        r.respawnTimer -= dt;
        if (r.respawnTimer <= 0) r.amount = r.maxAmount;
      }
    }

    // TỰ ĐỘNG NHẶT ĐỒ ĂN rơi trên bản đồ khi người chơi đi lại gần!
    const diff = getDifficultyConfig(this.difficulty);
    for (const d of this.foodDrops) {
      if (d.collected) {
        d.respawnTimer -= dt;
        if (d.respawnTimer <= 0) d.collected = false;
        continue;
      }
      const dist = Math.hypot(this.playerX - d.x, this.playerY - d.y);
      if (dist < diff.foodAutoPickupRadius) {
        // Kéo nhẹ về phía người chơi nếu còn hơi xa
        if (dist > 28) {
          d.x += (this.playerX - d.x) * Math.min(1, dt * 8);
          d.y += (this.playerY - d.y) * Math.min(1, dt * 8);
        } else {
          d.collected = true;
          d.respawnTimer = this.difficulty === 'nightmare' ? 65 : this.difficulty === 'hard' ? 50 : 35;
          sound.playAutoPickup();
          if (this.health < this.maxHealth) {
            this.health += 1;
            this.showSubtitle('Tự động nhặt đồ ăn & hồi 1 máu!', 'TỰ NHẶT', 'normal', 2.0);
          } else if (this.foodReserve < this.maxFoodReserve) {
            this.foodReserve += 1;
            this.showSubtitle(`Tự động nhặt đồ ăn (${this.foodReserve}/${this.maxFoodReserve})`, 'TỰ NHẶT', 'normal', 1.9);
          }
          this.spawnBurst(d.x, d.y, '#4ade80', 8, 'build');
        }
      }
    }

    // TỰ ĐỘNG NHẶT NHIÊN LIỆU (Than đá, Thùng dầu, Củi khô, Pin năng lượng) khi đi lại gần
    for (const f of this.fuelDrops) {
      if (f.collected) {
        f.respawnTimer -= dt;
        if (f.respawnTimer <= 0) f.collected = false;
        continue;
      }
      const dist = Math.hypot(this.playerX - f.x, this.playerY - f.y);
      if (dist < diff.foodAutoPickupRadius + 10) {
        if (dist > 28) {
          f.x += (this.playerX - f.x) * Math.min(1, dt * 8);
          f.y += (this.playerY - f.y) * Math.min(1, dt * 8);
        } else {
          this.collectFuelDrop(f);
        }
      }
    }

    // Cây thức ăn mọc lại
    for (const n of this.harvestNodes) {
      if (!n.ready) {
        n.respawnTimer -= dt;
        n.growth = clamp(1 - n.respawnTimer / 18, 0.1, 1);
        if (n.respawnTimer <= 0) {
          n.ready = true;
          n.growth = 1;
        }
      }
    }

    // Di chuyển người chơi
    if (!this.choiceModal && !this.craftingModalOpen && this.jumpscareTimer <= 0) {
      this.updatePlayerMovement(dt);
    }

    // Cập nhật camera mượt
    const w = window.innerWidth;
    const h = window.innerHeight;
    const targetCamX = clamp(this.playerX - w * 0.5, 0, Math.max(0, WORLD_WIDTH - w));
    const targetCamY = clamp(this.playerY - h * 0.5, 0, Math.max(0, WORLD_HEIGHT - h));
    this.camX += (targetCamX - this.camX) * Math.min(1, dt * 6.5);
    this.camY += (targetCamY - this.camY) * Math.min(1, dt * 6.5);

    // Cập nhật sinh vật, đèn pin, hạt hiệu ứng & sóng xung kích bùng nổ
    const chased = this.updateCreatures(dt);
    this.updateParticles(dt);
    for (const sw of this.shardShockwaves) {
      sw.age += dt;
    }
    this.shardShockwaves = this.shardShockwaves.filter((sw) => sw.age < sw.maxAge);

    // Dấu chân phai dần
    for (const m of this.footsteps) {
      if (m.age >= 0) m.age += dt;
    }
    this.footsteps = this.footsteps.filter((m) => m.age < 14);

    // Hù tâm lí ngẫu nhiên ngày 4 - 9 vào ban đêm
    if (this.day >= 4 && this.isNight && !this.blackout && this.jumpscareTimer <= 0) {
      this.lastWhisperTimer -= dt;
      if (this.lastWhisperTimer <= 0) {
        this.lastWhisperTimer = this.day >= 8 ? 11 + Math.random() * 8 : 18 + Math.random() * 14;
        const pan = Math.random() * 2 - 1;
        sound.playWhisper(pan, 0.65);
        if (this.day >= 5 && Math.random() < 0.45) {
          sound.playMetalClangFar(-pan);
        }
      }
      if (this.day <= 5) {
        this.ambientScareTimer -= dt;
        if (this.ambientScareTimer <= 0) {
          this.ambientScareTimer = 26;
          this.scareFlash = 0.45;
          this.glitchTimer = 0.25;
          sound.playPsychologicalSting(Math.random() * 2 - 1);
        }
      }
    }

    // Cập nhật âm thanh môi trường
    const oxy = this.structures.find((s) => s.id === 'oxygen_gen');
    const oxyDist = oxy?.built ? Math.hypot(this.playerX - oxy.x, this.playerY - oxy.y) : 9999;
    const oxyFactor = oxy?.built ? clamp(1 - oxyDist / 520, 0, 1) : 0;

    sound.updateAmbience(dt, {
      day: this.day,
      isNight: this.isNight,
      chased,
      lowHealth: this.health <= (this.maxHealth <= 3 ? 1 : 2),
      raining: this.atmosphere >= 45 && !this.radiationStorm,
      radiationStorm: this.radiationStorm,
      oxygenDistanceFactor: oxyFactor,
      blackout: this.blackout,
      playing: true,
    });

    // Cập nhật HUD ~15Hz để mượt và tiết kiệm React re-render
    this.hudEmitTimer -= dt;
    if (this.hudEmitTimer <= 0) {
      this.hudEmitTimer = 0.065;
      this.emitHud();
    }
  }

  private updatePlayerMovement(dt: number): void {
    let ix = this.touchVec.x;
    let iy = this.touchVec.y;
    if (this.keys.has('w') || this.keys.has('arrowup')) iy -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) iy += 1;
    if (this.keys.has('a') || this.keys.has('arrowleft')) ix -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) ix += 1;

    const len = Math.hypot(ix, iy);
    const moving = len > 0.08;
    const isChased = this.creatures.some((c) => c.state === 'chase' || c.state === 'frenzy');
    const speed = isChased ? 248 : 208;

    let vx = 0;
    let vy = 0;
    if (moving) {
      ix /= Math.max(1, len);
      iy /= Math.max(1, len);
      vx = ix * speed;
      vy = iy * speed;
      this.playerDir = Math.atan2(iy, ix);
    }

    // Lực đẩy lùi sau khi bị tấn công
    vx += this.knockVx;
    vy += this.knockVy;
    this.knockVx *= Math.pow(0.05, dt);
    this.knockVy *= Math.pow(0.05, dt);

    const nextX = clamp(this.playerX + vx * dt, 100, WORLD_WIDTH - 100);
    const nextY = clamp(this.playerY + vy * dt, 100, WORLD_HEIGHT - 100);
    this.playerX = nextX;
    this.playerY = nextY;

    // Âm thanh bước chân theo bề mặt & để lại dấu chân trên băng/tuyết
    if (moving) {
      this.footstepTimer -= dt;
      if (this.footstepTimer <= 0) {
        this.footstepTimer = isChased ? 0.24 : 0.34;
        const surf = getSurfaceAt(this.playerX, this.playerY, this.atmosphere);
        sound.playFootstep(surf, isChased);
      }
      this.markTimer -= dt;
      if (this.markTimer <= 0) {
        this.markTimer = 0.28;
        const surf = getSurfaceAt(this.playerX, this.playerY, this.atmosphere);
        if (surf === 'snow' || surf === 'ice') {
          this.footsteps.push({
            x: this.playerX,
            y: this.playerY + 14,
            angle: this.playerDir,
            age: 0,
          });
        }
      }
    }

    // Thở trong mũ phi hành gia
    this.breathTimer -= dt;
    const lowHp = this.health <= (this.maxHealth <= 3 ? 1 : 2);
    if (this.breathTimer <= 0) {
      this.breathTimer = isChased || lowHp ? 1.55 : 4.2;
      if (isChased || lowHp || this.isNight) {
        sound.playBreath(isChased || lowHp);
      }
      this.particles.push({
        x: this.playerX + Math.cos(this.playerDir) * 8,
        y: this.playerY - 18,
        vx: Math.cos(this.playerDir) * 14,
        vy: -12,
        life: 0.7,
        maxLife: 0.7,
        size: 4,
        color: 'rgba(226,232,240,0.5)',
        kind: 'breath',
      });
    }
  }

  private isInSafeLight(x: number, y: number): boolean {
    if (this.blackout || !this.lightsOn || this.lampOutageActive || this.lampFlicker < 0.35) return false;
    for (const s of this.structures) {
      if (!s.built || !s.active || s.lightRadius <= 0) continue;
      if (Math.hypot(x - s.x, y - s.y) < s.lightRadius * 0.85) return true;
    }
    return false;
  }

  private updateCreatures(dt: number): boolean {
    // Ngày 1, 2, 3: HOÀN TOÀN YÊN BÌNH — không bóng đen, không sinh vật!
    if (this.day <= 3) {
      this.flashAngle += normalizeAngle(this.playerDir - this.flashAngle) * Math.min(1, dt * 8);
      return false;
    }

    const activeCrest = this.day >= 6 || this.isNight;
    let nearestThreat: Creature | null = null;
    let nearestDist = 420;
    let anyChasing = false;

    // Xác định hướng đèn pin (tự chiếu về phía sinh vật ban đêm!)
    for (const c of this.creatures) {
      const d = Math.hypot(c.x - this.playerX, c.y - this.playerY);
      if (c.state !== 'dormant' && c.state !== 'vanished' && d < nearestDist) {
        nearestDist = d;
        nearestThreat = c;
      }
    }
    const desiredFlashAngle =
      nearestThreat && (this.isNight || this.day >= 6)
        ? Math.atan2(nearestThreat.y - this.playerY, nearestThreat.x - this.playerX)
        : this.playerDir;
    this.flashAngle += normalizeAngle(desiredFlashAngle - this.flashAngle) * Math.min(1, dt * 9);

    const playerSafe = this.isInSafeLight(this.playerX, this.playerY);

    for (const c of this.creatures) {
      c.animPhase += dt;
      const dist = Math.hypot(c.x - this.playerX, c.y - this.playerY);
      const angleToPlayer = Math.atan2(this.playerY - c.y, this.playerX - c.x);
      const angleFromPlayer = Math.atan2(c.y - this.playerY, c.x - this.playerX);
      const flashDiff = Math.abs(normalizeAngle(angleFromPlayer - this.flashAngle));

      // Mức bị đèn pin chiếu
      const inFlashCone = dist < 340 && flashDiff < 0.44;
      c.litAmount = clamp(c.litAmount + (inFlashCone ? dt * 3.5 : -dt * 2.5), 0, 1);

      // Ngày 4 - 5: Chỉ hù tâm lí ở xa, đứng nhìn rồi biến mất khi tới gần/chiếu đèn
      if (this.day <= 5) {
        c.harmless = true;
        if (c.type === 'stalker' && activeCrest) {
          if (c.state === 'dormant') {
            c.state = 'stare';
            c.alpha = 0.72;
          }
          if (c.state === 'stare') {
            c.dir = angleToPlayer;
            if (dist < 175 || (inFlashCone && dist < 290)) {
              c.stateTimer -= dt;
              if (c.stateTimer <= 0) {
                this.scareFlash = 0.55;
                this.glitchTimer = 0.35;
                sound.playPsychologicalSting(clamp((c.x - this.playerX) / 400, -1, 1));
                c.state = 'vanished';
                c.alpha = 0;
              }
            } else {
              c.stateTimer = 0.35;
            }
          }
        }
        continue;
      }

      // Ngày 6 - 10: Sinh vật thật sự rình rập, phát hiện, gầm và truy đuổi!
      // Tốc độ & tầm phát hiện TĂNG THEO CHẾ ĐỘ CHƠI!
      const diff = getDifficultyConfig(this.difficulty);
      const effSpeed = c.speed * diff.creatureSpeedMult;
      const effDetectBase = c.detectRadius * diff.detectRadiusMult;
      c.harmless = false;
      const shouldAwaken = this.isNight || dist < effDetectBase * 0.85 || this.day === 10;
      if (c.state === 'dormant' && shouldAwaken) {
        c.state = 'patrol';
        c.alpha = 0.9;
      }
      if (c.state === 'vanished' && !this.frenzyActive) {
        // Ở các đêm 7, 8, 9, sinh vật sẽ quay trở lại tuần tra rình rập thay vì biến mất vĩnh viễn!
        if (this.day >= 7 && this.isNight && !this.lampOutageActive) {
          c.stateTimer -= dt;
          if (c.stateTimer <= 0) {
            c.state = 'patrol';
            c.harmless = false;
            c.alpha = 0.88;
            const ringAng = Math.random() * Math.PI * 2;
            const distFromPlayer = Math.hypot(c.x - this.playerX, c.y - this.playerY);
            if (distFromPlayer < 260 || distFromPlayer > 780) {
              c.x = clamp(this.playerX + Math.cos(ringAng) * 440, 140, WORLD_WIDTH - 140);
              c.y = clamp(this.playerY + Math.sin(ringAng) * 440, 140, WORLD_HEIGHT - 140);
            }
          }
        }
        continue;
      }
      if (this.frenzyActive && c.state !== 'frenzy') {
        c.state = 'frenzy';
        c.harmless = false;
        c.alpha = 1;
      }

      if (c.state === 'frenzy') {
        anyChasing = true;
        c.alpha = 1;
        // Chế độ điên khi mất đèn Giai đoạn 3: phớt lờ vùng sáng yếu, đèn pin làm chậm rất ít
        const litSlow = inFlashCone ? 0.84 : 1.0;
        const moveSpd = effSpeed * litSlow * 1.32;
        c.x += Math.cos(angleToPlayer) * moveSpd * dt;
        c.y += Math.sin(angleToPlayer) * moveSpd * dt;
        c.dir = angleToPlayer;

        if (Math.random() < dt * 3.8) {
          const pan = clamp((c.x - this.playerX) / 360, -1, 1);
          sound.playCreatureStep(pan, clamp(1 - dist / 520, 0.2, 0.95));
        }

        if (dist < 40 && this.invulnTimer <= 0 && this.jumpscareTimer <= 0) {
          this.triggerJumpscareHit(c);
          // Vẫn tiếp tục nổi điên sau khi đẩy lùi nhẹ, cho tới khi sửa xong đèn!
          c.state = 'frenzy';
          const backAng = Math.atan2(c.y - this.playerY, c.x - this.playerX);
          c.x += Math.cos(backAng) * 145;
          c.y += Math.sin(backAng) * 145;
        }
      } else if (c.state === 'patrol') {
        const patrolAngle = Math.atan2(c.homeY - c.y, c.homeX - c.x) + Math.sin(this.elapsed * 0.8 + c.animPhase) * 1.4;
        c.x += Math.cos(patrolAngle) * effSpeed * 0.35 * dt;
        c.y += Math.sin(patrolAngle) * effSpeed * 0.35 * dt;
        c.alpha = this.isNight ? 0.88 : 0.45;

        const effectiveDetect = this.isNight ? effDetectBase * 1.2 : effDetectBase * 0.75;
        if (dist < effectiveDetect && (!playerSafe || this.day === 10)) {
          c.state = 'stare';
          c.stateTimer = this.difficulty === 'nightmare' ? 0.42 : 0.65;
          const pan = clamp((c.x - this.playerX) / 380, -1, 1);
          sound.playCreatureGrowl(pan, clamp(1 - dist / 520, 0.25, 1));
        }
      } else if (c.state === 'stare') {
        c.dir = angleToPlayer;
        c.alpha = 0.95;
        c.stateTimer -= dt;
        if (c.stateTimer <= 0) {
          c.state = 'chase';
        }
      } else if (c.state === 'chase') {
        anyChasing = true;
        c.alpha = 0.98;
        // Bị đèn pin chiếu -> di chuyển chậm hẳn lại!
        const litSlow = inFlashCone ? (this.batteryBoostTimer > 0 ? 0.36 : 0.48) : 1.0;
        const speedMult = this.day === 10 ? 1.06 : 0.96;
        const moveSpd = effSpeed * litSlow * speedMult;

        // Vào vùng sáng an toàn của tháp đèn -> sinh vật lùi lại (trừ đêm cuối áp sát rìa)
        const cInLight = this.isInSafeLight(c.x, c.y);
        if ((playerSafe && this.day < 10) || (cInLight && inFlashCone && this.day < 10)) {
          c.state = 'retreat';
          c.stateTimer = 2.6;
        } else {
          c.x += Math.cos(angleToPlayer) * moveSpd * dt;
          c.y += Math.sin(angleToPlayer) * moveSpd * dt;
          c.dir = angleToPlayer;

          if (Math.random() < dt * 2.4) {
            const pan = clamp((c.x - this.playerX) / 360, -1, 1);
            sound.playCreatureStep(pan, clamp(1 - dist / 460, 0.12, 0.85));
          }

          // Chạm vào người chơi -> JUMPSCARE & trừ đúng 1 máu!
          if (dist < 38 && this.invulnTimer <= 0 && this.jumpscareTimer <= 0) {
            this.triggerJumpscareHit(c);
          }
        }
      } else if (c.state === 'retreat') {
        c.stateTimer -= dt;
        c.x -= Math.cos(angleToPlayer) * effSpeed * 0.72 * dt;
        c.y -= Math.sin(angleToPlayer) * effSpeed * 0.72 * dt;
        c.alpha = Math.max(0.25, c.alpha - dt * 0.2);
        if (c.stateTimer <= 0) {
          c.state = 'patrol';
        }
      }

      // Vùng trú ẩn của con rồng nhỏ: tuyệt đối không quái vật nào được bước vào!
      const dnDist = Math.hypot(c.x - DRAGON_NEST.x, c.y - DRAGON_NEST.y);
      if (dnDist < DRAGON_NEST.safeRadius) {
        const pushAng = Math.atan2(c.y - DRAGON_NEST.y, c.x - DRAGON_NEST.x);
        c.x = clamp(DRAGON_NEST.x + Math.cos(pushAng) * (DRAGON_NEST.safeRadius + 24), 120, WORLD_WIDTH - 120);
        c.y = clamp(DRAGON_NEST.y + Math.sin(pushAng) * (DRAGON_NEST.safeRadius + 24), 120, WORLD_HEIGHT - 120);
        if (c.state === 'chase' || c.state === 'frenzy') {
          c.state = 'retreat';
          c.stateTimer = 2.0;
        }
      }
    }

    // Chế độ Ác mộng (Nightmare): khi đang chạy hoặc bị đuổi, quái có thể bất ngờ xuất hiện ngay trước mặt!
    const diff = getDifficultyConfig(this.difficulty);
    if (
      diff.nightmareAmbush &&
      this.day >= 4 &&
      (this.day >= 6 || this.isNight || this.frenzyActive) &&
      (this.isMoving() || anyChasing) &&
      this.jumpscareTimer <= 0 &&
      this.invulnTimer <= 0 &&
      !this.choiceModal
    ) {
      this.nightmareAmbushTimer -= dt * (anyChasing ? 1.25 : 0.9);
      if (this.nightmareAmbushTimer <= 0) {
        this.triggerNightmareAmbush(anyChasing);
        this.nightmareAmbushTimer = anyChasing
          ? 5.2 + Math.random() * 4.2
          : 6.8 + Math.random() * 5.2;
      }
    }

    return anyChasing;
  }

  /** Quái vật bất ngờ chắn ngay trước mặt người chơi trong chế độ Ác mộng */
  private triggerNightmareAmbush(alreadyChased: boolean): void {
    // Không bao giờ phục kích trong vùng trú ẩn của con rồng nhỏ!
    if (Math.hypot(this.playerX - DRAGON_NEST.x, this.playerY - DRAGON_NEST.y) < DRAGON_NEST.safeRadius + 80) {
      return;
    }
    const candidates = this.creatures.filter((c) => {
      const d = Math.hypot(c.x - this.playerX, c.y - this.playerY);
      return d > 250 || c.state === 'vanished' || c.state === 'dormant';
    });
    if (candidates.length === 0) return;

    // Ưu tiên stalker / crawler / impostor để tạo bất ngờ đúng chất kinh dị
    const preferred = candidates.filter(
      (c) => c.type === 'stalker' || c.type === 'crawler' || c.type === 'impostor'
    );
    const pool = preferred.length > 0 ? preferred : candidates;
    const ambusher = pool[Math.floor(Math.random() * pool.length)];

    const spread = (Math.random() - 0.5) * 0.56;
    const spawnAngle = this.playerDir + spread;
    const spawnDist = 175 + Math.random() * 55;
    ambusher.x = clamp(this.playerX + Math.cos(spawnAngle) * spawnDist, 120, WORLD_WIDTH - 120);
    ambusher.y = clamp(this.playerY + Math.sin(spawnAngle) * spawnDist, 120, WORLD_HEIGHT - 120);
    ambusher.dir = Math.atan2(this.playerY - ambusher.y, this.playerX - ambusher.x);
    ambusher.harmless = this.day <= 5;
    ambusher.state = this.frenzyActive ? 'frenzy' : this.day <= 5 ? 'stare' : 'chase';
    ambusher.stateTimer = this.day <= 5 ? 0.5 : 0;
    ambusher.alpha = 1;

    this.scareFlash = 0.55;
    this.glitchTimer = 0.34;
    this.shakeTimer = 0.25;
    this.shakeIntensity = 7;
    this.spawnBurst(ambusher.x, ambusher.y - 12, '#ef4444', 18, 'smoke');
    sound.playCreatureGrowl(0, 0.92);
    if (!alreadyChased && Math.random() < 0.65) {
      this.showSubtitle('Nó vừa xuất hiện ngay trước mặt bạn!', 'ÁC MỘNG', 'horror', 2.2);
    }
  }

  private triggerJumpscareHit(c: Creature): void {
    this.jumpscareCreature = c.type;
    this.jumpscareDuration = 0.85;
    this.jumpscareTimer = this.jumpscareDuration;
    this.jumpscareCount += 1;
    this.health = Math.max(0, this.health - 1);
    this.invulnTimer = 3.2; // Bất tử tạm thời để chạy thoát công bằng!
    this.shakeTimer = 0.65;
    this.shakeIntensity = 14;
    this.glitchTimer = 0.6;
    sound.playJumpscare();

    // Đẩy lùi người chơi ra xa sinh vật
    const pushAngle = Math.atan2(this.playerY - c.y, this.playerX - c.x);
    this.knockVx = Math.cos(pushAngle) * 420;
    this.knockVy = Math.sin(pushAngle) * 420;

    c.state = 'retreat';
    c.stateTimer = 3.2;

    if (!this.hasSeenHurtHint && this.health > 0) {
      this.hasSeenHurtHint = true;
      this.showSubtitle(
        'Bạn bị thương. Đi theo mũi tên tới Nhà kính, thu hoạch thức ăn để hồi 1 máu.',
        'HƯỚNG DẪN',
        'warning',
        5.5,
        true
      );
    } else if (this.health <= 0) {
      this.saveProgress();
    }
    this.emitHud();
  }

  private spawnBurst(x: number, y: number, color: string, count: number, kind: Particle['kind']): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 25 + Math.random() * 85;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 20,
        life: 0.45 + Math.random() * 0.45,
        maxLife: 0.9,
        size: 3 + Math.random() * 4,
        color,
        kind,
      });
    }
  }

  private updateParticles(dt: number): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    // Tuyết / mưa / bụi bức xạ theo khí quyển
    if (this.particles.length < 160 && Math.random() < 0.72) {
      const raining = this.atmosphere >= 45 && !this.radiationStorm;
      this.particles.push({
        x: this.camX + Math.random() * w,
        y: this.camY - 10,
        vx: raining ? -45 : -24 + Math.random() * 14,
        vy: raining ? 360 : this.radiationStorm ? 180 : 62 + Math.random() * 35,
        life: 2.2,
        maxLife: 2.2,
        size: raining ? 3 : 3 + Math.random() * 2,
        color: this.radiationStorm
          ? 'rgba(250, 204, 21, 0.55)'
          : raining
            ? 'rgba(125, 211, 252, 0.48)'
            : 'rgba(226, 232, 240, 0.42)',
        kind: this.radiationStorm ? 'rad' : raining ? 'rain' : 'snow',
      });
    }

    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.y > this.camY + h + 20) p.life = 0;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  private render(): void {
    const ctx = this.ctx;
    const w = window.innerWidth;
    const h = window.innerHeight;

    // Jumpscare chiếm gần toàn màn hình
    if (this.jumpscareTimer > 0) {
      const phase = 1 - this.jumpscareTimer / this.jumpscareDuration;
      drawJumpscare(ctx, w, h, this.jumpscareCreature, phase);
      return;
    }

    ctx.clearRect(0, 0, w, h);

    // Rung màn hình
    let sx = 0;
    let sy = 0;
    if (this.shakeTimer > 0) {
      sx = (Math.random() - 0.5) * this.shakeIntensity * 2;
      sy = (Math.random() - 0.5) * this.shakeIntensity * 2;
    }

    ctx.save();
    ctx.translate(-Math.floor(this.camX + sx), -Math.floor(this.camY + sy));

    drawTerrain(ctx, this.camX, this.camY, w, h, this.atmosphere, this.elapsed);
    drawFootsteps(ctx, this.footsteps);
    drawWorldProps(ctx, this.elapsed);
    drawTrees(ctx, this.trees, this.atmosphere, this.elapsed);

    // Công trình sắp xếp theo trục Y cho có chiều sâu
    const sortedStructures = [...this.structures].sort((a, b) => a.y - b.y);
    const gh = this.structures.find((s) => s.id === 'greenhouse');
    for (const s of sortedStructures) {
      drawStructure(
        ctx,
        s,
        this.elapsed,
        this.blackout,
        s.id === 'greenhouse' && this.greenhouseHandprint,
        this.lampFlicker
      );
    }

    drawHarvestNodes(ctx, this.harvestNodes, Boolean(gh?.built), this.elapsed);
    drawResourceNodes(ctx, this.resourceNodes, this.elapsed);
    drawFoodDrops(ctx, this.foodDrops, this.elapsed);
    drawFuelDrops(ctx, this.fuelDrops, this.elapsed);
    drawCollectibles(ctx, this.collectibles, this.elapsed);

    // Tờ giấy gợi ý ở căn cứ (chỉ xuất hiện Ngày 1–3, biến mất từ Ngày 4)
    if (this.screen === 'PLAYING' && this.day <= 3) {
      const nearNote = Math.hypot(this.playerX - HIDDEN_NOTE_POS.x, this.playerY - HIDDEN_NOTE_POS.y) < 76;
      drawClueNote(ctx, HIDDEN_NOTE_POS.x, HIDDEN_NOTE_POS.y, this.elapsed, nearNote);
    }

    // Các mảnh hắc ám xuất hiện dần theo ngày (Ngày 3, 6, 9)
    if (this.screen === 'PLAYING') {
      HIDDEN_QUEST_STEPS.forEach((s, idx) => {
        if (this.day >= s.unlockDay && !this.collectedHiddenShardIds.has(s.id)) {
          drawHiddenBeacon(ctx, s.x, s.y, idx, this.elapsed);
        }
      });
    }

    // Con rồng nhỏ sống ở góc yên tĩnh không bóng quái vật
    if (this.screen === 'PLAYING') {
      drawBabyDragon(
        ctx,
        DRAGON_NEST.x,
        DRAGON_NEST.y,
        this.elapsed,
        this.hiddenQuestStep >= HIDDEN_QUEST_STEPS.length
      );
    }

    // Vẽ vòng sáng vàng của nhiệm vụ hiện tại (hoặc mỏ nguyên liệu gần nhất nếu thiếu đồ chế tạo!)
    const quest = this.getCurrentQuest();
    const arrowTarget = this.getQuestArrowTarget(quest);
    if (this.screen === 'PLAYING') {
      drawTargetRing(
        ctx,
        arrowTarget.x,
        arrowTarget.y,
        arrowTarget.isMaterial ? 68 : quest.targetRadius,
        this.elapsed,
        this.arrowGlitch
      );
    }

    drawPlayer(ctx, this.playerX, this.playerY, this.playerDir, this.isMoving(), this.elapsed, this.invulnTimer);

    for (const c of this.creatures) {
      drawCreature(ctx, c, this.elapsed);
    }

    // Tàu di cư hạ cánh khi thắng
    if (this.screen === 'ENDING' && this.endingType === 'GOOD') {
      drawColonyShipLanding(ctx, BASE_CENTER_X, BASE_CENTER_Y + 40, this.shipLandingProgress, this.elapsed);
    }

    drawParticles(ctx, this.particles);

    // Sóng xung kích bùng nổ khi nhặt mảnh hắc ám
    for (const sw of this.shardShockwaves) {
      if (sw.age < 0) continue;
      const p = sw.age / sw.maxAge;
      const r = 12 + sw.maxR * Math.pow(p, 0.55);
      ctx.save();
      ctx.globalAlpha = (1 - p) * 0.9;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = Math.max(1.5, 14 * (1 - p));
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = sw.color;
      ctx.globalAlpha = (1 - p) * 0.22;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, r * 0.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();

    // Bầu trời đổi màu ấm/xanh dần theo mức khôi phục khí quyển
    const skyTint = this.isNight
      ? 0
      : Math.max(0, (this.atmosphere - 25) / 75) * 0.14;
    if (skyTint > 0) {
      ctx.fillStyle = `rgba(34, 197, 94, ${skyTint * 0.45})`;
      ctx.fillRect(0, 0, w, h);
    }

    // Lớp bóng tối & tia đèn pin (tối đen hoàn toàn khi mất/tắt đèn ở Giai đoạn 3)
    const pitchBlack = this.lampOutageActive || (!this.lightsOn && this.day >= 6);
    const darkness =
      this.screen === 'TITLE'
        ? 0.48
        : pitchBlack
          ? 0.96
          : this.blackout
            ? 0.88
            : !this.lightsOn
              ? 0.8
              : this.greenhouseDarkTimer > 0
                ? 0.94
                : this.isNight
                  ? this.day === 10
                    ? 0.84
                    : 0.74
                  : 0.24 - Math.min(0.16, this.atmosphere * 0.0018);

    drawLightingOverlay(
      ctx,
      this.lightCanvas,
      w,
      h,
      this.camX + sx,
      this.camY + sy,
      Math.max(0.05, darkness),
      this.structures,
      this.playerX,
      this.playerY,
      this.flashAngle,
      this.blackout || !this.lightsOn,
      this.lampFlicker,
      pitchBlack
    );

    // Đôi mắt đỏ rực của quái vật điên cuồng xuyên qua bóng tối đặc
    if (this.frenzyActive) {
      drawFrenziedEyesOverlay(ctx, this.creatures, this.camX + sx, this.camY + sy, this.elapsed);
    }

    // Chấm sáng chỉ điểm Than / Dầu / Củi / Pin xuyên bóng tối khi năng lượng thấp hoặc đèn tắt
    if (this.screen === 'PLAYING' && (this.energy <= 28 || !this.lightsOn || this.lampOutageActive)) {
      drawFuelBeaconsOverlay(ctx, this.fuelDrops, this.camX + sx, this.camY + sy, this.elapsed);
    }

    // Mũi tên vàng chỉ đường quanh người chơi (tự chuyển hướng sang mỏ nguyên liệu nếu đang thiếu đồ chế tạo!)
    if (this.screen === 'PLAYING') {
      const dist = Math.hypot(arrowTarget.x - this.playerX, arrowTarget.y - this.playerY);
      const ang = Math.atan2(arrowTarget.y - this.playerY, arrowTarget.x - this.playerX);
      drawCompassArrow(
        ctx,
        this.playerX - this.camX,
        this.playerY - this.camY,
        ang,
        dist,
        this.arrowGlitch,
        this.elapsed
      );
    }

    // Chớp sáng khi bị hù tâm lí
    if (this.scareFlash > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${this.scareFlash * 0.45})`;
      ctx.fillRect(0, 0, w, h);
    }

    // Bão bức xạ nhuộm vàng ám
    if (this.radiationStorm) {
      ctx.fillStyle = `rgba(245, 158, 11, ${0.12 + Math.sin(this.elapsed * 7) * 0.05})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  private isMoving(): boolean {
    return (
      Math.hypot(this.touchVec.x, this.touchVec.y) > 0.1 ||
      this.keys.has('w') ||
      this.keys.has('s') ||
      this.keys.has('a') ||
      this.keys.has('d') ||
      this.keys.has('arrowup') ||
      this.keys.has('arrowdown') ||
      this.keys.has('arrowleft') ||
      this.keys.has('arrowright')
    );
  }

  /** Đánh thức sinh vật tuần tra trở lại cho các đêm 7, 8, 9 */
  private wakeNightCreatures(bringNearOutskirts: boolean): void {
    const spots = [
      [1260, 1080], [2340, 1140], [2410, 1740],
      [1240, 1760], [1780, 920], [1840, 1920],
    ];
    this.creatures.forEach((c, idx) => {
      c.harmless = false;
      if (c.state === 'vanished' || c.state === 'dormant') {
        c.state = 'patrol';
        c.stateTimer = 0;
        c.alpha = this.isNight ? 0.88 : 0.45;
        if (bringNearOutskirts) {
          const spot = spots[idx % spots.length];
          c.x = spot[0];
          c.y = spot[1];
        } else {
          c.x = c.homeX;
          c.y = c.homeY;
        }
      }
    });
  }

  /** Tính điểm đích của mũi tên: nếu nhiệm vụ chế tạo thiếu nguyên liệu thì dẫn thẳng tới mỏ gần nhất */
  private getQuestArrowTarget(q: QuestDef): {
    x: number;
    y: number;
    isMaterial: boolean;
    hint: string | null;
  } {
    if (q.kind === 'craft' && q.requiredCraftId) {
      const recipe = CRAFT_RECIPES.find((r) => r.id === q.requiredCraftId);
      if (recipe) {
        const diff = getDifficultyConfig(this.difficulty);
        const costs = getRecipeCosts(recipe, diff.resourceCostMult);
        const missing = (Object.keys(costs) as MaterialId[]).filter(
          (m) => this.inventory[m] < costs[m]
        );
        if (missing.length > 0) {
          let bestNode: ResourceNode | null = null;
          let bestDist = Infinity;
          let bestMat: MaterialId = missing[0];

          for (const mat of missing) {
            const avail = this.resourceNodes.filter((n) => n.material === mat && n.amount > 0);
            const pool = avail.length > 0 ? avail : this.resourceNodes.filter((n) => n.material === mat);
            for (const n of pool) {
              const d = Math.hypot(n.x - this.playerX, n.y - this.playerY);
              if (d < bestDist) {
                bestDist = d;
                bestNode = n;
                bestMat = mat;
              }
            }
          }

          if (bestNode) {
            const needList = missing.map(
              (m) => `${costs[m] - this.inventory[m]} ${MATERIALS[m].shortName}`
            );
            return {
              x: bestNode.x,
              y: bestNode.y,
              isMaterial: true,
              hint:
                bestNode.amount > 0
                  ? `Thiếu ${needList.join(', ')} — Đi theo mũi tên nhặt ${MATERIALS[bestMat].shortName}`
                  : `Thiếu ${needList.join(', ')} — Mỏ ${MATERIALS[bestMat].shortName} đang hồi phục`,
            };
          }
        }
      }
    }

    // Nếu hết sạch năng lượng và đèn đang tắt -> ưu tiên dẫn đường tới nhiên liệu gần nhất!
    if (!this.lightsOn && this.energy <= 0) {
      let bestFuel: FuelDrop | null = null;
      let bestDist = Infinity;
      for (const f of this.fuelDrops) {
        if (f.collected) continue;
        const d = Math.hypot(f.x - this.playerX, f.y - this.playerY);
        if (d < bestDist) {
          bestDist = d;
          bestFuel = f;
        }
      }
      if (bestFuel) {
        const meta = FUEL_META[bestFuel.kind];
        return {
          x: bestFuel.x,
          y: bestFuel.y,
          isMaterial: true,
          hint: `Hết năng lượng (0%) — Đi theo mũi tên nhặt ${meta.name} (+${meta.energy}%)`,
        };
      }
    }

    return { x: q.targetX, y: q.targetY, isMaterial: false, hint: null };
  }

  private emitHud(): void {
    const q = this.getCurrentQuest();
    const arrowTarget = this.getQuestArrowTarget(q);
    const dist = Math.round(Math.hypot(arrowTarget.x - this.playerX, arrowTarget.y - this.playerY) / 16);

    let canAct = false;
    let actionHint = 'HÀNH ĐỘNG';
    let actionType: HudSnapshot['actionType'] = 'none';

    if (Math.hypot(this.playerX - q.targetX, this.playerY - q.targetY) <= q.targetRadius + 32) {
      canAct = true;
      actionHint = q.actionLabel;
      actionType = 'quest';
    } else {
      const bench = this.structures.find((s) => s.id === 'crafting_bench');
      const brokenLamp = this.structures.find(
        (s) => s.kind === 'lamp' && s.broken && Math.hypot(this.playerX - s.x, this.playerY - s.y) < 92
      );
      const gh = this.structures.find((s) => s.id === 'greenhouse');
      const resNode = this.resourceNodes.find(
        (n) => n.amount > 0 && Math.hypot(this.playerX - n.x, this.playerY - n.y) < 62
      );
      const nearFuel = this.fuelDrops.find(
        (f) => !f.collected && Math.hypot(this.playerX - f.x, this.playerY - f.y) < 68
      );
      const node = gh?.built
        ? this.harvestNodes.find((n) => n.ready && Math.hypot(this.playerX - n.x, this.playerY - n.y) < 70)
        : undefined;
      const hStep = HIDDEN_QUEST_STEPS.find(
        (s) =>
          this.day >= s.unlockDay &&
          !this.collectedHiddenShardIds.has(s.id) &&
          Math.hypot(this.playerX - s.x, this.playerY - s.y) < 88
      );
      const nearNote =
        this.day <= 3 && Math.hypot(this.playerX - HIDDEN_NOTE_POS.x, this.playerY - HIDDEN_NOTE_POS.y) < 76;
      const nearDragon =
        Math.hypot(this.playerX - DRAGON_NEST.x, this.playerY - DRAGON_NEST.y) < 98;
      if (brokenLamp) {
        canAct = true;
        actionHint = 'SỬA THÁP ĐÈN';
        actionType = 'quest';
      } else if (bench && Math.hypot(this.playerX - bench.x, this.playerY - bench.y) < 82) {
        canAct = true;
        actionHint = 'MỞ BÀN CHẾ TẠO';
        actionType = 'quest';
      } else if (nearNote) {
        canAct = true;
        actionHint = 'ĐỌC GIẤY CŨ';
        actionType = 'quest';
      } else if (hStep && Math.hypot(this.playerX - hStep.x, this.playerY - hStep.y) < 88) {
        canAct = true;
        actionHint = hStep.actionLabel;
        actionType = 'quest';
      } else if (nearDragon) {
        canAct = true;
        actionHint =
          this.hiddenQuestStep >= HIDDEN_QUEST_STEPS.length
            ? 'CHO RỒNG ĂN (3/3)'
            : 'RỒNG NHỎ';
        actionType = 'quest';
      } else if (resNode) {
        canAct = true;
        actionHint = `KHAI THÁC ${MATERIALS[resNode.material].shortName.toUpperCase()}`;
        actionType = 'resource';
      } else if (nearFuel) {
        canAct = true;
        actionHint = `NHẶT ${FUEL_META[nearFuel.kind].shortLabel}`;
        actionType = 'fuel';
      } else if (node) {
        canAct = true;
        actionHint = 'THU HOẠCH';
        actionType = 'food';
      } else if (this.health < this.maxHealth && this.foodReserve > 0) {
        canAct = true;
        actionHint = 'ĂN HỒI MÁU';
        actionType = 'eat';
      }
    }

    const pillarsSealed = this.structures.filter((s) => s.kind === 'pillar' && s.active).length;

    const snapshot: HudSnapshot = {
      screen: this.screen,
      difficulty: this.difficulty,
      day: this.day,
      chapter: q.chapter,
      chapterTitle: q.chapterTitle,
      isNight: this.isNight,
      timeOfDay: this.timeOfDay,
      atmosphere: this.atmosphere,
      relics: this.relics,
      health: this.health,
      maxHealth: this.maxHealth,
      foodReserve: this.foodReserve,
      maxFoodReserve: this.maxFoodReserve,
      energy: Math.round(this.energy),
      lowEnergy: this.energy <= 20,
      inventory: { ...this.inventory },
      flares: this.flares,
      hasDrill: this.hasDrill,
      repairKits: this.repairKits,
      batteryBoostTimer: Math.ceil(this.batteryBoostTimer),
      questTitle: q.title,
      questDistance: dist,
      questIndex: this.questIndex,
      totalQuests: QUESTS.length,
      canAct,
      actionHint,
      actionType,
      subtitle: this.subtitle,
      subtitleSpeaker: this.subtitleSpeaker,
      subtitleTone: this.subtitleTone,
      glitchActive: this.glitchTimer > 0,
      scareFlash: this.scareFlash,
      jumpscareActive: this.jumpscareTimer > 0,
      jumpscareCreature: this.jumpscareCreature,
      jumpscarePhase: this.jumpscareTimer > 0 ? 1 - this.jumpscareTimer / this.jumpscareDuration : 0,
      lowHealth: this.health <= (this.maxHealth <= 3 ? 1 : 2),
      chased: this.creatures.some((c) => c.state === 'chase' || c.state === 'frenzy'),
      inSafeLight: this.isInSafeLight(this.playerX, this.playerY),
      blackout: this.blackout,
      radiationStorm: this.radiationStorm,
      arrowGlitch: this.arrowGlitch,
      currentZoneName: getZoneAt(this.playerX, this.playerY).name,
      collectedLogs: Array.from(this.collectedLogIds).map((id) => STORY_LOGS[id]).filter(Boolean),
      unreadLogs: this.unreadLogs,
      tutorialStep: this.tutorialStep,
      choiceModal: this.choiceModal,
      endingType: this.endingType,
      endingStats: {
        days: this.day,
        atmosphere: this.atmosphere,
        relics: this.relics,
        logsFound: this.collectedLogIds.size,
        sideQuests: this.sideQuestsDone.length,
        jumpscares: this.jumpscareCount,
      },
      unlockedEndings: [...this.unlockedEndings],
      progressBanner: this.progressBanner,
      hasSave: this.hasSave(),
      finalNightTimer: Math.ceil(this.finalNightTimer),
      pillarsSealed,
      crewRescued: this.crewRescued,
      greenhouseWarning: this.isNight && this.day >= 4 && Math.hypot(this.playerX - 1995, this.playerY - 1385) < 180,
      missingBuildHint: arrowTarget.hint || this.missingBuildHint,
      arrowTargetIsMaterial: arrowTarget.isMaterial,
      frenzyActive: this.frenzyActive,
      lampOutageActive: this.lampOutageActive,
      lightsOn: this.lightsOn,
      requiredCraftId: q.kind === 'craft' ? (q.requiredCraftId ?? null) : null,
      openCraftingTrigger: this.openCraftingTrigger,
      hiddenQuestStep: this.collectedHiddenShardIds.size,
      hiddenQuestHint:
        this.collectedHiddenShardIds.size > 0
          ? `Mảnh hắc ám: ${this.collectedHiddenShardIds.size}/${HIDDEN_QUEST_STEPS.length}`
          : null,
      hiddenNoteOpen: this.hiddenNoteOpen,
    };

    this.onHudUpdate(snapshot);
  }
}
