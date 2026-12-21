/**
 * Dữ liệu bản đồ thế giới "NEW EARTH: TÍN HIỆU CUỐI CÙNG"
 * Kích thước: 3600 x 2800 pixel, chia thành 9 khu vực khám phá mở dần
 */

import type {
  Collectible,
  Creature,
  FoodDrop,
  FuelDrop,
  FuelKind,
  HarvestNode,
  ResourceNode,
  Structure,
  SurfaceType,
  WorldTree,
  ZoneId,
} from './types';

export const WORLD_WIDTH = 3600;
export const WORLD_HEIGHT = 2800;

export const BASE_CENTER_X = 1800;
export const BASE_CENTER_Y = 1400;

export interface ZoneInfo {
  id: ZoneId;
  name: string;
  cx: number;
  cy: number;
  radius: number;
  desc: string;
}

export const ZONES: ZoneInfo[] = [
  { id: 'base', name: 'Căn cứ Tiên Phong', cx: 1800, cy: 1400, radius: 420, desc: 'Vùng sáng an toàn quanh tàu hạ cánh' },
  { id: 'lake', name: 'Hồ Băng', cx: 1120, cy: 900, radius: 340, desc: 'Mặt hồ đóng băng chờ được làm tan' },
  { id: 'forest', name: 'Rừng Non', cx: 2480, cy: 940, radius: 360, desc: 'Vùng đất đầu tiên đón mầm cây xanh' },
  { id: 'valley', name: 'Thung Lũng Sương Mù', cx: 880, cy: 1580, radius: 380, desc: 'Sương dày đặc, tín hiệu radio nhiễu mạnh' },
  { id: 'crater', name: 'Miệng Hố Thiên Thạch', cx: 1080, cy: 2180, radius: 340, desc: 'Khoáng chất phát sáng và robot thăm dò rơi' },
  { id: 'cave', name: 'Hang Động Băng', cx: 1820, cy: 480, radius: 360, desc: 'Lớp băng cổ đại khắc ký hiệu lạ' },
  { id: 'ruins', name: 'Tàn Tích Thành Phố Cũ', cx: 2820, cy: 1560, radius: 420, desc: 'Những tòa tháp đen của nền văn minh trước' },
  { id: 'observatory', name: 'Đài Quan Sát Cổ', cx: 2660, cy: 2220, radius: 340, desc: 'Trạm quan sát hướng thẳng về Trái Đất' },
  { id: 'core', name: 'Lõi Hành Tinh', cx: 1820, cy: 2380, radius: 330, desc: 'Vòng đá phong ấn cộng hưởng từ lòng đất' },
];

export function getZoneAt(x: number, y: number): ZoneInfo {
  let closest = ZONES[0];
  let best = Infinity;
  for (const z of ZONES) {
    const d = Math.hypot(x - z.cx, y - z.cy) / z.radius;
    if (d < best) {
      best = d;
      closest = z;
    }
  }
  return closest;
}

/** Xác định loại mặt đất để đổi tiếng bước chân và màu pixel art */
export function getSurfaceAt(x: number, y: number, atmosphere: number): SurfaceType {
  // Sân kim loại trung tâm căn cứ
  if (Math.hypot(x - BASE_CENTER_X, y - BASE_CENTER_Y) < 155) {
    return 'metal';
  }
  // Hồ băng tan dần thành nước khi khí quyển >= 25%
  const lakeD = Math.hypot((x - 1120) / 1.25, y - 900);
  if (lakeD < 210) {
    return atmosphere >= 25 ? 'water' : 'ice';
  }
  // Tàn tích đá
  if (Math.hypot(x - 2820, y - 1560) < 280) return 'ruin';
  if (Math.hypot(x - 1820, y - 480) < 250) return 'stone';
  if (Math.hypot(x - 1820, y - 2380) < 230) return 'stone';
  if (Math.hypot(x - 1080, y - 2180) < 240) return 'stone';
  if (Math.hypot(x - 2660, y - 2220) < 220) return 'ruin';

  // Vùng đất xanh hóa theo khí quyển
  const dBase = Math.hypot(x - BASE_CENTER_X, y - BASE_CENTER_Y);
  const forestD = Math.hypot(x - 2480, y - 940);
  if (atmosphere >= 40 && (dBase < 620 || forestD < 320)) return 'grass';
  if (atmosphere >= 22 && (dBase < 420 || forestD < 230)) return 'soil';
  if (atmosphere >= 65 && Math.hypot(x - 880, y - 1580) < 260) return 'grass';
  return dBase < 750 ? 'snow' : 'ice';
}

