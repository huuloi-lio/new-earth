/**
 * Định nghĩa chế độ chơi (Độ khó), nguyên liệu khai thác & hệ thống chế tạo lưới 3x3 kiểu Minecraft
 */

import type { DifficultyId, MaterialId } from './types';

export interface DifficultyConfig {
  id: DifficultyId;
  name: string;
  tagline: string;
  maxHealth: number;             // Máu tối đa (càng khó càng thấp)
  extraCreatures: number;        // Số quái vật cộng thêm so với 8 con gốc
  creatureSpeedMult: number;     // Hệ số tốc độ quái vật
  resourceCostMult: number;      // Hệ số nguyên liệu cần nhặt để chế tạo / xây
  detectRadiusMult: number;      // Tầm phát hiện của quái
  foodAutoPickupRadius: number;  // Bán kính tự động nhặt đồ ăn khi đi ngang
  foodDropBonus: number;         // Số đồ ăn rải trên bản đồ (dễ nhiều, khó ít)
  resourceNodeCount: number;     // Số mỏ nguyên liệu tồn tại trên bản đồ
  resourceRespawnSec: number;    // Thời gian hồi lại mỏ nguyên liệu (giây)
  fuelNodeCount: number;         // Số điểm nhiên liệu (Than/Dầu/Củi/Pin) trên bản đồ
  fuelRespawnSec: number;        // Thời gian hồi lại nhiên liệu (giây)
  fuelGainMult: number;          // Hệ số năng lượng hồi khi nhặt nhiên liệu
  energyDrainMult: number;       // Hệ số tốc độ tụt năng lượng
  flashlightBonus: number;       // Độ sáng / tầm đèn pin
  nightmareAmbush: boolean;      // Quái có thể xuất hiện ngay trước mặt khi đang chạy/bị đuổi
  accentClass: string;
  features: string[];            // Danh sách mô tả rõ từng chế độ có gì
}

export const BASE_CREATURE_COUNT = 8;

export const DIFFICULTIES: DifficultyConfig[] = [
  {
    id: 'easy',
    name: 'Khám phá (Dễ)',
    tagline: 'Tập trung cốt truyện, ít áp lực truy đuổi.',
    maxHealth: 6,
    extraCreatures: 0,
    creatureSpeedMult: 0.78,
    resourceCostMult: 1,
    detectRadiusMult: 0.85,
    foodAutoPickupRadius: 96,
    foodDropBonus: 14,
    resourceNodeCount: 31,
    resourceRespawnSec: 20,
    fuelNodeCount: 18,
    fuelRespawnSec: 26,
    fuelGainMult: 1.2,
    energyDrainMult: 0.7,
    flashlightBonus: 1.15,
    nightmareAmbush: false,
    accentClass: 'text-emerald-400 border-emerald-500/60',
    features: [
      'Máu tối đa cao: 6 tim · 8 sinh vật chậm hơn 22%',
      'Nhiều nguyên liệu (31 mỏ, hồi nhanh) & nhiều nhiên liệu (18 điểm)',
      'Năng lượng tụt chậm (×0.7), hồi nhiên liệu +20%',
      'Nguyên liệu chế tạo chuẩn (×1), nhiều đồ ăn (+14)',
      'Đèn pin sáng xa hơn 15%',
    ],
  },
  {
    id: 'normal',
    name: 'Sinh tồn (Thường)',
    tagline: 'Cân bằng hoàn hảo giữa khám phá và kinh dị.',
    maxHealth: 5,
    extraCreatures: 2,
    creatureSpeedMult: 1.0,
    resourceCostMult: 1,
    detectRadiusMult: 1.0,
    foodAutoPickupRadius: 72,
    foodDropBonus: 10,
    resourceNodeCount: 25,
    resourceRespawnSec: 30,
    fuelNodeCount: 14,
    fuelRespawnSec: 38,
    fuelGainMult: 1.0,
    energyDrainMult: 1.0,
    flashlightBonus: 1.0,
    nightmareAmbush: false,
    accentClass: 'text-amber-400 border-amber-500/60',
    features: [
      'Máu tối đa tiêu chuẩn: 5 tim · 10 sinh vật',
      '25 mỏ nguyên liệu & 14 điểm nhiên liệu (Than/Dầu/Củi/Pin)',
      'Năng lượng tụt tiêu chuẩn (×1.0), hồi 100%',
      'Nguyên liệu chế tạo chuẩn (×1), 10 gói đồ ăn',
      'Cân bằng chuẩn cho 10 ngày sinh tồn',
    ],
  },
  {
    id: 'hard',
    name: 'Áp lực (Khó)',
    tagline: 'Ít máu, quái đông nhanh, năng lượng và nguyên liệu khan hiếm.',
    maxHealth: 4,
    extraCreatures: 5,
    creatureSpeedMult: 1.28,
    resourceCostMult: 2,
    detectRadiusMult: 1.22,
    foodAutoPickupRadius: 56,
    foodDropBonus: 7,
    resourceNodeCount: 18,
    resourceRespawnSec: 48,
    fuelNodeCount: 10,
    fuelRespawnSec: 58,
    fuelGainMult: 0.8,
    energyDrainMult: 1.45,
    flashlightBonus: 0.92,
    nightmareAmbush: false,
    accentClass: 'text-orange-400 border-orange-500/60',
    features: [
      'Máu tối đa thấp hơn: 4 tim · 13 sinh vật nhanh +28%',
      'Khan hiếm: còn 18 mỏ nguyên liệu (×2 chi phí) & 10 điểm nhiên liệu',
      'Năng lượng tụt nhanh hơn 45% (×1.45), nhặt hồi ít hơn (-20%)',
      'Hồi mỏ/nhiên liệu chậm hơn nhiều (48s–58s)',
      'Ít đồ ăn hơn, buộc ra ngoài săn tìm',
    ],
  },
  {
    id: 'nightmare',
    name: 'Ác mộng',
    tagline: 'Không khoan nhượng — chỉ dành cho chỉ huy cứng cựa.',
    maxHealth: 3,
    extraCreatures: 9,
    creatureSpeedMult: 1.56,
    resourceCostMult: 3,
    detectRadiusMult: 1.4,
    foodAutoPickupRadius: 48,
    foodDropBonus: 5,
    resourceNodeCount: 14,
    resourceRespawnSec: 72,
    fuelNodeCount: 7,
    fuelRespawnSec: 84,
    fuelGainMult: 0.62,
    energyDrainMult: 1.95,
    flashlightBonus: 0.85,
    nightmareAmbush: true,
    accentClass: 'text-red-400 border-red-500/60',
    features: [
      'Máu cực thấp: chỉ 3 tim · 17 sinh vật cực nhanh (×1.56)',
      'Khi đang chạy hoặc bị đuổi, quái có thể xuất hiện ngay trước mặt!',
      'Cực khan hiếm: chỉ 14 mỏ nguyên liệu (×3 chi phí) & 7 điểm nhiên liệu',
      'Năng lượng tụt gần gấp đôi (×1.95), hồi nhiên liệu chỉ 62%',
      'Đèn pin hẹp hơn, đêm tối dày đặc hơn',
    ],
  },
];

