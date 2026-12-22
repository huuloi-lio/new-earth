/**
 * Bộ vẽ Pixel Art 2D tối, màu lạnh cho "NEW EARTH: TÍN HIỆU CUỐI CÙNG"
 * - Địa hình chuyển sắc theo % Khí quyển (băng giá -> nước tan -> đất ẩm -> cỏ xanh)
 * - Ánh đèn pin cắt qua sương mù, vùng sáng an toàn quanh tháp đèn
 * - Công trình tự dựng mượt mà, cây lớn dần, dấu tay mờ trên kính nhà kính
 */

import type {
  Collectible,
  Creature,
  FoodDrop,
  FootstepMark,
  FuelDrop,
  HarvestNode,
  Particle,
  ResourceNode,
  Structure,
  WorldTree,
} from './types';
import { BASE_CENTER_X, BASE_CENTER_Y, FUEL_META, WORLD_PROPS, getSurfaceAt } from './worldData';

const TILE_SIZE = 48;

function hash(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/** Vẽ nền đất dạng ô pixel art trong vùng camera nhìn thấy */
export function drawTerrain(
  ctx: CanvasRenderingContext2D,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  atmosphere: number,
  time: number
): void {
  const startCol = Math.floor(camX / TILE_SIZE) - 1;
  const endCol = Math.ceil((camX + viewW) / TILE_SIZE) + 1;
  const startRow = Math.floor(camY / TILE_SIZE) - 1;
  const endRow = Math.ceil((camY + viewH) / TILE_SIZE) + 1;

  for (let r = startRow; r <= endRow; r++) {
    for (let c = startCol; c <= endCol; c++) {
      const x = c * TILE_SIZE;
      const y = r * TILE_SIZE;
      const surf = getSurfaceAt(x + TILE_SIZE * 0.5, y + TILE_SIZE * 0.5, atmosphere);
      const n = hash(c, r);

      if (surf === 'metal') {
        ctx.fillStyle = n > 0.5 ? '#263240' : '#202b38';
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.strokeStyle = 'rgba(148,163,184,0.12)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      } else if (surf === 'water') {
        const wave = Math.sin(time * 2.2 + c * 0.7 + r * 0.5) * 0.5 + 0.5;
        ctx.fillStyle = wave > 0.55 ? '#164e63' : '#0f3b52';
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        if (n > 0.62) {
          ctx.fillStyle = 'rgba(125,211,252,0.22)';
          ctx.fillRect(x + 8 + wave * 12, y + 18, 16, 4);
        }
      } else if (surf === 'ice') {
        ctx.fillStyle = n > 0.65 ? '#243a4d' : n > 0.3 ? '#1e3243' : '#192a39';
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        if (n > 0.78) {
          ctx.strokeStyle = 'rgba(148,200,235,0.2)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x + 6, y + 12);
          ctx.lineTo(x + 26, y + 24);
          ctx.lineTo(x + 38, y + 40);
          ctx.stroke();
        }
      } else if (surf === 'grass') {
        ctx.fillStyle = n > 0.6 ? '#1f4231' : n > 0.25 ? '#1a3829' : '#163023';
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        if (n > 0.7) {
          ctx.fillStyle = '#2d6346';
          ctx.fillRect(x + 12, y + 22, 4, 8);
          ctx.fillRect(x + 20, y + 16, 4, 8);
        }
      } else if (surf === 'soil') {
        ctx.fillStyle = n > 0.5 ? '#2c312e' : '#252a28';
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        if (n > 0.75) {
          ctx.fillStyle = '#31493c';
          ctx.fillRect(x + 18, y + 24, 6, 4);
        }
      } else if (surf === 'ruin') {
        ctx.fillStyle = n > 0.5 ? '#1a1e26' : '#151820';
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.strokeStyle = 'rgba(100,116,139,0.16)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8);
      } else if (surf === 'stone') {
        ctx.fillStyle = n > 0.5 ? '#1f252e' : '#191f27';
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      } else {
        // snow
        ctx.fillStyle = n > 0.68 ? '#2b3b4b' : n > 0.34 ? '#243342' : '#1f2d3b';
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        if (n > 0.84) {
          ctx.fillStyle = 'rgba(203,213,225,0.1)';
          ctx.fillRect(x + 10, y + 14, 10, 4);
        }
      }
    }
  }

  // Vòng sân bãi đáp trung tâm căn cứ
  ctx.save();
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.28)';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.arc(BASE_CENTER_X, BASE_CENTER_Y, 132, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

/** Vẽ đá, tàn tích, hố thiên thạch, cột băng */
export function drawWorldProps(ctx: CanvasRenderingContext2D, time: number): void {
  for (const p of WORLD_PROPS) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.scale, p.scale);

    if (p.kind === 'crater_ring') {
      ctx.strokeStyle = '#3b4a5e';
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.ellipse(0, 0, 175, 130, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#0e141c';
      ctx.beginPath();
      ctx.ellipse(0, 6, 150, 108, 0, 0, Math.PI * 2);
      ctx.fill();
      // Khoáng chất phát sáng nhẹ
      const pulse = 0.55 + Math.sin(time * 2) * 0.25;
      ctx.fillStyle = `rgba(56, 189, 248, ${pulse * 0.45})`;
      ctx.fillRect(-36, -12, 16, 10);
      ctx.fillRect(28, 22, 12, 8);
    } else if (p.kind === 'ice_spike') {
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(0, 10, 22, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#477293';
      ctx.beginPath();
      ctx.moveTo(-14, 10);
      ctx.lineTo(-4, -36);
      ctx.lineTo(12, 10);
      ctx.fill();
      ctx.fillStyle = '#8cc2e4';
      ctx.beginPath();
      ctx.moveTo(-4, -36);
      ctx.lineTo(3, -12);
      ctx.lineTo(-10, 10);
      ctx.fill();
    } else if (p.kind === 'monolith') {
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(-16, 8, 36, 12);
      ctx.fillStyle = '#11151d';
      ctx.fillRect(-16, -68, 32, 78);
      ctx.fillStyle = '#202938';
      ctx.fillRect(-16, -68, 8, 78);
      // Ký tự cổ đại mờ sáng
      const glow = 0.35 + Math.sin(time * 1.8 + p.x * 0.01) * 0.2;
      ctx.fillStyle = `rgba(125, 211, 252, ${glow})`;
      ctx.fillRect(-4, -52, 8, 4);
      ctx.fillRect(-2, -42, 4, 16);
      ctx.fillRect(-6, -20, 12, 4);
    } else if (p.kind === 'ruin_wall') {
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(-38, 10, 82, 14);
      ctx.fillStyle = '#242b38';
      ctx.fillRect(-40, -34, 80, 46);
      ctx.fillStyle = '#333d4f';
      ctx.fillRect(-40, -34, 80, 10);
      ctx.fillStyle = '#141820';
      ctx.fillRect(-22, -16, 14, 16);
      ctx.fillRect(10, -16, 14, 16);
    } else if (p.kind === 'console') {
      ctx.fillStyle = '#273142';
      ctx.fillRect(-22, -24, 44, 28);
      ctx.fillStyle = '#0ea5e9';
      ctx.globalAlpha = 0.6;
      ctx.fillRect(-16, -18, 32, 12);
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(2, 10, 22, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#384654';
      ctx.beginPath();
      ctx.moveTo(-20, 8);
      ctx.lineTo(-10, -14);
      ctx.lineTo(12, -10);
      ctx.lineTo(22, 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#4e5f70';
      ctx.fillRect(-10, -10, 14, 8);
    }
    ctx.restore();
  }
}

/** Vẽ dấu chân người chơi và dấu chân lạ dài trên băng */
export function drawFootsteps(ctx: CanvasRenderingContext2D, marks: FootstepMark[]): void {
  for (const m of marks) {
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.rotate(m.angle);
    const alpha = Math.max(0, 1 - m.age / 14) * (m.strange ? 0.55 : 0.25);
    ctx.fillStyle = m.strange ? `rgba(10, 14, 22, ${alpha})` : `rgba(15, 23, 42, ${alpha})`;
    if (m.strange) {
      ctx.fillRect(-9, -4, 18, 8);
      ctx.fillRect(9, -6, 6, 3);
      ctx.fillRect(9, -1, 7, 2);
      ctx.fillRect(9, 3, 6, 3);
    } else {
      ctx.fillRect(-4, -2, 8, 4);
    }
    ctx.restore();
  }
}

/** Vẽ cây cối lớn dần theo mức khôi phục bầu khí quyển */
export function drawTrees(ctx: CanvasRenderingContext2D, trees: WorldTree[], atmosphere: number, time: number): void {
  for (const t of trees) {
    if (atmosphere < t.minAtmosphere - 6) continue;
    const growth = Math.max(0, Math.min(1, (atmosphere - (t.minAtmosphere - 6)) / 24));
    const sway = Math.sin(time * 1.4 + t.x * 0.02) * 2 * growth;

    ctx.save();
    ctx.translate(t.x, t.y);
    // Bóng đổ
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 10 + 10 * growth, 4 + 4 * growth, 0, 0, Math.PI * 2);
    ctx.fill();

    if (growth < 0.35) {
      // Mầm cây
      ctx.fillStyle = '#34d399';
      ctx.fillRect(-2, -10, 4, 12);
      ctx.fillRect(-6, -12, 5, 4);
      ctx.fillRect(2, -14, 5, 4);
    } else {
      // Thân cây pixel
      const h = 16 + growth * 28;
      ctx.fillStyle = '#4a3525';
      ctx.fillRect(-4, -h * 0.45, 8, h * 0.5);
      // Tán lá nhiều tầng
      const c1 = t.variant === 0 ? '#155e43' : t.variant === 1 ? '#1e6b4f' : '#245c3c';
      const c2 = t.variant === 0 ? '#228c64' : t.variant === 1 ? '#2da378' : '#358758';
      ctx.fillStyle = c1;
      ctx.beginPath();
      ctx.moveTo(-20 * growth + sway * 0.5, -h * 0.25);
      ctx.lineTo(sway, -h);
      ctx.lineTo(20 * growth + sway * 0.5, -h * 0.25);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = c2;
      ctx.beginPath();
      ctx.moveTo(-14 * growth + sway * 0.7, -h * 0.58);
      ctx.lineTo(sway, -h * 1.15);
      ctx.lineTo(14 * growth + sway * 0.7, -h * 0.58);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}

/** Vẽ các công trình với animation tự dựng, đèn, khói và dấu tay ma trong Nhà Kính */
export function drawStructure(
  ctx: CanvasRenderingContext2D,
  s: Structure,
  time: number,
  blackout: boolean,
  handprintVisible: boolean,
  lampFlicker: number
): void {
  ctx.save();
  ctx.translate(s.x, s.y);

  // Bệ chưa xây (hiển thị khung mờ để người chơi nhận biết vị trí)
  if (!s.built && s.buildProgress <= 0) {
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.strokeRect(-s.width * 0.5, -s.height * 0.35, s.width, s.height * 0.7);
    ctx.setLineDash([]);
    ctx.restore();
    return;
  }

  // Hiệu ứng dựng lên mượt mà
  const p = Math.min(1, s.built ? 1 : s.buildProgress);
  const scaleY = 0.25 + 0.75 * p;
  ctx.globalAlpha = 0.35 + 0.65 * p;

  // Bóng đổ dưới chân công trình
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath();
  ctx.ellipse(0, s.height * 0.25, s.width * 0.52, s.height * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.scale(1, scaleY);

  const isOn = s.active && !blackout && lampFlicker > 0.25;

  switch (s.kind) {
    case 'pod': {
      ctx.fillStyle = '#3c4a5c';
      ctx.fillRect(-52, -46, 104, 62);
      ctx.fillStyle = '#5a6b80';
      ctx.fillRect(-44, -56, 88, 14);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(-48, -36, 96, 8);
      // Cửa khoang
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-16, -20, 32, 36);
      ctx.fillStyle = isOn ? '#f59e0b' : '#475569';
      ctx.fillRect(-10, -14, 20, 8);
      // Cửa sổ bên
      ctx.fillStyle = isOn ? '#bae6fd' : '#0f172a';
      ctx.fillRect(-40, -18, 14, 12);
      ctx.fillRect(26, -18, 14, 12);
      break;
    }
    case 'oxygen': {
      ctx.fillStyle = '#334155';
      ctx.fillRect(-34, -36, 68, 52);
      // Hai bình oxy lớn
      ctx.fillStyle = '#475569';
      ctx.fillRect(-28, -50, 20, 50);
      ctx.fillRect(8, -50, 20, 50);
      ctx.fillStyle = isOn ? '#38bdf8' : '#1e293b';
      ctx.fillRect(-22, -40, 8, 28);
      ctx.fillRect(14, -40, 8, 28);
      // Cánh quạt quay
      ctx.save();
      ctx.translate(0, -18);
      ctx.rotate(isOn ? time * 5.2 : 0);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-10, -2, 20, 4);
      ctx.fillRect(-2, -10, 4, 20);
      ctx.restore();
      break;
    }
    case 'greenhouse': {
      // Khung vòm kính
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-62, -44, 124, 68);
      ctx.fillStyle = isOn ? 'rgba(52, 211, 153, 0.24)' : 'rgba(15, 23, 42, 0.72)';
      ctx.fillRect(-56, -38, 112, 56);
      // Các thanh khung nhôm
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 3;
      ctx.strokeRect(-56, -38, 112, 56);
      ctx.beginPath();
      ctx.moveTo(-18, -38);
      ctx.lineTo(-18, 18);
      ctx.moveTo(18, -38);
      ctx.lineTo(18, 18);
      ctx.stroke();
      // Đèn quang phổ ấm
      if (isOn) {
        ctx.fillStyle = 'rgba(250, 204, 21, 0.55)';
        ctx.fillRect(-46, -36, 92, 5);
      }
      // Dấu tay mờ sau vụ hù ở Nhà Kính ngày 4!
      if (handprintVisible) {
        ctx.fillStyle = 'rgba(226, 232, 240, 0.42)';
        ctx.fillRect(28, -22, 9, 10);
        ctx.fillRect(26, -28, 2, 6);
        ctx.fillRect(30, -30, 2, 8);
        ctx.fillRect(34, -29, 2, 7);
        ctx.fillRect(38, -27, 2, 5);
      }
      break;
    }
    case 'lamp': {
      ctx.fillStyle = '#334155';
      ctx.fillRect(-8, -58, 16, 70);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(-14, 4, 28, 10);
      ctx.fillStyle = s.broken ? '#ef4444' : isOn ? '#fde68a' : '#1e293b';
      ctx.fillRect(-10, -68, 20, 14);
      if (s.broken) {
        const spark = Math.sin(time * 22) > 0;
        ctx.fillStyle = spark ? '#fca5a5' : 'rgba(239, 68, 68, 0.45)';
        ctx.beginPath();
        ctx.arc(0, -61, spark ? 14 : 9, 0, Math.PI * 2);
        ctx.fill();
      } else if (isOn) {
        ctx.fillStyle = 'rgba(251, 191, 36, 0.35)';
        ctx.beginPath();
        ctx.arc(0, -61, 18, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'water': {
      ctx.fillStyle = '#2d3f54';
      ctx.fillRect(-32, -32, 64, 48);
      ctx.fillStyle = isOn ? '#0284c7' : '#1e293b';
      ctx.fillRect(-20, -24, 40, 26);
      ctx.fillStyle = 'rgba(186,230,253,0.45)';
      ctx.fillRect(-16, -20 + Math.sin(time * 3) * 3, 32, 4);
      break;
    }
    case 'solar': {
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(-46, -24, 92, 34);
      ctx.strokeStyle = '#93c5fd';
      ctx.lineWidth = 2;
      ctx.strokeRect(-46, -24, 92, 34);
      ctx.beginPath();
      ctx.moveTo(-15, -24);
      ctx.lineTo(-15, 10);
      ctx.moveTo(15, -24);
      ctx.lineTo(15, 10);
      ctx.moveTo(-46, -7);
      ctx.lineTo(46, -7);
      ctx.stroke();
      break;
    }
    case 'radio':
    case 'relay': {
      ctx.fillStyle = '#475569';
      ctx.fillRect(-6, -80, 12, 92);
      ctx.fillRect(-20, -52, 40, 6);
      ctx.fillRect(-14, -30, 28, 6);
      const blink = Math.sin(time * 4) > 0;
      ctx.fillStyle = s.broken ? '#ef4444' : isOn && blink ? '#f59e0b' : '#334155';
      ctx.beginPath();
      ctx.arc(0, -84, 6, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'shield': {
      ctx.fillStyle = '#334155';
      ctx.fillRect(-34, -34, 68, 52);
      ctx.fillStyle = isOn ? '#38bdf8' : '#1e293b';
      ctx.beginPath();
      ctx.arc(0, -24, 18, 0, Math.PI * 2);
      ctx.fill();
      if (isOn) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, -16, 46 + Math.sin(time * 3) * 4, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }
    case 'heater': {
      ctx.fillStyle = '#475569';
      ctx.fillRect(-32, -32, 64, 48);
      ctx.fillStyle = isOn ? '#fb923c' : '#1e293b';
      ctx.fillRect(-22, -22, 44, 24);
      break;
    }
    case 'seeder': {
      ctx.fillStyle = '#2d4a3e';
      ctx.fillRect(-32, -30, 64, 46);
      ctx.fillStyle = isOn ? '#4ade80' : '#1e293b';
      ctx.fillRect(-20, -22, 40, 14);
      break;
    }
    case 'scrubber': {
      ctx.fillStyle = '#334155';
      ctx.fillRect(-28, -64, 56, 80);
      ctx.fillStyle = isOn ? '#34d399' : '#475569';
      ctx.fillRect(-18, -50, 36, 12);
      ctx.fillRect(-18, -30, 36, 12);
      break;
    }
    case 'robot': {
      ctx.fillStyle = s.broken ? '#64748b' : '#e2e8f0';
      ctx.fillRect(-16, -24, 32, 24);
      ctx.fillStyle = s.broken ? '#ef4444' : '#38bdf8';
      ctx.fillRect(-8, -18, 16, 8);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-18, 0, 12, 8);
      ctx.fillRect(6, 0, 12, 8);
      break;
    }
    case 'housing': {
      ctx.fillStyle = '#475569';
      ctx.fillRect(-52, -44, 104, 62);
      ctx.fillStyle = '#334155';
      ctx.fillRect(-58, -54, 116, 16);
      ctx.fillStyle = isOn ? '#fde68a' : '#0f172a';
      ctx.fillRect(-40, -26, 20, 16);
      ctx.fillRect(-10, -26, 20, 16);
      ctx.fillRect(20, -26, 20, 16);
      break;
    }
    case 'dish': {
      ctx.fillStyle = '#334155';
      ctx.fillRect(-24, -22, 48, 38);
      ctx.save();
      ctx.translate(0, -32);
      ctx.rotate(-0.45 + Math.sin(time * 0.6) * 0.08);
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = s.broken ? '#ef4444' : '#38bdf8';
      ctx.fillRect(-3, -24, 6, 24);
      ctx.restore();
      break;
    }
    case 'altar': {
      ctx.fillStyle = '#1f2937';
      ctx.beginPath();
      ctx.arc(0, 0, 52, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isOn ? '#fbbf24' : '#38bdf8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 38 + Math.sin(time * 3) * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = isOn ? '#fbbf24' : '#0ea5e9';
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'pillar': {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-18, -68, 36, 80);
      ctx.fillStyle = isOn ? '#38bdf8' : '#334155';
      ctx.fillRect(-8, -56, 16, 54);
      if (isOn) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.4)';
        ctx.beginPath();
        ctx.arc(0, -68, 22 + Math.sin(time * 6) * 5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'crafting': {
      // Bàn Chế Tạo 3x3 riêng biệt phong cách pixel-art
      // Chân bàn kim loại/gỗ
      ctx.fillStyle = '#451a03';
      ctx.fillRect(-24, -14, 7, 26);
      ctx.fillRect(17, -14, 7, 26);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-18, -8, 36, 6);
      // Thân bàn
      ctx.fillStyle = '#92400e';
      ctx.fillRect(-28, -28, 56, 20);
      // Mặt bàn lưới 3x3 ấm áp
      ctx.fillStyle = '#b45309';
      ctx.fillRect(-28, -36, 56, 14);
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1.5;
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#d97706' : '#c2610c';
          ctx.fillRect(-18 + c * 12, -34 + r * 4, 11, 3.5);
          ctx.strokeRect(-18 + c * 12, -34 + r * 4, 11, 3.5);
        }
      }
      // Búa nhỏ & đèn bàn bên cạnh
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(-25, -40, 8, 5);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-22, -35, 3, 7);
      ctx.fillStyle = isOn ? '#fde68a' : '#475569';
      ctx.fillRect(19, -40, 6, 8);
      if (isOn) {
        const glow = 0.22 + Math.sin(time * 3.5) * 0.06;
        ctx.fillStyle = `rgba(251, 191, 36, ${glow})`;
        ctx.beginPath();
        ctx.arc(0, -24, 34, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
  }

  ctx.restore();
  ctx.globalAlpha = 1;
  ctx.restore();
}

/** Vẽ cây thức ăn trong Nhà Kính */
export function drawHarvestNodes(ctx: CanvasRenderingContext2D, nodes: HarvestNode[], greenhouseBuilt: boolean, time: number): void {
  if (!greenhouseBuilt) return;
  for (const n of nodes) {
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.fillStyle = '#4a3525';
    ctx.fillRect(-14, -6, 28, 12);
    if (n.ready) {
      const bob = Math.sin(time * 3.5 + n.x) * 2;
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(-8, -16 + bob, 16, 12);
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(-4, -12 + bob, 4, 0, Math.PI * 2);
      ctx.arc(5, -10 + bob, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const h = 4 + n.growth * 8;
      ctx.fillStyle = '#15803d';
      ctx.fillRect(-3, -h, 6, h);
    }
    ctx.restore();
  }
}

/** Vẽ vật phẩm thu thập: Nhật kí, Mảnh di vật, Tiếp tế, Phi hành đoàn */
export function drawCollectibles(ctx: CanvasRenderingContext2D, cols: Collectible[], time: number): void {
  for (const c of cols) {
    if (c.collected) continue;
    const bob = Math.sin(time * 3.2 + c.x * 0.05) * 4;
    ctx.save();
    ctx.translate(c.x, c.y + bob);

    if (c.kind === 'relic') {
      ctx.fillStyle = 'rgba(251, 191, 36, 0.22)';
      ctx.beginPath();
      ctx.arc(0, 0, 26 + Math.sin(time * 4) * 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(12, 0);
      ctx.lineTo(0, 16);
      ctx.lineTo(-12, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fffbeb';
      ctx.fillRect(-3, -8, 6, 6);
    } else if (c.kind === 'crew') {
      // Kỹ sư phi hành đoàn ngồi chờ cứu
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-10, -24, 20, 26);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(-8, -16, 16, 12);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-6, -24, 12, 8);
    } else if (c.kind === 'supply') {
      ctx.fillStyle = '#d97706';
      ctx.fillRect(-12, -10, 24, 20);
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(-3, -6, 6, 12);
      ctx.fillRect(-6, -3, 12, 6);
    } else {
      ctx.fillStyle = c.kind === 'sample' ? '#10b981' : '#38bdf8';
      ctx.fillRect(-8, -10, 16, 20);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(-5, -6, 10, 4);
      ctx.fillRect(-5, 0, 10, 4);
    }
    ctx.restore();
  }
}

/** Vẽ nhân vật Chỉ huy phi hành gia (pixel art mượt mà) */
export function drawPlayer(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dir: number,
  moving: boolean,
  time: number,
  invulnTimer: number
): void {
  if (invulnTimer > 0 && Math.floor(time * 16) % 2 === 0) return;

  ctx.save();
  ctx.translate(x, y);

  // Bóng đổ
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 16, 14, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  const step = moving ? Math.sin(time * 12) * 4 : 0;
  const bob = moving ? Math.abs(Math.sin(time * 12)) * -2 : Math.sin(time * 2.5) * -1;

  ctx.translate(0, bob);
  // Chân
  ctx.fillStyle = '#475569';
  ctx.fillRect(-8, 6 + step * 0.6, 6, 11);
  ctx.fillRect(2, 6 - step * 0.6, 6, 11);
  // Balo oxy
  const facingLeft = Math.cos(dir) < -0.25;
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(facingLeft ? 8 : -13, -12, 6, 18);
  // Thân áo phi hành gia
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(-10, -14, 20, 22);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(-10, -4, 20, 4);
  // Mũ bảo hiểm
  ctx.fillStyle = '#f1f5f9';
  ctx.beginPath();
  ctx.arc(0, -22, 12, 0, Math.PI * 2);
  ctx.fill();
  // Kính mũ phản chiếu ánh xanh lạnh
  ctx.fillStyle = '#0ea5e9';
  ctx.fillRect(facingLeft ? -9 : -3, -27, 11, 9);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillRect(facingLeft ? -7 : 0, -26, 4, 3);

  ctx.restore();
}

/** Vẽ 5 loại sinh vật cổ đại kinh dị */
export function drawCreature(ctx: CanvasRenderingContext2D, c: Creature, time: number): void {
  if (c.state === 'dormant' || c.state === 'vanished' || c.alpha <= 0.02) return;

  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.globalAlpha = c.alpha;

  const isFrenzy = c.state === 'frenzy';
  const wobble = Math.sin(time * (isFrenzy ? 28 : c.state === 'chase' ? 14 : 4) + c.animPhase) * (isFrenzy ? 5 : 3);
  const flicker = c.litAmount > 0.3 ? 0.8 + Math.sin(time * 28) * 0.2 : 1;
  ctx.globalAlpha *= flicker;

  // Quầng đỏ điên cuồng khi đèn tắt/hỏng ở giai đoạn 3
  if (isFrenzy) {
    const aura = 0.3 + Math.sin(time * 18 + c.animPhase) * 0.14;
    ctx.fillStyle = `rgba(239, 68, 68, ${aura})`;
    ctx.beginPath();
    ctx.arc(0, -24, 44 + Math.sin(time * 20) * 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3);
  }

  // Bóng nền
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.ellipse(0, 18, 22, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  if (c.type === 'stalker') {
    // Bóng đen cao gầy bất thường
    ctx.fillStyle = '#07090e';
    ctx.fillRect(-8, -58 + wobble * 0.5, 16, 68);
    ctx.fillRect(-16, -42, 6, 46 + wobble);
    ctx.fillRect(10, -42, 6, 46 - wobble);
    ctx.beginPath();
    ctx.ellipse(0, -66 + wobble * 0.5, 10, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    // Hai mắt trắng lạnh phát sáng (đỏ rực khi đuổi / nổi điên)
    ctx.fillStyle = isFrenzy || c.state === 'chase' ? '#ff2a3c' : '#f1f5f9';
    ctx.fillRect(-5, -70 + wobble * 0.5, isFrenzy ? 4 : 3, isFrenzy ? 5 : 4);
    ctx.fillRect(2, -68 + wobble * 0.5, isFrenzy ? 4 : 3, isFrenzy ? 5 : 4);
  } else if (c.type === 'crawler') {
    // Sinh vật bò nhiều mắt
    ctx.fillStyle = '#0d0912';
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    // Chân bò ngoe nguẩy
    ctx.strokeStyle = '#1f1628';
    ctx.lineWidth = 4;
    for (let i = -2; i <= 2; i++) {
      const legY = Math.sin(time * 16 + i * 1.4) * 5;
      ctx.beginPath();
      ctx.moveTo(i * 6, -4);
      ctx.lineTo(i * 12, -16 + legY);
      ctx.moveTo(i * 6, 4);
      ctx.lineTo(i * 12, 18 - legY);
      ctx.stroke();
    }
    // 5 mắt đỏ
    ctx.fillStyle = '#ff2a3c';
    [-10, -5, 0, 5, 10].forEach((ex, i) => {
      ctx.fillRect(ex - 1, -6 + (i % 2) * 4, 3, 3);
    });
  } else if (c.type === 'impostor') {
    // Giả dạng phi hành gia nhưng cổ nghiêng & mũ vỡ
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-10, -16, 20, 26);
    ctx.fillStyle = '#475569';
    ctx.fillRect(-8, 8, 6, 12);
    ctx.fillRect(2, 8, 6, 12);
    ctx.save();
    ctx.translate(0, -24);
    ctx.rotate(0.42 + Math.sin(time * 6) * 0.08);
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#050507';
    ctx.fillRect(-6, -5, 12, 9);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-4, -2, 3, 3);
    ctx.fillRect(2, -1, 3, 3);
    ctx.restore();
  } else if (c.type === 'behemoth') {
    // Quái khổng lồ
    ctx.fillStyle = '#090b10';
    ctx.beginPath();
    ctx.ellipse(0, -24 + wobble * 0.4, 34, 42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-38, -22, 12, 42 - wobble);
    ctx.fillRect(26, -22, 12, 42 + wobble);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-14, -44, 6, 6);
    ctx.fillRect(8, -42, 6, 6);
    ctx.fillRect(-2, -32, 4, 4);
  } else {
    // Kẻ quan sát trôi lơ lửng
    ctx.fillStyle = '#090d14';
    ctx.beginPath();
    ctx.moveTo(0, -64 + wobble);
    ctx.lineTo(18, -10 + wobble);
    ctx.lineTo(-18, -10 + wobble);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(0, -44 + wobble, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isFrenzy ? '#ff2a3c' : '#090d14';
    ctx.beginPath();
    ctx.arc(0, -44 + wobble, isFrenzy ? 3.5 : 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/** Vẽ đôi mắt đỏ rực của quái vật đang nổi điên nổi lên trên màn đêm tối đen */
export function drawFrenziedEyesOverlay(
  ctx: CanvasRenderingContext2D,
  creatures: Creature[],
  camX: number,
  camY: number,
  time: number
): void {
  for (const c of creatures) {
    if (c.state !== 'frenzy' || c.alpha <= 0.02) continue;
    const sx = c.x - camX;
    const sy = c.y - camY - (c.type === 'stalker' ? 66 : c.type === 'behemoth' ? 40 : c.type === 'observer' ? 42 : 12);
    const pulse = 0.78 + Math.sin(time * 22 + c.animPhase) * 0.22;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.fillStyle = `rgba(239, 68, 68, ${0.26 * pulse})`;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff2a3c';
    ctx.shadowColor = '#ef4444';
    ctx.shadowBlur = 14;
    if (c.type === 'crawler') {
      [-9, -4, 0, 4, 9].forEach((ex, i) => {
        ctx.fillRect(ex - 1.5, -2 + (i % 2) * 3, 3.5, 3.5);
      });
    } else if (c.type === 'behemoth') {
      ctx.fillRect(-11, -4, 6, 6);
      ctx.fillRect(5, -3, 6, 6);
      ctx.fillRect(-2, 5, 4, 4);
    } else {
      ctx.fillRect(-6, -2, 4, 4);
      ctx.fillRect(3, -1, 4, 4);
    }
    ctx.restore();
  }
}

/** Vẽ vòng sáng vàng đánh dấu mục tiêu hiện tại */
export function drawTargetRing(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, time: number, glitch: boolean): void {
  const pulse = Math.sin(time * 4) * 6;
  ctx.save();
  ctx.translate(x + (glitch ? (Math.random() - 0.5) * 14 : 0), y);
  ctx.strokeStyle = glitch ? 'rgba(239, 68, 68, 0.85)' : 'rgba(245, 158, 11, 0.9)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(0, 0, radius * 0.55 + pulse, radius * 0.34 + pulse * 0.5, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = glitch ? 'rgba(239, 68, 68, 0.14)' : 'rgba(245, 158, 11, 0.14)';
  ctx.fill();

  // Mũi tên vàng nhấp nhô phía trên vòng sáng
  const arrowY = -58 + Math.sin(time * 5.2) * 8;
  ctx.fillStyle = glitch ? '#ef4444' : '#fbbf24';
  ctx.beginPath();
  ctx.moveTo(0, arrowY + 18);
  ctx.lineTo(-12, arrowY);
  ctx.lineTo(12, arrowY);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Vẽ mũi tên vàng chỉ đường quanh nhân vật tới mục tiêu */
export function drawCompassArrow(
  ctx: CanvasRenderingContext2D,
  playerScreenX: number,
  playerScreenY: number,
  angle: number,
  distance: number,
  glitch: boolean,
  time: number
): void {
  if (distance < 95) return;
  if (glitch && Math.sin(time * 25) > 0.35) return;

  const r = 64;
  const ax = playerScreenX + Math.cos(angle) * r;
  const ay = playerScreenY + Math.sin(angle) * r;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(angle);
  ctx.fillStyle = glitch ? '#ef4444' : '#fbbf24';
  ctx.shadowColor = glitch ? '#ef4444' : '#f59e0b';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-8, -9);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-8, 9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Vẽ tàu di cư hạ cánh xuống căn cứ khi chiến thắng */
export function drawColonyShipLanding(ctx: CanvasRenderingContext2D, x: number, y: number, progress: number, time: number): void {
  const dropY = y - (1 - progress) * 420;
  ctx.save();
  ctx.translate(x, dropY);
  // Luồng phản lực
  if (progress < 0.98) {
    ctx.fillStyle = 'rgba(251, 191, 36, 0.72)';
    ctx.beginPath();
    ctx.moveTo(-26, 20);
    ctx.lineTo(0, 120 + Math.sin(time * 30) * 18);
    ctx.lineTo(26, 20);
    ctx.fill();
  }
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.moveTo(0, -110);
  ctx.lineTo(38, 20);
  ctx.lineTo(-38, 20);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(-10, -56, 20, 14);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(-26, -12, 52, 8);
  ctx.restore();
}

/** Vẽ hạt hiệu ứng: tuyết, mưa, tia lửa, bụi phóng xạ, khói, lá cây */
export function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]): void {
  for (const p of particles) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    if (p.kind === 'rain') {
      ctx.fillRect(p.x, p.y, 2, p.size * 3.5);
    } else {
      ctx.fillRect(p.x, p.y, p.size, p.size);
    }
  }
  ctx.globalAlpha = 1;
}

/** Vẽ lớp bóng tối ban đêm có đục lỗ vùng sáng quanh đèn căn cứ & tia đèn pin */
export function drawLightingOverlay(
  ctx: CanvasRenderingContext2D,
  lightCanvas: HTMLCanvasElement,
  w: number,
  h: number,
  camX: number,
  camY: number,
  darknessAlpha: number,
  structures: Structure[],
  playerX: number,
  playerY: number,
  flashAngle: number,
  blackout: boolean,
  lampFlicker: number,
  pitchBlack = false
): void {
  if (darknessAlpha <= 0.02) return;
  if (lightCanvas.width !== w || lightCanvas.height !== h) {
    lightCanvas.width = w;
    lightCanvas.height = h;
  }
  const lctx = lightCanvas.getContext('2d');
  if (!lctx) return;

  lctx.globalCompositeOperation = 'source-over';
  lctx.clearRect(0, 0, w, h);
  lctx.fillStyle = `rgba(3, 6, 12, ${darknessAlpha})`;
  lctx.fillRect(0, 0, w, h);

  lctx.globalCompositeOperation = 'destination-out';

  // Vùng sáng nhỏ quanh mũ phi hành gia
  const px = playerX - camX;
  const py = playerY - camY;
  const pRad = pitchBlack ? 68 : 125;
  const pGrad = lctx.createRadialGradient(px, py, 10, px, py, pRad);
  pGrad.addColorStop(0, pitchBlack ? 'rgba(0,0,0,0.78)' : 'rgba(0,0,0,0.95)');
  pGrad.addColorStop(1, 'rgba(0,0,0,0)');
  lctx.fillStyle = pGrad;
  lctx.beginPath();
  lctx.arc(px, py, pRad, 0, Math.PI * 2);
  lctx.fill();

  // Tia đèn pin cắt qua sương mù (thu hẹp yếu ớt khi tối đen giai đoạn 3)
  const coneLen = pitchBlack ? 165 : blackout ? 280 : 340;
  const spread = pitchBlack ? 0.3 : 0.44;
  const cGrad = lctx.createRadialGradient(px, py, 10, px, py, coneLen);
  cGrad.addColorStop(0, pitchBlack ? 'rgba(0,0,0,0.82)' : 'rgba(0,0,0,0.96)');
  cGrad.addColorStop(0.7, pitchBlack ? 'rgba(0,0,0,0.38)' : 'rgba(0,0,0,0.65)');
  cGrad.addColorStop(1, 'rgba(0,0,0,0)');
  lctx.fillStyle = cGrad;
  lctx.beginPath();
  lctx.moveTo(px, py);
  lctx.arc(px, py, coneLen, flashAngle - spread, flashAngle + spread);
  lctx.closePath();
  lctx.fill();

  // Vùng sáng từ các công trình & tháp đèn đang hoạt động
  if (!blackout && !pitchBlack && lampFlicker > 0.25) {
    for (const s of structures) {
      if (!s.built || !s.active || s.lightRadius <= 0) continue;
      const sx = s.x - camX;
      const sy = s.y - camY;
      const r = s.lightRadius * (0.85 + 0.15 * lampFlicker);
      if (sx + r < 0 || sx - r > w || sy + r < 0 || sy - r > h) continue;
      const grad = lctx.createRadialGradient(sx, sy, r * 0.15, sx, sy, r);
      grad.addColorStop(0, 'rgba(0,0,0,0.98)');
      grad.addColorStop(0.7, 'rgba(0,0,0,0.65)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = grad;
      lctx.beginPath();
      lctx.arc(sx, sy, r, 0, Math.PI * 2);
      lctx.fill();
    }
  }

  ctx.drawImage(lightCanvas, 0, 0);

  // Phủ quầng sáng vàng ấm nhẹ lên các tháp đèn
  if (!blackout && !pitchBlack && lampFlicker > 0.25) {
    for (const s of structures) {
      if (!s.built || !s.active || s.kind !== 'lamp') continue;
      const sx = s.x - camX;
      const sy = s.y - camY - 40;
      const warm = ctx.createRadialGradient(sx, sy, 4, sx, sy, 130);
      warm.addColorStop(0, 'rgba(251, 191, 36, 0.2)');
      warm.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = warm;
      ctx.beginPath();
      ctx.arc(sx, sy, 130, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Đèn báo đỏ nhấp nháy trên tháp đèn bị hỏng để dễ tìm trong bóng tối đặc
  for (const s of structures) {
    if (s.kind !== 'lamp' || !s.broken) continue;
    const sx = s.x - camX;
    const sy = s.y - camY - 58;
    const beacon = ctx.createRadialGradient(sx, sy, 2, sx, sy, 52);
    beacon.addColorStop(0, 'rgba(239, 68, 68, 0.65)');
    beacon.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = beacon;
    ctx.beginPath();
    ctx.arc(sx, sy, 52, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Vẽ các mỏ tài nguyên pixel art để người chơi khai thác và chế tạo */
export function drawResourceNodes(ctx: CanvasRenderingContext2D, nodes: ResourceNode[], time: number): void {
  for (const n of nodes) {
    if (n.amount <= 0) continue;
    ctx.save();
    ctx.translate(n.x, n.y);
    const pulse = 0.8 + Math.sin(time * 3 + n.x * 0.05) * 0.2;

    // Bóng đổ
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 10, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    if (n.material === 'scrap') {
      ctx.fillStyle = '#475569';
      ctx.fillRect(-13, -10, 26, 18);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-9, -14, 14, 10);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(-5, -12, 6, 4);
    } else if (n.material === 'ice') {
      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.moveTo(-12, 8);
      ctx.lineTo(-4, -18);
      ctx.lineTo(10, -8);
      ctx.lineTo(12, 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#bae6fd';
      ctx.beginPath();
      ctx.moveTo(-4, -18);
      ctx.lineTo(3, -4);
      ctx.lineTo(-8, 4);
      ctx.closePath();
      ctx.fill();
    } else if (n.material === 'biomass') {
      ctx.fillStyle = '#14532d';
      ctx.beginPath();
      ctx.arc(0, -2, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(-7, -11, 6, 6);
      ctx.fillRect(2, -9, 6, 6);
      ctx.fillRect(-2, -14, 5, 5);
    } else {
      // crystal phát sáng vàng
      ctx.fillStyle = `rgba(251, 191, 36, ${0.22 * pulse})`;
      ctx.beginPath();
      ctx.arc(0, -4, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.moveTo(0, -20);
      ctx.lineTo(11, -2);
      ctx.lineTo(5, 10);
      ctx.lineTo(-6, 10);
      ctx.lineTo(-11, -2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.moveTo(0, -20);
      ctx.lineTo(4, -3);
      ctx.lineTo(-5, -2);
      ctx.closePath();
      ctx.fill();
    }

    // Chấm nhỏ biểu thị số lần khai thác còn lại
    for (let i = 0; i < n.amount; i++) {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-((n.amount - 1) * 3) + i * 6 - 1.5, 14, 3, 3);
    }
    ctx.restore();
  }
}

/** Vẽ gói đồ ăn tự động nhặt khi người chơi đi lại gần */
export function drawFoodDrops(ctx: CanvasRenderingContext2D, drops: FoodDrop[], time: number): void {
  for (const d of drops) {
    if (d.collected) continue;
    const bob = Math.sin(time * 4 + d.bobPhase) * 3;
    ctx.save();
    ctx.translate(d.x, d.y + bob);

    ctx.fillStyle = 'rgba(74, 222, 128, 0.2)';
    ctx.beginPath();
    ctx.arc(0, 0, 16 + Math.sin(time * 5 + d.bobPhase) * 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#15803d';
    ctx.fillRect(-8, -7, 16, 14);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(-6, -5, 12, 10);
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** Vẽ nhiên liệu năng lượng (Than đá, Thùng dầu, Củi khô, Pin) phong cách pixel art */
export function drawFuelDrops(ctx: CanvasRenderingContext2D, drops: FuelDrop[], time: number): void {
  for (const f of drops) {
    if (f.collected) continue;
    const meta = FUEL_META[f.kind];
    const bob = Math.sin(time * 3.4 + f.bobPhase) * 2.5;
    ctx.save();
    ctx.translate(f.x, f.y + bob);

    // Hào quang nhẹ dễ nhận diện
    ctx.fillStyle = meta.glow;
    ctx.beginPath();
    ctx.arc(0, -2, 18 + Math.sin(time * 4.5 + f.bobPhase) * 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Bóng đổ
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath();
    ctx.ellipse(0, 11 - bob * 0.4, 12, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (f.kind === 'coal') {
      // Đống than đá đen kèm tia lửa than hồng
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.moveTo(-11, 8);
      ctx.lineTo(-9, -6);
      ctx.lineTo(-1, -12);
      ctx.lineTo(10, -5);
      ctx.lineTo(12, 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#334155';
      ctx.fillRect(-6, -7, 7, 6);
      ctx.fillRect(2, -3, 6, 5);
      // Điểm than hồng nhấp nháy
      if (Math.sin(time * 8 + f.bobPhase) > 0.1) {
        ctx.fillStyle = '#f97316';
        ctx.fillRect(-3, 1, 3, 3);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(4, -5, 2, 2);
      }
    } else if (f.kind === 'oil') {
      // Thùng dầu diesel đỏ cam có sọc cảnh báo vàng
      ctx.fillStyle = '#9a3412';
      ctx.fillRect(-9, -12, 18, 22);
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(-7, -10, 14, 18);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-9, -3, 18, 5);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-10, -13, 20, 3);
      ctx.fillRect(-10, 9, 20, 3);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-2, -11, 4, 2);
    } else if (f.kind === 'wood') {
      // Bó củi khô buộc dây
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-12, -1, 24, 8);
      ctx.fillRect(-10, -8, 20, 8);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(-11, 0, 20, 4);
      ctx.fillRect(-9, -7, 16, 4);
      ctx.fillStyle = '#fcd34d';
      ctx.fillRect(8, -7, 3, 6);
      ctx.fillRect(9, 0, 3, 6);
      // Dây buộc
      ctx.fillStyle = '#d6d3d1';
      ctx.fillRect(-2, -9, 3, 17);
    } else {
      // Pin năng lượng xanh dương phát sáng
      ctx.fillStyle = '#0369a1';
      ctx.fillRect(-8, -11, 16, 21);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-6, -8, 12, 15);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(-4, -14, 8, 3);
      // Tia sét trắng
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(0, -6, 3, 4);
      ctx.fillRect(-2, -2, 5, 3);
      ctx.fillRect(-2, 1, 3, 4);
    }

    // Nhãn ngắn gọn dưới chân nhiên liệu
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(2,6,23,0.75)';
    ctx.fillRect(-16, 13 - bob * 0.3, 32, 11);
    ctx.fillStyle = meta.color;
    ctx.fillText(meta.shortLabel, 0, 22 - bob * 0.3);

    ctx.restore();
  }
}

/** Vẽ chấm sáng nhỏ xuyên bóng tối chỉ vị trí nhiên liệu khi năng lượng thấp hoặc đèn tắt */
export function drawFuelBeaconsOverlay(
  ctx: CanvasRenderingContext2D,
  drops: FuelDrop[],
  camX: number,
  camY: number,
  time: number
): void {
  const pulse = 0.6 + Math.sin(time * 6) * 0.35;
  for (const f of drops) {
    if (f.collected) continue;
    const sx = f.x - camX;
    const sy = f.y - camY;
    if (sx < -40 || sy < -40 || sx > ctx.canvas.width + 40 || sy > ctx.canvas.height + 40) continue;
    const meta = FUEL_META[f.kind];
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.fillStyle = meta.color;
    ctx.beginPath();
    ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(sx, sy, 8 + Math.sin(time * 5 + f.bobPhase) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

/** Vẽ đài đá tím bí ẩn của chuỗi nhiệm vụ ẩn (phát sáng dịu để người khám phá tinh ý nhận ra) */
export function drawHiddenBeacon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  step: number,
  time: number
): void {
  const pulse = 0.55 + Math.sin(time * 3.4) * 0.3;
  const hover = Math.sin(time * 2.6) * 4;

  ctx.save();
  ctx.translate(x, y);

  // Vòng cổ ngữ tím mờ trên mặt đất
  ctx.globalAlpha = 0.25 + pulse * 0.28;
  ctx.strokeStyle = step === 2 ? '#e879f9' : '#a855f7';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 6, 30 + Math.sin(time * 2.2) * 3, 14, 0, 0, Math.PI * 2);
  ctx.stroke();

  if (step === 2) {
    ctx.strokeStyle = '#c084fc';
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.ellipse(0, 6, 44 + Math.cos(time * 2.8) * 3, 20, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Hào quang phát ra từ tinh thể
  const grad = ctx.createRadialGradient(0, -18 + hover, 4, 0, -18 + hover, 42);
  grad.addColorStop(0, step === 2 ? 'rgba(232,121,249,0.55)' : 'rgba(168,85,247,0.45)');
  grad.addColorStop(1, 'rgba(168,85,247,0)');
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, -18 + hover, 42, 0, Math.PI * 2);
  ctx.fill();

  // Chân đế đá tối pixel-art
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#1e1b2e';
  ctx.fillRect(-14, -4, 28, 12);
  ctx.fillStyle = '#312e47';
  ctx.fillRect(-10, -8, 20, 5);

  // Thân đài đá / khe nứt không gian
  if (step === 2) {
    // Khe nứt thẳng đứng xoáy tím-hồng
    ctx.fillStyle = '#3b0764';
    ctx.beginPath();
    ctx.ellipse(0, -24 + hover * 0.4, 15, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e879f9';
    ctx.beginPath();
    ctx.ellipse(0, -24 + hover * 0.4, 7 + Math.sin(time * 6) * 1.5, 21, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fdf4ff';
    ctx.beginPath();
    ctx.ellipse(0, -24 + hover * 0.4, 2.5, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Trụ tinh thể tím nổi lơ lửng
    ctx.fillStyle = '#2e1065';
    ctx.fillRect(-7, -36 + hover, 14, 28);
    ctx.fillStyle = '#a855f7';
    ctx.fillRect(-5, -34 + hover, 10, 22);
    ctx.fillStyle = '#f0abfc';
    ctx.fillRect(-2, -30 + hover, 4, 12);
    // Đỉnh nhọn
    ctx.fillStyle = '#c084fc';
    ctx.beginPath();
    ctx.moveTo(0, -45 + hover);
    ctx.lineTo(-7, -36 + hover);
    ctx.lineTo(7, -36 + hover);
    ctx.closePath();
    ctx.fill();
  }

  // Hạt bụi tím bay lên
  for (let i = 0; i < 4; i++) {
    const a = time * 1.8 + i * 1.57;
    const py = -12 - ((time * 18 + i * 12) % 34);
    const px = Math.cos(a) * 14;
    ctx.fillStyle = i % 2 === 0 ? '#f0abfc' : '#a855f7';
    ctx.globalAlpha = 0.55;
    ctx.fillRect(px - 1.5, py, 3, 3);
  }

  ctx.restore();
}

/** Vẽ tờ giấy gợi ý cũ tại căn cứ trong 2 ngày đầu (nhấn vào hoặc ấn Hành động để đọc) */
export function drawClueNote(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  highlighted: boolean
): void {
  const bob = Math.sin(time * 3.1) * 1.8;
  const pulse = 0.55 + Math.sin(time * 4.2) * 0.35;

  ctx.save();
  ctx.translate(x, y);

  // Vầng sáng mềm dưới tờ giấy để dễ nhận ra tại căn cứ
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, highlighted ? 34 : 26);
  glow.addColorStop(0, `rgba(253, 230, 138, ${0.42 * pulse})`);
  glow.addColorStop(1, 'rgba(253, 230, 138, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, highlighted ? 34 : 26, 0, Math.PI * 2);
  ctx.fill();

  // Bóng đổ nhỏ
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(0, 8, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Thân tờ giấy gấp góc pixel-art
  ctx.translate(0, bob);
  ctx.rotate(-0.14);
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(-10, -12, 20, 24);
  ctx.fillStyle = '#fde68a';
  ctx.fillRect(4, -12, 6, 6);
  ctx.fillStyle = '#d97706';
  ctx.fillRect(4, -6, 6, 1);
  ctx.fillRect(3, -12, 1, 7);
  // Nét chữ mực cũ
  ctx.fillStyle = '#78350f';
  ctx.fillRect(-7, -7, 9, 2);
  ctx.fillRect(-7, -2, 13, 2);
  ctx.fillRect(-7, 3, 11, 2);
  ctx.fillRect(-7, 8, 7, 2);

  // Dấu chấm nhỏ báo hiệu có thể bấm xem
  ctx.rotate(0.14);
  ctx.fillStyle = highlighted ? '#f0abfc' : '#fbbf24';
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.arc(0, -19 - Math.abs(Math.sin(time * 3.5)) * 3, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/** Vẽ con rồng nhỏ hiền lành nằm nghỉ trong vùng yên tĩnh không có quái vật */
export function drawBabyDragon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  shardsReady: boolean
): void {
  const breathe = Math.sin(time * 2.4) * 2.2;
  const wingFlap = Math.sin(time * (shardsReady ? 5.2 : 2.8)) * (shardsReady ? 6 : 3);
  const tailWag = Math.sin(time * 3.1) * 5;

  ctx.save();
  ctx.translate(x, y);

  // Vòng cỏ & đá rêu yên bình nơi không có quái vật
  const nestGlow = ctx.createRadialGradient(0, 0, 8, 0, 0, 120);
  nestGlow.addColorStop(0, shardsReady ? 'rgba(232,121,249,0.28)' : 'rgba(125,211,252,0.18)');
  nestGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = nestGlow;
  ctx.beginPath();
  ctx.arc(0, 0, 120, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(20, 83, 45, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 10, 62, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(34, 197, 94, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 8, 42, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Bóng đổ dưới chân rồng
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 24, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Đuôi vẩy chậm phía sau
  ctx.fillStyle = '#6d28d9';
  ctx.beginPath();
  ctx.moveTo(14, 4);
  ctx.quadraticCurveTo(32, 8 + tailWag, 40, -4 + tailWag);
  ctx.quadraticCurveTo(30, -2 + tailWag * 0.6, 16, -2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e879f9';
  ctx.fillRect(37, -7 + tailWag, 5, 5);

  // Đôi cánh nhỏ phía sau
  ctx.fillStyle = '#a855f7';
  ctx.beginPath();
  ctx.moveTo(-6, -10 + breathe);
  ctx.lineTo(-26, -24 + wingFlap + breathe);
  ctx.lineTo(-20, -6 + breathe);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(6, -10 + breathe);
  ctx.lineTo(26, -24 - wingFlap + breathe);
  ctx.lineTo(20, -6 + breathe);
  ctx.closePath();
  ctx.fill();

  // Thân rồng nhỏ bầu bĩnh
  ctx.fillStyle = '#4c1d95';
  ctx.beginPath();
  ctx.ellipse(0, 0 + breathe, 18, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  // Bụng sáng màu ngọc
  ctx.fillStyle = '#f0abfc';
  ctx.beginPath();
  ctx.ellipse(-2, 4 + breathe, 10, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Chân nhỏ
  ctx.fillStyle = '#3b0764';
  ctx.fillRect(-13, 9, 7, 7);
  ctx.fillRect(4, 9, 7, 7);

  // Đầu rồng nhỏ dễ thương
  ctx.fillStyle = '#5b21b6';
  ctx.beginPath();
  ctx.ellipse(-10, -16 + breathe, 14, 11, -0.1, 0, Math.PI * 2);
  ctx.fill();
  // Mõm
  ctx.fillStyle = '#6d28d9';
  ctx.beginPath();
  ctx.ellipse(-22, -13 + breathe, 7, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Sừng bé xíu
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.moveTo(-8, -24 + breathe);
  ctx.lineTo(-4, -33 + breathe);
  ctx.lineTo(-1, -24 + breathe);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-16, -24 + breathe);
  ctx.lineTo(-14, -31 + breathe);
  ctx.lineTo(-11, -24 + breathe);
  ctx.closePath();
  ctx.fill();

  // Mắt long lanh sáng dịu
  ctx.fillStyle = shardsReady ? '#f5d0fe' : '#e0f2fe';
  ctx.beginPath();
  ctx.arc(-15, -18 + breathe, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1e1b4b';
  ctx.beginPath();
  ctx.arc(-16, -18 + breathe, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-17.5, -20.5 + breathe, 1.8, 1.8);

  // Nếu người chơi đã có đủ 3 mảnh tím -> hiện 3 chấm tím nhỏ xoay quanh báo hiệu cho ăn!
  if (shardsReady) {
    for (let i = 0; i < 3; i++) {
      const a = time * 2.5 + i * ((Math.PI * 2) / 3);
      ctx.fillStyle = '#f0abfc';
      ctx.shadowColor = '#e879f9';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 30, -14 + Math.sin(a) * 14, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  }

  ctx.restore();
}