export function createInitialStructures(): Structure[] {
  return [
    {
      id: 'command_pod',
      name: 'Khoang Chỉ Huy',
      x: 1800,
      y: 1360,
      width: 112,
      height: 76,
      built: true,
      buildProgress: 1,
      active: true,
      lightRadius: 210,
      kind: 'pod',
    },
    {
      id: 'crafting_bench',
      name: 'Bàn Chế Tạo',
      x: 1715,
      y: 1345,
      width: 58,
      height: 48,
      built: true,
      buildProgress: 1,
      active: true,
      lightRadius: 125,
      kind: 'crafting',
    },
    {
      id: 'oxygen_gen',
      name: 'Máy Tạo Oxy',
      x: 1640,
      y: 1410,
      width: 72,
      height: 64,
      built: false,
      buildProgress: 0,
      active: false,
      lightRadius: 150,
      kind: 'oxygen',
    },
    {
      id: 'greenhouse',
      name: 'Nhà Kính',
      x: 1995,
      y: 1385,
      width: 128,
      height: 92,
      built: false,
      buildProgress: 0,
      active: false,
      lightRadius: 190,
      kind: 'greenhouse',
    },
    {
      id: 'water_filter',
      name: 'Máy Lọc Nước',
      x: 1795,
      y: 1555,
      width: 72,
      height: 58,
      built: false,
      buildProgress: 0,
      active: false,
      lightRadius: 120,
      kind: 'water',
    },
    {
      id: 'lamp_north',
      name: 'Tháp Đèn Bắc',
      x: 1800,
      y: 1170,
      width: 34,
      height: 68,
      built: false,
      buildProgress: 0,
      active: false,
      lightRadius: 215,
      kind: 'lamp',
    },
    {
      id: 'lamp_east',
      name: 'Tháp Đèn Đông',
      x: 2145,
      y: 1425,
      width: 34,
      height: 68,
      built: false,
      buildProgress: 0,
      active: false,
      lightRadius: 205,
      kind: 'lamp',
    },
    {
      id: 'lamp_west',
      name: 'Tháp Đèn Tây',
      x: 1460,
      y: 1425,
      width: 34,
      height: 68,
      built: false,
      buildProgress: 0,
      active: false,
      lightRadius: 205,
      kind: 'lamp',
    },
    {
      id: 'lamp_south',
      name: 'Tháp Đèn Nam',
      x: 1800,
      y: 1700,
      width: 34,
      height: 68,
      built: false,
      buildProgress: 0,
      active: false,
      lightRadius: 215,
      kind: 'lamp',
    },
    {
      id: 'solar_array',
      name: 'Pin Mặt Trời',
      x: 1605,
      y: 1245,
      width: 96,
      height: 52,
      built: false,
      buildProgress: 0,
      active: false,
      lightRadius: 100,
      kind: 'solar',
    },
    {
      id: 'radio_tower',
      name: 'Trạm Tín Hiệu',
      x: 1965,
      y: 1215,
      width: 48,
      height: 92,
      built: false,
      buildProgress: 0,
      active: false,
      lightRadius: 130,
      kind: 'radio',
    },
    {
      id: 'rad_shield',
      name: 'Lá Chắn Bức Xạ',
      x: 1665,
      y: 1585,
      width: 78,
      height: 70,
      built: false,
      buildProgress: 0,
      active: false,
      lightRadius: 165,
      kind: 'shield',
    },
    {
      id: 'lake_heater',
      name: 'Trạm Làm Tan Băng',
      x: 1295,
      y: 955,
      width: 70,
      height: 60,
      built: false,
      buildProgress: 0,
      active: false,
      lightRadius: 155,
      kind: 'heater',
    },
    {
      id: 'forest_seeder',
      name: 'Máy Gieo Hạt Rừng',
      x: 2430,
      y: 980,
      width: 74,
      height: 62,
      built: false,
      buildProgress: 0,
      active: false,
      lightRadius: 150,
      kind: 'seeder',
    },
    {
      id: 'air_scrubber',
      name: 'Tháp Lọc Khí Độc',
      x: 2180,
      y: 1185,
      width: 68,
      height: 82,
      built: false,
      buildProgress: 0,
      active: false,
      lightRadius: 155,
      kind: 'scrubber',
    },
    {
      id: 'signal_relay_valley',
      name: 'Cột Phát Sóng Thung Lũng',
      x: 920,
      y: 1560,
      width: 42,
      height: 80,
      built: true,
      buildProgress: 1,
      active: false,
      broken: true,
      lightRadius: 135,
      kind: 'relay',
    },
    {
      id: 'probe_robot',
      name: 'Robot Thăm Dò R-04',
      x: 1120,
      y: 2145,
      width: 42,
      height: 40,
      built: true,
      buildProgress: 1,
      active: false,
      broken: true,
      lightRadius: 90,
      kind: 'robot',
    },
    {
      id: 'colony_housing',
      name: 'Khu Dân Cư Đầu Tiên',
      x: 1535,
      y: 1560,
      width: 110,
      height: 76,
      built: false,
      buildProgress: 0,
      active: false,
      lightRadius: 170,
      kind: 'housing',
    },
    {
      id: 'observatory_dish',
      name: 'Kính Viễn Vọng Cổ',
      x: 2660,
      y: 2180,
      width: 96,
      height: 86,
      built: true,
      buildProgress: 1,
      active: false,
      broken: true,
      lightRadius: 140,
      kind: 'dish',
    },
    {
      id: 'core_altar',
      name: 'Bệ Cộng Hưởng Lõi',
      x: 1820,
      y: 2380,
      width: 110,
      height: 96,
      built: true,
      buildProgress: 1,
      active: false,
      lightRadius: 165,
      kind: 'altar',
    },
    // 4 Trụ phong ấn quanh căn cứ (kích hoạt trong Ngày 10)
    {
      id: 'seal_pillar_1',
      name: 'Trụ Phong Ấn I',
      x: 1580,
      y: 1160,
      width: 42,
      height: 78,
      built: false,
      buildProgress: 0,
      active: false,
      lightRadius: 175,
      kind: 'pillar',
    },
    {
      id: 'seal_pillar_2',
      name: 'Trụ Phong Ấn II',
      x: 2050,
      y: 1160,
      width: 42,
      height: 78,
      built: false,
      buildProgress: 0,
      active: false,
      lightRadius: 175,
      kind: 'pillar',
    },
    {
      id: 'seal_pillar_3',
      name: 'Trụ Phong Ấn III',
      x: 2065,
      y: 1645,
      width: 42,
      height: 78,
      built: false,
      buildProgress: 0,
      active: false,
      lightRadius: 175,
      kind: 'pillar',
    },
    {
      id: 'seal_pillar_4',
      name: 'Trụ Phong Ấn IV',
      x: 1570,
      y: 1655,
      width: 42,
      height: 78,
      built: false,
      buildProgress: 0,
      active: false,
      lightRadius: 175,
      kind: 'pillar',
    },
  ];
}