export function getDifficultyConfig(id: DifficultyId): DifficultyConfig {
  return DIFFICULTIES.find((d) => d.id === id) || DIFFICULTIES[1];
}

export interface MaterialDef {
  id: MaterialId;
  name: string;
  shortName: string;
  color: string;
  bg: string;
  desc: string;
}

export const MATERIALS: Record<MaterialId, MaterialDef> = {
  scrap: {
    id: 'scrap',
    name: 'Phế liệu kim loại',
    shortName: 'Kim loại',
    color: '#cbd5e1',
    bg: '#334155',
    desc: 'Thu thập từ mảnh tàu rơi quanh căn cứ và tàn tích.',
  },
  ice: {
    id: 'ice',
    name: 'Băng tinh',
    shortName: 'Băng tinh',
    color: '#7dd3fc',
    bg: '#0c4a6e',
    desc: 'Lớp băng tinh khiết dùng cho bộ lọc, đèn và pin.',
  },
  biomass: {
    id: 'biomass',
    name: 'Sinh khối xanh',
    shortName: 'Sinh khối',
    color: '#4ade80',
    bg: '#14532d',
    desc: 'Rêu và sợi thực vật từ Nhà kính và Rừng non.',
  },
  crystal: {
    id: 'crystal',
    name: 'Tinh thể năng lượng',
    shortName: 'Tinh thể',
    color: '#fbbf24',
    bg: '#78350f',
    desc: 'Khoáng chất phát sáng tại Hố thiên thạch và Hang băng.',
  },
};

export const MATERIAL_LIST: MaterialId[] = ['scrap', 'ice', 'biomass', 'crystal'];

export type CraftResultId =
  | 'portable_lamp'
  | 'med_ration'
  | 'battery_pack'
  | 'flare'
  | 'mining_drill'
  | 'oxygen_kit'
  | 'repair_kit';

export interface CraftRecipe {
  id: CraftResultId;
  name: string;
  desc: string;
  resultText: string;
  /** Lưới 3x3 chuẩn Minecraft (9 ô, null là ô trống) */
  pattern: (MaterialId | null)[];
  baseYield: number;
  iconColor: string;
  accent: string;
}

