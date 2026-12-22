/**
 * Định nghĩa toàn bộ kiểu dữ liệu cho game "NEW EARTH: TÍN HIỆU CUỐI CÙNG"
 */

export type ScreenMode =
  | 'TITLE'
  | 'INTRO'
  | 'PLAYING'
  | 'PAUSED'
  | 'GAME_OVER'
  | 'ENDING';

export type EndingType = 'GOOD' | 'BAD' | 'SECRET' | 'CHOICE' | 'HIDDEN';

export type ZoneId =
  | 'base'
  | 'lake'
  | 'forest'
  | 'valley'
  | 'crater'
  | 'cave'
  | 'ruins'
  | 'observatory'
  | 'core';

export type SurfaceType = 'ice' | 'snow' | 'soil' | 'grass' | 'metal' | 'water' | 'stone' | 'ruin';

export type StructureId =
  | 'command_pod'
  | 'oxygen_gen'
  | 'greenhouse'
  | 'lamp_north'
  | 'lamp_east'
  | 'lamp_south'
  | 'lamp_west'
  | 'water_filter'
  | 'solar_array'
  | 'radio_tower'
  | 'rad_shield'
  | 'lake_heater'
  | 'forest_seeder'
  | 'air_scrubber'
  | 'signal_relay_valley'
  | 'probe_robot'
  | 'colony_housing'
  | 'seal_pillar_1'
  | 'seal_pillar_2'
  | 'seal_pillar_3'
  | 'seal_pillar_4'
  | 'observatory_dish'
  | 'core_altar'
  | 'crafting_bench';

export interface Structure {
  id: StructureId;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  built: boolean;
  buildProgress: number; // 0 -> 1 khi tự dựng lên
  active: boolean;
  broken?: boolean;
  lightRadius: number;
  kind:
    | 'pod'
    | 'oxygen'
    | 'greenhouse'
    | 'lamp'
    | 'water'
    | 'solar'
    | 'radio'
    | 'shield'
    | 'heater'
    | 'seeder'
    | 'scrubber'
    | 'relay'
    | 'robot'
    | 'housing'
    | 'pillar'
    | 'dish'
    | 'altar'
    | 'crafting';
}

export type CreatureType =
  | 'stalker'   // Kẻ rình rập
  | 'crawler'   // Sinh vật bò nhiều mắt
  | 'impostor'  // Kẻ giả dạng phi hành gia
  | 'behemoth'  // Quái khổng lồ
  | 'observer'; // Kẻ quan sát

export type CreatureState =
  | 'dormant'
  | 'patrol'
  | 'stare'
  | 'chase'
  | 'frenzy'
  | 'retreat'
  | 'vanished';

export interface Creature {
  id: string;
  type: CreatureType;
  name: string;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  vx: number;
  vy: number;
  dir: number; // radians
  speed: number;
  detectRadius: number;
  state: CreatureState;
  stateTimer: number;
  animPhase: number;
  litAmount: number; // 0 -> 1 mức bị đèn pin chiếu
  harmless: boolean; // Ngày 4-5 chỉ hù tâm lí, chưa gây sát thương
  alpha: number;
}

export interface HarvestNode {
  id: string;
  x: number;
  y: number;
  ready: boolean;
  respawnTimer: number;
  growth: number; // 0 -> 1
}

export interface Collectible {
  id: string;
  kind: 'log' | 'relic' | 'supply' | 'sample' | 'crew' | 'photo';
  x: number;
  y: number;
  collected: boolean;
  title: string;
  logId?: string;
}

export interface FootstepMark {
  x: number;
  y: number;
  angle: number;
  age: number;
  strange?: boolean; // Dấu chân lạ trên băng
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: 'snow' | 'rain' | 'spark' | 'smoke' | 'build' | 'breath' | 'rad' | 'leaf' | 'seal';
}

export interface WorldTree {
  x: number;
  y: number;
  stage: number; // 0: mầm, 1: cây non, 2: cây lớn
  variant: number;
  minAtmosphere: number;
}

export interface StoryLog {
  id: string;
  title: string;
  category: 'KHOA HỌC' | 'NHẬT KÍ' | 'TÍN HIỆU LẠ' | 'CỔ ĐẠI';
  day: number;
  summary: string;
  scienceNote?: string;
}

export interface QuestDef {
  id: string;
  chapter: number;
  chapterTitle: string;
  day: number;
  title: string; // Ngắn, rõ ràng
  actionLabel: string; // Nhãn phụ trên nút HÀNH ĐỘNG
  targetX: number;
  targetY: number;
  targetRadius: number;
  kind:
    | 'move_only'
    | 'build'
    | 'activate'
    | 'repair'
    | 'harvest'
    | 'collect_log'
    | 'collect_relic'
    | 'collect_supply'
    | 'collect_sample'
    | 'rescue'
    | 'photo'
    | 'camera'
    | 'seal_pillar'
    | 'choice_terra'
    | 'ending_ship'
    | 'ending_core'
    | 'ending_branch'
    | 'craft';
  structureId?: StructureId;
  collectibleId?: string;
  requiredCraftId?: string; // Bắt buộc chế tạo đúng vật phẩm này tại Bàn Chế Tạo
  logId?: string;
  atmosphereGain: number;
  isSideQuest?: boolean;
  triggerNight?: boolean; // Chuyển sang đêm khi xong nhiệm vụ này
  advanceDay?: boolean;   // Sang ngày mới sau khi hoàn tất
  narration?: string;     // Lời dẫn/phụ đề khi hoàn tất hoặc bắt đầu
  scareEvent?: 'greenhouse_shadow' | 'radio_whisper' | 'door_knock' | 'footprint_glitch' | 'blackout_start' | 'stage3_lamp_out' | 'rad_storm' | 'crew_call' | 'final_swarm';
  optionalChoice?: {
    question: string;
    subtitle: string;
    options: Array<{
      id: 'continue' | 'stop' | 'decipher';
      label: string;
      desc: string;
    }>;
  };
}