export function createInitialHarvestNodes(): HarvestNode[] {
  return [
    { id: 'crop_1', x: 1965, y: 1405, ready: true, respawnTimer: 0, growth: 1 },
    { id: 'crop_2', x: 2025, y: 1405, ready: true, respawnTimer: 0, growth: 1 },
    { id: 'crop_3', x: 1995, y: 1445, ready: false, respawnTimer: 16, growth: 0.45 },
    { id: 'crop_4', x: 2055, y: 1445, ready: true, respawnTimer: 0, growth: 1 },
  ];
}

export function createInitialCollectibles(): Collectible[] {
  return [
    // Nhật kí & vật thể cổ
    { id: 'col_footprint_log', kind: 'log', x: 1865, y: 1090, collected: false, title: 'Dấu chân lạ trên băng', logId: 'log_atmosphere_1' },
    { id: 'col_ancient_shard', kind: 'log', x: 1380, y: 1050, collected: false, title: 'Vật thể cổ phát âm trầm', logId: 'log_water_cycle' },
    { id: 'col_supply_1', kind: 'supply', x: 1215, y: 1390, collected: false, title: 'Hộp tiếp tế khoang B' },
    { id: 'col_sample_1', kind: 'sample', x: 2330, y: 1020, collected: false, title: 'Mẫu rêu xanh đầu tiên', logId: 'log_photosynthesis' },
    { id: 'col_valley_log', kind: 'log', x: 840, y: 1640, collected: false, title: 'Bản ghi âm nhiễu sóng', logId: 'log_signal_whisper' },
    { id: 'col_supply_2', kind: 'supply', x: 960, y: 1740, collected: false, title: 'Hộp tiếp tế thung lũng' },
    { id: 'col_crater_log', kind: 'log', x: 1020, y: 2225, collected: false, title: 'Phân tích bức xạ thiên thạch', logId: 'log_radiation' },
    { id: 'col_photo_1', kind: 'photo', x: 2260, y: 1520, collected: false, title: 'Chụp bóng đen ngoài rìa' },
    // 3 Mảnh di vật phong ấn
    { id: 'relic_1', kind: 'relic', x: 1820, y: 465, collected: false, title: 'Mảnh Di Vật I (Hang Băng)', logId: 'log_cave_carving' },
    { id: 'relic_2', kind: 'relic', x: 2855, y: 1545, collected: false, title: 'Mảnh Di Vật II (Tàn Tích)', logId: 'log_ruin_journal' },
    { id: 'relic_3', kind: 'relic', x: 2645, y: 2260, collected: false, title: 'Mảnh Di Vật III (Đài Quan Sát)', logId: 'log_secret_loop' },
    // Phi hành đoàn mất tích
    { id: 'col_crew_1', kind: 'crew', x: 2710, y: 1475, collected: false, title: 'Kỹ sư Minh (Mất liên lạc)', logId: 'log_crew_missing' },
    // Nhật kí tự viết bí ẩn
    { id: 'col_self_diary', kind: 'log', x: 1790, y: 1300, collected: false, title: 'Nhật kí tự xuất hiện chữ lạ', logId: 'log_self_writing' },
    // Mẫu cây rừng
    { id: 'col_sample_2', kind: 'sample', x: 2565, y: 865, collected: false, title: 'Mẫu hạt giống đột biến', logId: 'log_sustainability' },
  ];
}