export const CRAFT_RECIPES: CraftRecipe[] = [
  {
    id: 'portable_lamp',
    name: 'Đèn dã ngoại',
    desc: 'Đặt ngay một vùng sáng an toàn đẩy lùi quái vật tại chỗ đứng.',
    resultText: 'Đặt đèn an toàn',
    pattern: [
      null, 'crystal', null,
      'scrap', 'ice', 'scrap',
      null, 'scrap', null,
    ],
    baseYield: 1,
    iconColor: '#fbbf24',
    accent: 'border-amber-500/50',
  },
  {
    id: 'med_ration',
    name: 'Khẩu phần cứu thương',
    desc: 'Tổng hợp thức ăn giàu dinh dưỡng từ sinh khối và băng tinh.',
    resultText: '+2 thức ăn dự trữ',
    pattern: [
      null, 'biomass', null,
      'biomass', 'ice', 'biomass',
      null, null, null,
    ],
    baseYield: 2,
    iconColor: '#4ade80',
    accent: 'border-emerald-500/50',
  },
  {
    id: 'flare',
    name: 'Pháo sáng đẩy lùi',
    desc: 'Bùng sáng cực mạnh, làm choáng và đẩy lùi quái xung quanh 6 giây.',
    resultText: '+1 pháo sáng',
    pattern: [
      'crystal', 'crystal', 'crystal',
      null, 'scrap', null,
      null, 'biomass', null,
    ],
    baseYield: 1,
    iconColor: '#f97316',
    accent: 'border-orange-500/50',
  },
  {
    id: 'battery_pack',
    name: 'Pin năng lượng',
    desc: 'Khôi phục điện nếu đang mất điện và tăng mạnh tầm đèn pin 45 giây.',
    resultText: 'Tăng đèn pin 45s',
    pattern: [
      'scrap', 'crystal', 'scrap',
      'scrap', 'ice', 'scrap',
      'scrap', 'crystal', 'scrap',
    ],
    baseYield: 1,
    iconColor: '#38bdf8',
    accent: 'border-sky-500/50',
  },
  {
    id: 'mining_drill',
    name: 'Mũi khoan khai thác',
    desc: 'Nâng cấp vĩnh viễn: mỗi lần khai thác nhận gấp đôi nguyên liệu.',
    resultText: 'Nhân đôi thu hoạch',
    pattern: [
      null, 'crystal', null,
      'scrap', 'scrap', 'scrap',
      'scrap', null, 'scrap',
    ],
    baseYield: 1,
    iconColor: '#e2e8f0',
    accent: 'border-slate-400/60',
  },
  {
    id: 'oxygen_kit',
    name: 'Lõi lọc khí nén',
    desc: 'Tăng thêm +3% bầu khí quyển và hồi 1 máu ngay lập tức.',
    resultText: '+3% Khí quyển & +1 máu',
    pattern: [
      'ice', 'biomass', 'ice',
      'biomass', 'crystal', 'biomass',
      'ice', 'scrap', 'ice',
    ],
    baseYield: 1,
    iconColor: '#2dd4bf',
    accent: 'border-teal-500/50',
  },
  {
    id: 'repair_kit',
    name: 'Bộ sửa chữa công trình',
    desc: 'Dựng ngay một trụ đèn bảo vệ phụ quanh vị trí chỉ huy.',
    resultText: '+1 vật tư công trình',
    pattern: [
      'scrap', null, 'scrap',
      null, 'crystal', null,
      'scrap', null, 'scrap',
    ],
    baseYield: 1,
    iconColor: '#94a3b8',
    accent: 'border-slate-500/50',
  },
];

/** Tính số nguyên liệu thực tế cần cho 1 công thức theo hệ số chế độ */
export function getRecipeCosts(recipe: CraftRecipe, costMult: number): Record<MaterialId, number> {
  const counts: Record<MaterialId, number> = { scrap: 0, ice: 0, biomass: 0, crystal: 0 };
  for (const cell of recipe.pattern) {
    if (cell) counts[cell] += 1;
  }
  const scaled: Record<MaterialId, number> = {
    scrap: Math.ceil(counts.scrap * costMult),
    ice: Math.ceil(counts.ice * costMult),
    biomass: Math.ceil(counts.biomass * costMult),
    crystal: Math.ceil(counts.crystal * costMult),
  };
  return scaled;
}

/** So khớp lưới 3x3 người chơi xếp với công thức (hỗ trợ xếp đúng hình mẫu) */
export function matchRecipeGrid(grid: (MaterialId | null)[]): CraftRecipe | null {
  for (const r of CRAFT_RECIPES) {
    let ok = true;
    for (let i = 0; i < 9; i++) {
      if ((grid[i] || null) !== (r.pattern[i] || null)) {
        ok = false;
        break;
      }
    }
    if (ok) return r;
  }
  return null;
}

/** Chi phí nguyên liệu cơ bản để dựng công trình nhiệm vụ (nếu ở Khó/Ác Mộng đòi nhiều hơn) */
export const STRUCTURE_BUILD_COSTS: Partial<Record<string, Partial<Record<MaterialId, number>>>> = {
  oxygen_gen: { scrap: 1 },
  greenhouse: { scrap: 1, biomass: 1 },
  water_filter: { scrap: 1, ice: 1 },
  lamp_north: { scrap: 1, crystal: 1 },
  lamp_east: { scrap: 1, crystal: 1 },
  lamp_west: { scrap: 1, crystal: 1 },
  lamp_south: { scrap: 1, crystal: 1 },
  solar_array: { scrap: 2, crystal: 1 },
  radio_tower: { scrap: 2, crystal: 1 },
  rad_shield: { scrap: 2, ice: 2, crystal: 1 },
  colony_housing: { scrap: 3, biomass: 2, ice: 2 },
};