export interface AudioSettings {
  muted: boolean;
  musicVolume: number; // 0 -> 1
  sfxVolume: number;   // 0 -> 1
  voiceEnabled: boolean;
  subtitlesEnabled: boolean;
}

export type DifficultyId = 'easy' | 'normal' | 'hard' | 'nightmare';

export type MaterialId = 'scrap' | 'ice' | 'biomass' | 'crystal';

export interface ResourceNode {
  id: string;
  material: MaterialId;
  x: number;
  y: number;
  amount: number;
  maxAmount: number;
  respawnTimer: number;
}

export interface FoodDrop {
  id: string;
  x: number;
  y: number;
  collected: boolean;
  respawnTimer: number;
  bobPhase: number;
}

export type FuelKind = 'coal' | 'oil' | 'wood' | 'battery';

export interface FuelDrop {
  id: string;
  kind: FuelKind;
  x: number;
  y: number;
  amount: number; // % năng lượng hồi khi nhặt
  collected: boolean;
  respawnTimer: number;
  bobPhase: number;
}

export interface SaveData {
  difficulty?: DifficultyId;
  day: number;
  chapter: number;
  questIndex: number;
  atmosphere: number;
  relics: number;
  health: number;
  foodReserve: number;
  energy?: number;
  inventory?: Record<MaterialId, number>;
  hasDrill?: boolean;
  flares?: number;
  repairKits?: number;
  collectedLogIds: string[];
  collectedIds: string[];
  builtStructureIds: StructureId[];
  terraformingHalted: boolean;
  hasSeenTutorial: boolean;
  hasSeenHurtHint: boolean;
  sideQuestsDone: string[];
  jumpscares?: number;
  endingBranch?: 'GOOD' | 'CHOICE' | 'SECRET' | null;
  branchQuestIndex?: number;
  hiddenQuestStep?: number;
  collectedHiddenShardIds?: string[];
  timestamp: number;
}

export interface HudSnapshot {
  screen: ScreenMode;
  difficulty: DifficultyId;
  day: number;
  chapter: number;
  chapterTitle: string;
  isNight: boolean;
  timeOfDay: number; // 0..1 (0-0.55 ngày, 0.55-1.0 đêm)
  atmosphere: number;
  relics: number;
  health: number;
  maxHealth: number;
  foodReserve: number;
  maxFoodReserve: number;
  energy: number;
  lowEnergy: boolean;
  inventory: Record<MaterialId, number>;
  flares: number;
  hasDrill: boolean;
  repairKits: number;
  batteryBoostTimer: number;
  questTitle: string;
  questDistance: number;
  questIndex: number;
  totalQuests: number;
  canAct: boolean;
  actionHint: string;
  actionType: 'quest' | 'food' | 'eat' | 'resource' | 'fuel' | 'none';
  subtitle: string | null;
  subtitleSpeaker: string | null;
  subtitleTone: 'normal' | 'warning' | 'horror' | 'science';
  glitchActive: boolean;
  scareFlash: number; // 0..1
  jumpscareActive: boolean;
  jumpscareCreature: CreatureType;
  jumpscarePhase: number;
  lowHealth: boolean;
  chased: boolean;
  inSafeLight: boolean;
  blackout: boolean;
  radiationStorm: boolean;
  arrowGlitch: boolean;
  currentZoneName: string;
  collectedLogs: StoryLog[];
  unreadLogs: number;
  tutorialStep: number; // -1 = tắt, 0..6 = đang hướng dẫn
  choiceModal: QuestDef['optionalChoice'] | null;
  endingType: EndingType | null;
  endingStats: {
    days: number;
    atmosphere: number;
    relics: number;
    logsFound: number;
    sideQuests: number;
    jumpscares: number;
  };
  unlockedEndings: EndingType[];
  progressBanner: string | null;
  hasSave: boolean;
  finalNightTimer: number; // >0 trong đêm ngày 10
  pillarsSealed: number;
  crewRescued: boolean;
  greenhouseWarning: boolean;
  missingBuildHint: string | null;
  arrowTargetIsMaterial: boolean;
  frenzyActive: boolean;
  lampOutageActive: boolean;
  lightsOn: boolean;
  requiredCraftId: string | null;
  openCraftingTrigger: number;
  hiddenQuestStep: number;
  hiddenQuestHint: string | null;
  hiddenNoteOpen: boolean;
}