export function createInitialTrees(): WorldTree[] {
  const trees: WorldTree[] = [];
  // Cây quanh Rừng Non
  const forestCenters = [
    [2320, 860], [2380, 910], [2440, 820], [2510, 880], [2580, 930],
    [2620, 830], [2350, 1040], [2490, 1060], [2550, 1010], [2660, 980],
    [2270, 940], [2410, 760], [2540, 770], [2690, 880], [2740, 1020],
    [2390, 1130], [2520, 1150], [2640, 1110],
  ];
  forestCenters.forEach(([x, y], i) => {
    trees.push({ x, y, stage: 0, variant: i % 3, minAtmosphere: 14 + (i % 5) * 8 });
  });

  // Cây quanh căn cứ & hồ khi cải tạo tăng
  const ringCoords = [
    [1490, 1130], [1560, 1080], [1690, 1040], [1930, 1040], [2120, 1090],
    [2220, 1340], [2260, 1480], [2190, 1650], [2020, 1780], [1640, 1790],
    [1440, 1690], [1340, 1540], [1360, 1290], [1080, 1150], [1220, 1160],
    [980, 1080], [1310, 800], [1160, 720], [990, 780], [890, 1380],
    [1040, 1440], [1680, 1980], [1970, 1980], [2140, 1890],
  ];
  ringCoords.forEach(([x, y], i) => {
    trees.push({ x, y, stage: 0, variant: (i + 1) % 3, minAtmosphere: 24 + (i % 6) * 9 });
  });
  return trees;
}

