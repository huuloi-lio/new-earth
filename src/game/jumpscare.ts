/**
 * Bộ vẽ khuôn mặt kinh dị Jumpscare chiếm gần toàn màn hình (0.7 - 1.0 giây)
 * Chớp đen/trắng, méo mó, mắt phát sáng, miệng há rộng bất thường, nhiễu sóng VHS
 */

import type { CreatureType } from './types';

export function drawJumpscare(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  creature: CreatureType,
  phase: number // 0 -> 1
): void {
  const cx = w * 0.5;
  const cy = h * 0.48;
  const scale = Math.min(w, h) * (0.44 + phase * 0.28);

  // Nền chớp đen/trắng/đỏ thẫm
  const flash = Math.sin(phase * 48);
  if (flash > 0.72) {
    ctx.fillStyle = '#e5e7eb';
  } else if (flash < -0.78) {
    ctx.fillStyle = '#2a0408';
  } else {
    ctx.fillStyle = '#050507';
  }
  ctx.fillRect(0, 0, w, h);

  // Độ giật khung hình
  const jitterX = (Math.random() - 0.5) * 46;
  const jitterY = (Math.random() - 0.5) * 34;

  ctx.save();
  ctx.translate(cx + jitterX, cy + jitterY);
  ctx.rotate((Math.random() - 0.5) * 0.14);

  // Hộp sọ/khuôn mặt méo mó theo loại sinh vật
  ctx.fillStyle = flash > 0.72 ? '#0b0b0f' : '#16161c';
  ctx.beginPath();
  if (creature === 'crawler') {
    ctx.ellipse(0, 0, scale * 0.85, scale * 0.68, 0, 0, Math.PI * 2);
  } else if (creature === 'behemoth') {
    ctx.ellipse(0, 0, scale * 0.96, scale * 0.9, 0, 0, Math.PI * 2);
  } else if (creature === 'impostor') {
    // Mũ phi hành gia vỡ kính!
    ctx.ellipse(0, -scale * 0.05, scale * 0.68, scale * 0.82, 0, 0, Math.PI * 2);
  } else {
    ctx.ellipse(0, -scale * 0.04, scale * 0.58, scale * 0.98, 0, 0, Math.PI * 2);
  }
  ctx.fill();

  // Đường nứt/viền mặt phát sáng lạnh
  ctx.strokeStyle = creature === 'impostor' ? '#f59e0b' : '#cbd5e1';
  ctx.lineWidth = Math.max(2, scale * 0.025);
  ctx.globalAlpha = 0.55;
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Vết nứt kính mũ phi hành gia nếu là kẻ giả dạng
  if (creature === 'impostor') {
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-scale * 0.25, -scale * 0.55);
    ctx.lineTo(scale * 0.05, -scale * 0.1);
    ctx.lineTo(-scale * 0.35, scale * 0.2);
    ctx.moveTo(scale * 0.05, -scale * 0.1);
    ctx.lineTo(scale * 0.38, scale * 0.05);
    ctx.stroke();
  }

  // Miệng mở rộng bất thường
  const mouthOpen = 0.34 + Math.abs(Math.sin(phase * 30)) * 0.28;
  ctx.fillStyle = '#020203';
  ctx.beginPath();
  ctx.ellipse(
    (Math.random() - 0.5) * 10,
    scale * 0.28,
    scale * 0.36,
    scale * mouthOpen,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  // Răng sắc nhọn lởm chởm
  ctx.fillStyle = flash > 0.7 ? '#ff1e42' : '#d6d3d1';
  const teethCount = 11;
  for (let i = 0; i < teethCount; i++) {
    const t = (i / (teethCount - 1)) * 2 - 1;
    const tx = t * scale * 0.31;
    const tyTop = scale * (0.28 - mouthOpen * 0.85);
    const tyBot = scale * (0.28 + mouthOpen * 0.85);
    const th = scale * (0.1 + (i % 2) * 0.05);
    ctx.beginPath();
    ctx.moveTo(tx - scale * 0.025, tyTop);
    ctx.lineTo(tx, tyTop + th);
    ctx.lineTo(tx + scale * 0.025, tyTop);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(tx - scale * 0.022, tyBot);
    ctx.lineTo(tx, tyBot - th * 0.85);
    ctx.lineTo(tx + scale * 0.022, tyBot);
    ctx.fill();
  }

  // Mắt phát sáng bất đối xứng
  const drawEye = (ex: number, ey: number, rx: number, ry: number, color: string) => {
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 32;
    ctx.beginPath();
    ctx.ellipse(ex, ey, rx, ry, (Math.random() - 0.5) * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#050507';
    ctx.beginPath();
    ctx.arc(ex + (Math.random() - 0.5) * rx * 0.4, ey, Math.min(rx, ry) * 0.26, 0, Math.PI * 2);
    ctx.fill();
  };

  if (creature === 'crawler') {
    // Rất nhiều mắt đỏ nhỏ rợn người
    const eyes = [
      [-0.45, -0.22, 0.11], [-0.2, -0.34, 0.09], [0, -0.24, 0.13],
      [0.24, -0.32, 0.08], [0.46, -0.18, 0.11], [-0.32, -0.05, 0.07], [0.33, -0.04, 0.07],
    ];
    eyes.forEach(([ox, oy, r]) => drawEye(ox * scale, oy * scale, r * scale, r * scale * 0.85, '#ff2a3c'));
  } else if (creature === 'observer') {
    drawEye(-scale * 0.26, -scale * 0.22, scale * 0.14, scale * 0.2, '#f8fafc');
    drawEye(scale * 0.26, -scale * 0.18, scale * 0.18, scale * 0.12, '#f8fafc');
    drawEye(0, -scale * 0.52, scale * 0.1, scale * 0.1, '#ef4444');
  } else {
    drawEye(-scale * 0.22, -scale * 0.18, scale * 0.12, scale * 0.19, '#f1f5f9');
    drawEye(scale * 0.24, -scale * 0.26, scale * 0.16, scale * 0.13, '#ff3344');
  }

  ctx.restore();

  // Sọc nhiễu sóng VHS ngang
  for (let i = 0; i < 24; i++) {
    const sy = Math.random() * h;
    const sh = 2 + Math.random() * 14;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(220,38,38,0.28)';
    ctx.fillRect(0, sy, w, sh);
  }
}