export function createInitialCreatures(extraCount = 0): Creature[] {
  const base: Creature[] = [
    {
      id: 'cr_stalker_1',
      type: 'stalker',
      name: 'Kẻ Rình Rập',
      x: 1320,
      y: 1210,
      homeX: 1320,
      homeY: 1210,
      vx: 0,
      vy: 0,
      dir: 0,
      speed: 132,
      detectRadius: 270,
      state: 'dormant',
      stateTimer: 0,
      animPhase: 0,
      litAmount: 0,
      harmless: true,
      alpha: 0,
    },
    {
      id: 'cr_stalker_2',
      type: 'stalker',
      name: 'Kẻ Rình Rập',
      x: 2290,
      y: 1360,
      homeX: 2290,
      homeY: 1360,
      vx: 0,
      vy: 0,
      dir: Math.PI,
      speed: 136,
      detectRadius: 280,
      state: 'dormant',
      stateTimer: 0,
      animPhase: 1.4,
      litAmount: 0,
      harmless: true,
      alpha: 0,
    },
    {
      id: 'cr_crawler_1',
      type: 'crawler',
      name: 'Sinh Vật Bò Nhiều Mắt',
      x: 1840,
      y: 660,
      homeX: 1840,
      homeY: 660,
      vx: 0,
      vy: 0,
      dir: Math.PI / 2,
      speed: 150,
      detectRadius: 255,
      state: 'dormant',
      stateTimer: 0,
      animPhase: 0.7,
      litAmount: 0,
      harmless: false,
      alpha: 0,
    },
    {
      id: 'cr_crawler_2',
      type: 'crawler',
      name: 'Sinh Vật Bò Nhiều Mắt',
      x: 2660,
      y: 1620,
      homeX: 2660,
      homeY: 1620,
      vx: 0,
      vy: 0,
      dir: -1,
      speed: 152,
      detectRadius: 265,
      state: 'dormant',
      stateTimer: 0,
      animPhase: 2.1,
      litAmount: 0,
      harmless: false,
      alpha: 0,
    },
    {
      id: 'cr_impostor_1',
      type: 'impostor',
      name: 'Kẻ Giả Dạng Phi Hành Gia',
      x: 960,
      y: 1540,
      homeX: 960,
      homeY: 1540,
      vx: 0,
      vy: 0,
      dir: 0.2,
      speed: 122,
      detectRadius: 295,
      state: 'dormant',
      stateTimer: 0,
      animPhase: 0.2,
      litAmount: 0,
      harmless: false,
      alpha: 0,
    },
    {
      id: 'cr_behemoth_1',
      type: 'behemoth',
      name: 'Quái Khổng Lồ',
      x: 1740,
      y: 2140,
      homeX: 1740,
      homeY: 2140,
      vx: 0,
      vy: 0,
      dir: -Math.PI / 2,
      speed: 102,
      detectRadius: 310,
      state: 'dormant',
      stateTimer: 0,
      animPhase: 0,
      litAmount: 0,
      harmless: false,
      alpha: 0,
    },
    {
      id: 'cr_observer_1',
      type: 'observer',
      name: 'Kẻ Quan Sát',
      x: 2560,
      y: 2040,
      homeX: 2560,
      homeY: 2040,
      vx: 0,
      vy: 0,
      dir: 2.4,
      speed: 118,
      detectRadius: 330,
      state: 'dormant',
      stateTimer: 0,
      animPhase: 3.1,
      litAmount: 0,
      harmless: false,
      alpha: 0,
    },
    {
      id: 'cr_stalker_3',
      type: 'stalker',
      name: 'Kẻ Rình Rập',
      x: 1560,
      y: 1850,
      homeX: 1560,
      homeY: 1850,
      vx: 0,
      vy: 0,
      dir: -1.5,
      speed: 142,
      detectRadius: 280,
      state: 'dormant',
      stateTimer: 0,
      animPhase: 1.9,
      litAmount: 0,
      harmless: false,
      alpha: 0,
    },
  ];

  // Quái vật tăng thêm theo chế độ (Thường +2, Khó +5, Ác mộng +9)
  const extraPool: Array<{
    type: Creature['type'];
    name: string;
    x: number;
    y: number;
    speed: number;
    detectRadius: number;
  }> = [
    { type: 'stalker', name: 'Kẻ Rình Rập', x: 1460, y: 980, speed: 138, detectRadius: 285 },
    { type: 'crawler', name: 'Sinh Vật Bò Nhiều Mắt', x: 2240, y: 1160, speed: 154, detectRadius: 270 },
    { type: 'impostor', name: 'Kẻ Giả Dạng Phi Hành Gia', x: 2090, y: 1810, speed: 128, detectRadius: 300 },
    { type: 'stalker', name: 'Kẻ Rình Rập', x: 1180, y: 1710, speed: 144, detectRadius: 290 },
    { type: 'observer', name: 'Kẻ Quan Sát', x: 2450, y: 1460, speed: 122, detectRadius: 335 },
    { type: 'crawler', name: 'Sinh Vật Bò Nhiều Mắt', x: 1090, y: 1080, speed: 156, detectRadius: 275 },
    { type: 'stalker', name: 'Kẻ Rình Rập', x: 1960, y: 830, speed: 146, detectRadius: 295 },
    { type: 'behemoth', name: 'Quái Khổng Lồ', x: 2720, y: 1790, speed: 108, detectRadius: 315 },
    { type: 'impostor', name: 'Kẻ Giả Dạng Phi Hành Gia', x: 1410, y: 2060, speed: 132, detectRadius: 310 },
  ];

  const count = Math.max(0, Math.min(extraPool.length, extraCount));
  for (let i = 0; i < count; i++) {
    const spec = extraPool[i];
    base.push({
      id: `cr_extra_${i + 1}`,
      type: spec.type,
      name: spec.name,
      x: spec.x,
      y: spec.y,
      homeX: spec.x,
      homeY: spec.y,
      vx: 0,
      vy: 0,
      dir: (i * 1.1) % (Math.PI * 2),
      speed: spec.speed,
      detectRadius: spec.detectRadius,
      state: 'dormant',
      stateTimer: 0,
      animPhase: i * 0.85,
      litAmount: 0,
      harmless: false,
      alpha: 0,
    });
  }

  return base;
}

/** Danh sách đá trang trí & tàn tích tĩnh tạo chiều sâu môi trường */
export interface WorldProp {
  x: number;
  y: number;
  kind: 'rock' | 'ice_spike' | 'monolith' | 'crater_ring' | 'ruin_wall' | 'console' | 'tent';
  scale: number;
}

export const WORLD_PROPS: WorldProp[] = [
  // Đá và cột băng quanh hồ & hang động
  { x: 960, y: 820, kind: 'ice_spike', scale: 1.2 },
  { x: 1020, y: 1050, kind: 'ice_spike', scale: 0.9 },
  { x: 1260, y: 760, kind: 'ice_spike', scale: 1.1 },
  { x: 1680, y: 420, kind: 'ice_spike', scale: 1.5 },
  { x: 1960, y: 430, kind: 'ice_spike', scale: 1.4 },
  { x: 1730, y: 550, kind: 'monolith', scale: 1.1 },
  { x: 1910, y: 540, kind: 'monolith', scale: 1.1 },
  // Tàn tích thành phố cũ
  { x: 2740, y: 1440, kind: 'ruin_wall', scale: 1.2 },
  { x: 2920, y: 1460, kind: 'ruin_wall', scale: 1.4 },
  { x: 2790, y: 1670, kind: 'ruin_wall', scale: 1.1 },
  { x: 2950, y: 1640, kind: 'monolith', scale: 1.3 },
  { x: 2880, y: 1390, kind: 'monolith', scale: 1.15 },
  // Miệng hố thiên thạch
  { x: 1080, y: 2180, kind: 'crater_ring', scale: 1.0 },
  { x: 950, y: 2090, kind: 'rock', scale: 1.3 },
  { x: 1210, y: 2240, kind: 'rock', scale: 1.1 },
  // Lõi hành tinh (vòng đá cổ)
  { x: 1680, y: 2320, kind: 'monolith', scale: 1.35 },
  { x: 1960, y: 2320, kind: 'monolith', scale: 1.35 },
  { x: 1690, y: 2470, kind: 'monolith', scale: 1.2 },
  { x: 1950, y: 2470, kind: 'monolith', scale: 1.2 },
  // Thung lũng sương mù
  { x: 760, y: 1490, kind: 'rock', scale: 1.4 },
  { x: 820, y: 1710, kind: 'rock', scale: 1.2 },
  { x: 1010, y: 1640, kind: 'monolith', scale: 0.9 },
  // Vài tảng đá ngoài rìa
  { x: 1420, y: 1260, kind: 'rock', scale: 0.8 },
  { x: 2160, y: 1310, kind: 'rock', scale: 0.9 },
  { x: 1520, y: 1840, kind: 'rock', scale: 1.0 },
  { x: 2120, y: 1790, kind: 'rock', scale: 1.1 },
  { x: 2480, y: 2120, kind: 'ruin_wall', scale: 1.1 },
  { x: 2770, y: 2260, kind: 'console', scale: 1.0 },
];

/** Các mỏ nguyên liệu khai thác rải khắp bản đồ cho chế tạo kiểu Minecraft */
export function createInitialResourceNodes(maxNodes = 31): ResourceNode[] {
  const specs: Array<[ResourceNode['material'], number, number, number]> = [
    // Nhóm ưu tiên (14 mỏ cốt lõi trải khắp cả 4 loại — vẫn giữ đủ nguyên liệu ở Ác mộng!)
    ['scrap', 1535, 1340, 3],
    ['ice', 1690, 1210, 3],
    ['biomass', 2080, 1315, 3],
    ['crystal', 1610, 1525, 2],
    ['scrap', 1245, 1485, 3],
    ['ice', 1175, 970, 4],
    ['biomass', 2360, 960, 4],
    ['crystal', 1060, 2120, 5],
    ['scrap', 2740, 1520, 5],
    ['ice', 1760, 520, 4],
    ['biomass', 2600, 1020, 4],
    ['crystal', 2580, 2180, 4],
    ['scrap', 980, 1500, 4],
    ['crystal', 1745, 2360, 4],
    // Nhóm bổ sung cho Khó / Thường / Dễ
    ['scrap', 1710, 1485, 3],
    ['scrap', 1885, 1495, 3],
    ['ice', 1895, 1185, 3],
    ['biomass', 2085, 1510, 3],
    ['crystal', 1945, 1560, 2],
    ['ice', 1050, 860, 4],
    ['crystal', 1245, 845, 3],
    ['biomass', 2495, 895, 4],
    ['scrap', 2300, 1105, 3],
    ['ice', 860, 1440, 3],
    ['crystal', 1040, 1680, 3],
    ['crystal', 1165, 2210, 4],
    ['scrap', 1015, 2070, 4],
    ['crystal', 1875, 490, 4],
    ['scrap', 2890, 1610, 5],
    ['crystal', 2820, 1440, 3],
    ['biomass', 1900, 2350, 3],
  ];

  const count = Math.max(8, Math.min(specs.length, maxNodes));
  return specs.slice(0, count).map(([material, x, y, maxAmount], idx) => ({
    id: `res_${idx}`,
    material,
    x,
    y,
    amount: maxAmount,
    maxAmount,
    respawnTimer: 0,
  }));
}

/** Gói đồ ăn rơi trên bản đồ — người chơi đi lại gần sẽ TỰ ĐỘNG NHẶT */
export function createInitialFoodDrops(count: number): FoodDrop[] {
  const pool: Array<[number, number]> = [
    [1735, 1345], [1930, 1445], [1565, 1465], [1840, 1630],
    [1345, 1140], [2290, 1140], [1165, 1290], [2380, 1480],
    [1465, 1790], [2120, 1745], [960, 1600], [1150, 2040],
    [1825, 650], [2680, 1570], [2540, 2040],
  ];
  return pool.slice(0, Math.min(pool.length, Math.max(3, count))).map(([x, y], idx) => ({
    id: `food_drop_${idx}`,
    x,
    y,
    collected: false,
    respawnTimer: 0,
    bobPhase: idx * 0.7,
  }));
}

/** Thông tin nhiên liệu thực tế dùng để duy trì điện & đèn căn cứ */
export const FUEL_META: Record<
  FuelKind,
  { name: string; shortLabel: string; energy: number; color: string; glow: string }
> = {
  coal: { name: 'Than đá', shortLabel: 'THAN', energy: 22, color: '#94a3b8', glow: 'rgba(148,163,184,0.34)' },
  oil: { name: 'Thùng dầu', shortLabel: 'DẦU', energy: 34, color: '#f97316', glow: 'rgba(249,115,22,0.36)' },
  wood: { name: 'Củi khô', shortLabel: 'CỦI', energy: 18, color: '#d97706', glow: 'rgba(217,119,6,0.32)' },
  battery: { name: 'Pin năng lượng', shortLabel: 'PIN', energy: 28, color: '#38bdf8', glow: 'rgba(56,189,248,0.38)' },
};

/** Các điểm nhặt Than, Dầu, Củi, Pin rải quanh căn cứ và các khu vực (ít hơn ở chế độ khó) */
export function createInitialFuelDrops(maxNodes = 18): FuelDrop[] {
  const specs: Array<[FuelKind, number, number]> = [
    // 7 điểm xa hơn / phân tán cho Ác mộng (vẫn đủ tìm nhưng khó và nguy hiểm hơn!)
    ['coal', 1425, 1315],
    ['oil', 2215, 1265],
    ['wood', 2390, 915],
    ['battery', 1275, 1020],
    ['coal', 1110, 1645],
    ['oil', 2745, 1485],
    ['battery', 1895, 2295],
    // Bổ sung cho Khó (10 điểm)
    ['wood', 1625, 1335],
    ['coal', 1765, 1615],
    ['oil', 940, 1485],
    // Bổ sung cho Thường (14 điểm)
    ['oil', 1835, 1235],
    ['battery', 2520, 1045],
    ['coal', 1785, 560],
    ['battery', 2610, 2140],
    // Bổ sung gần căn cứ nhất cho Dễ (18 điểm)
    ['coal', 1730, 1450],
    ['oil', 1885, 1345],
    ['battery', 1945, 1505],
    ['battery', 1055, 2085],
  ];

  const count = Math.max(4, Math.min(specs.length, maxNodes));
  return specs.slice(0, count).map(([kind, x, y], idx) => ({
    id: `fuel_drop_${idx}`,
    kind,
    x,
    y,
    amount: FUEL_META[kind].energy,
    collected: false,
    respawnTimer: 0,
    bobPhase: idx * 0.9,
  }));
}
