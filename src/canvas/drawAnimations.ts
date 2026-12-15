import type { AnimType, L1HotspotId, Locale } from '../types/skating';

interface DrawSkateOpts {
  lifted?: boolean;
  highlight?: boolean;
  brake?: boolean;
}

function drawTopSkate(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angleRad: number,
  label: string,
  opts: DrawSkateOpts = {}
) {
  const { lifted = false, highlight = false, brake = false } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angleRad);
  if (lifted) {
    ctx.scale(1.08, 1.08);
    ctx.shadowColor = 'rgba(15, 23, 42, 0.22)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 8;
  }
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.lineTo(0, 26);
  ctx.stroke();

  if (brake) {
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.roundRect(-5, 22, 10, 7, 2);
    ctx.fill();
  }

  ctx.fillStyle = highlight ? '#0891b2' : '#1e293b';
  ctx.strokeStyle = highlight ? '#22d3ee' : '#475569';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-11, -22, 22, 44, [10, 10, 8, 8]);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#22d3ee';
  ctx.beginPath();
  ctx.arc(0, -14, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, 4);
  ctx.restore();
}

function drawCOG(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, 10, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(249, 115, 22, 0.25)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#f97316';
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function drawGrid(ctx: CanvasRenderingContext2D, w: number, h: number, offsetY = 0) {
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  const step = 32;
  for (let x = 0; x < w; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  const startY = offsetY % step;
  for (let y = startY; y < h; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
}

function drawArrow(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color = '#06b6d4'
) {
  const head = 8;
  const angle = Math.atan2(y2 - y1, x2 - x1);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - head * Math.cos(angle - Math.PI / 6), y2 - head * Math.sin(angle - Math.PI / 6));
  ctx.lineTo(x2 - head * Math.cos(angle + Math.PI / 6), y2 - head * Math.sin(angle + Math.PI / 6));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawGround(
  ctx: CanvasRenderingContext2D,
  w: number,
  groundY: number,
  isGrass = false
) {
  ctx.fillStyle = isGrass ? '#dcfce7' : '#f1f5f9';
  ctx.fillRect(0, groundY, w, 80);
  ctx.strokeStyle = isGrass ? '#22c55e' : '#94a3b8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  ctx.lineTo(w, groundY);
  ctx.stroke();
}

export interface RenderFrameParams {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  type: AnimType;
  animTime: number;
  l1ActiveHotspot: L1HotspotId;
  lockedStepIdx?: number | null;
  locale?: Locale;
}

export function renderAnimationFrame({
  ctx,
  w,
  h,
  type,
  animTime,
  l1ActiveHotspot,
  lockedStepIdx,
  locale: _locale = 'en',
}: RenderFrameParams): string {
  const cx = w / 2;
  const cy = h / 2;
  let phaseText: string;

  ctx.clearRect(0, 0, w, h);

  // ========== 第 1 课 · 模块 1：骑士起立法 (侧面) ==========
  if (type === 'l1_knight') {
    const groundY = h * 0.78;
    drawGrid(ctx, w, h);
    drawGround(ctx, w, groundY, true);
    const t = lockedStepIdx != null ? lockedStepIdx + 0.5 : (animTime * 0.35) % 4;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    let hipX: number,
      hipY: number,
      shX: number,
      shY: number,
      headX: number,
      headY: number,
      handX: number,
      handY: number,
      lKneeX: number,
      lKneeY: number,
      rFootX: number,
      rKneeX: number,
      rKneeY: number;

    if (t < 1) {
      hipX = cx - 22;
      hipY = groundY - 38;
      shX = cx + 16;
      shY = groundY - 46;
      headX = shX + 14;
      headY = shY - 12;
      handX = cx + 32;
      handY = groundY - 4;
      lKneeX = cx - 18;
      lKneeY = groundY - 6;
      rKneeX = cx - 10;
      rKneeY = groundY - 6;
      rFootX = cx - 42;
      phaseText = '步骤 1/4：双膝跪在草地，双手撑地';
    } else if (t < 2) {
      hipX = cx - 16;
      hipY = groundY - 46;
      shX = cx + 4;
      shY = groundY - 76;
      headX = shX + 8;
      headY = shY - 16;
      handX = cx + 22;
      handY = groundY - 36;
      lKneeX = cx - 16;
      lKneeY = groundY - 6;
      rKneeX = cx + 22;
      rKneeY = groundY - 36;
      rFootX = cx + 26;
      phaseText = '步骤 2/4：抬右脚踩实草地，呈单膝跪地';
    } else if (t < 3) {
      hipX = cx - 6;
      hipY = groundY - 62;
      shX = cx + 18;
      shY = groundY - 90;
      headX = shX + 10;
      headY = shY - 14;
      handX = cx + 24;
      handY = groundY - 46;
      lKneeX = cx - 18;
      lKneeY = groundY - 24;
      rKneeX = cx + 24;
      rKneeY = groundY - 44;
      rFootX = cx + 24;
      drawArrow(ctx, hipX + 10, hipY - 10, hipX + 32, hipY - 26, '#06b6d4');
      phaseText = '步骤 3/4：双手扶右大腿，重心前压借力起身';
    } else {
      hipX = cx - 12;
      hipY = groundY - 74;
      shX = cx + 6;
      shY = groundY - 112;
      headX = shX + 4;
      headY = shY - 16;
      handX = shX + 34;
      handY = shY + 8;
      lKneeX = cx + 12;
      lKneeY = groundY - 40;
      rKneeX = cx + 16;
      rKneeY = groundY - 40;
      rFootX = cx + 4;
      phaseText = '步骤 4/4：收起左脚，立刻保持屈膝 V 字低重心！';
    }

    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(lKneeX, lKneeY);
    ctx.lineTo(t >= 3 ? cx - 4 : lKneeX - 24, groundY - 6);
    ctx.stroke();

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(rKneeX, rKneeY);
    ctx.lineTo(rFootX, groundY - 6);
    ctx.stroke();

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(shX, shY);
    ctx.stroke();

    ctx.strokeStyle = '#0891b2';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(shX, shY + 4);
    ctx.lineTo(handX, handY);
    ctx.stroke();

    ctx.fillStyle = '#4f46e5';
    ctx.beginPath();
    ctx.arc(headX, headY, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(lKneeX, lKneeY, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(rKneeX, rKneeY, 4.5, 0, Math.PI * 2);
    ctx.fill();
    drawCOG(ctx, (hipX + shX) / 2, (hipY + shY) / 2 + 8);
  }

  // ========== 第 1 课 · 模块 2：黄金站姿与 4 点自检 ==========
  else if (type === 'l1_posture') {
    const groundY = h * 0.78;
    drawGrid(ctx, w, h);
    drawGround(ctx, w, groundY, true);
    const spot = l1ActiveHotspot;

    const lx = w * 0.28;
    drawTopSkate(ctx, lx - 18, cy - 4, -0.48, 'L', { highlight: spot === 'feet' });
    drawTopSkate(ctx, lx + 18, cy - 4, 0.48, 'R', { highlight: spot === 'feet', brake: true });
    if (spot === 'feet') {
      ctx.strokeStyle = '#06b6d4';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(lx, cy + 16, 28, -Math.PI * 0.72, -Math.PI * 0.28);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.fillStyle = spot === 'feet' ? '#0891b2' : '#475569';
    ctx.font = 'bold 12px Noto Sans SC, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('① 脚部：外八字 45°-60°', lx, groundY - 12);

    const rx = w * 0.7;
    const hipX = rx - 16,
      hipY = groundY - 68;
    const kneeX = rx + 16,
      kneeY = groundY - 36;
    const shX = rx + 4,
      shY = groundY - 108;
    const headX = shX + 6,
      headY = shY - 16;

    if (spot === 'knees') {
      ctx.strokeStyle = '#06b6d4';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(kneeX, kneeY - 10);
      ctx.lineTo(kneeX, groundY);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (spot === 'hands') {
      ctx.strokeStyle = '#06b6d4';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(headX + 12, headY);
      ctx.lineTo(w - 16, headY);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.lineCap = 'round';
    ctx.strokeStyle = spot === 'knees' ? '#0891b2' : '#0f172a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(rx - 2, groundY - 10);
    ctx.lineTo(kneeX, kneeY);
    ctx.lineTo(hipX, hipY);
    ctx.stroke();

    ctx.strokeStyle = spot === 'torso' ? '#0891b2' : '#1e293b';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(shX, shY);
    ctx.stroke();

    ctx.strokeStyle = spot === 'hands' ? '#0891b2' : '#475569';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(shX, shY + 6);
    ctx.lineTo(shX + 38, shY + 12);
    ctx.stroke();

    ctx.fillStyle = spot === 'hands' ? '#06b6d4' : '#4f46e5';
    ctx.beginPath();
    ctx.arc(headX, headY, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#334155';
    for (let i = -14; i <= 14; i += 9) {
      ctx.beginPath();
      ctx.arc(rx + i, groundY - 4, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }
    drawCOG(ctx, rx - 2, hipY + 12);

    const labels: Record<L1HotspotId, string> = {
      feet: '① 脚跟靠拢外八字，锁死轮子不乱溜',
      knees: '② 膝盖明显前顶，低头看刚好挡住鞋尖',
      torso: '③ 上身微前倾、背部挺直，重心压脚掌前中',
      hands: '④ 双手自然前平举，眼睛平视前方 3–5 米',
    };
    phaseText = labels[spot] || labels.knees;
  }

  // ========== 第 1 课 · 模块 3：主动安全摔倒 (侧面) ==========
  else if (type === 'l1_fall') {
    const groundY = h * 0.78;
    drawGrid(ctx, w, h);
    drawGround(ctx, w, groundY, true);
    const t = lockedStepIdx != null ? lockedStepIdx + 0.5 : (animTime * 0.42) % 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    let hipX: number,
      hipY: number,
      kneeX: number,
      kneeY: number,
      shX: number,
      shY: number,
      headX: number,
      headY: number,
      handX: number,
      handY: number;

    if (t < 1) {
      hipX = cx - 34;
      hipY = groundY - 54;
      kneeX = cx - 4;
      kneeY = groundY - 32;
      shX = cx - 16;
      shY = groundY - 88;
      headX = shX + 6;
      headY = shY - 14;
      handX = shX + 32;
      handY = shY + 16;
      drawArrow(ctx, hipX, hipY - 22, hipX, hipY + 6, '#f43f5e');
      phaseText = '1/4 遇失衡：第一反应立刻往下蹲！';
    } else if (t < 2) {
      hipX = cx - 22;
      hipY = groundY - 34;
      kneeX = cx + 2;
      kneeY = groundY - 6;
      shX = cx + 10;
      shY = groundY - 52;
      headX = shX + 12;
      headY = shY - 12;
      handX = cx + 38;
      handY = groundY - 22;
      phaseText = '2/4 向前倾倒：护膝先接触草地缓冲';
    } else if (t < 3) {
      const slide = (t - 2) * 24;
      hipX = cx - 16 + slide;
      hipY = groundY - 28;
      kneeX = cx + 6 + slide;
      kneeY = groundY - 6;
      shX = cx + 22 + slide;
      shY = groundY - 34;
      headX = shX + 14;
      headY = shY - 10;
      handX = cx + 52 + slide;
      handY = groundY - 4;
      drawArrow(ctx, handX, groundY - 14, handX + 22, groundY - 14, '#06b6d4');
      phaseText = '3/4 手臂微弯：护腕塑料板轻拍向前滑出卸力';
    } else {
      hipX = cx - 6;
      hipY = groundY - 48;
      kneeX = cx + 24;
      kneeY = groundY - 36;
      shX = cx + 14;
      shY = groundY - 78;
      headX = shX + 8;
      headY = shY - 14;
      handX = cx + 24;
      handY = groundY - 38;
      phaseText = '4/4 完美卸力：顺势衔接“骑士起立法”起身';
    }

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(t < 1 ? cx - 20 : cx - 32, groundY - 6);
    ctx.lineTo(kneeX, kneeY);
    ctx.lineTo(hipX, hipY);
    ctx.lineTo(shX, shY);
    ctx.stroke();

    ctx.strokeStyle = '#0891b2';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(shX, shY + 4);
    ctx.lineTo((shX + handX) / 2, (shY + handY) / 2 + 6);
    ctx.lineTo(handX, handY);
    ctx.stroke();

    ctx.fillStyle = '#4f46e5';
    ctx.beginPath();
    ctx.arc(headX, headY, 10.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(kneeX, kneeY, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.arc(handX, handY, 5, 0, Math.PI * 2);
    ctx.fill();
    drawCOG(ctx, (hipX + shX) / 2, (hipY + shY) / 2 + 6);
  }

  // ========== 第 1 课 · 模块 4：原地重心转移与微抬脚 (正面) ==========
  else if (type === 'l1_weight_shift') {
    const groundY = h * 0.78;
    drawGrid(ctx, w, h);
    drawGround(ctx, w, groundY, true);
    const t =
      lockedStepIdx === 0
        ? 0.1
        : lockedStepIdx === 1
          ? 0.5
          : lockedStepIdx === 2
            ? 1.5
            : (animTime * 0.55) % 2;
    const isLeftSupport = t < 1;
    const sub = t % 1;
    const lift = sub > 0.2 && sub < 0.85 ? 16 : 0;
    const shiftX = isLeftSupport ? -26 : 26;

    const lFootX = cx - 28,
      rFootX = cx + 28;
    const lFootY = groundY - 6 - (isLeftSupport ? 0 : lift);
    const rFootY = groundY - 6 - (isLeftSupport ? lift : 0);
    const hipX = cx + shiftX,
      hipY = groundY - 68;
    const shX = cx + shiftX,
      shY = groundY - 114;

    ctx.lineCap = 'round';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(hipX - 10, hipY);
    ctx.lineTo(lFootX, lFootY);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(hipX + 10, hipY);
    ctx.lineTo(rFootX, rFootY);
    ctx.stroke();

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(shX, shY);
    ctx.stroke();

    ctx.strokeStyle = '#0891b2';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(shX - 32, shY + 14);
    ctx.lineTo(shX, shY + 6);
    ctx.lineTo(shX + 32, shY + 14);
    ctx.stroke();

    ctx.fillStyle = '#4f46e5';
    ctx.beginPath();
    ctx.arc(shX, shY - 15, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isLeftSupport ? '#0891b2' : '#334155';
    ctx.fillRect(lFootX - 8, lFootY - 6, 16, 10);
    ctx.fillStyle = !isLeftSupport ? '#0891b2' : '#334155';
    ctx.fillRect(rFootX - 8, rFootY - 6, 16, 10);

    if (lift > 0) {
      const tx = isLeftSupport ? rFootX : lFootX;
      ctx.fillStyle = '#0891b2';
      ctx.font = 'bold 11px Noto Sans SC, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('抬离 2-3cm', tx, groundY - 30);
    }
    drawCOG(ctx, hipX, hipY - 8);
    phaseText = isLeftSupport
      ? lift > 0
        ? '重心稳压左脚 · 右脚垂直微抬停 1 秒'
        : '重心移向左脚...'
      : lift > 0
        ? '重心稳压右脚 · 左脚垂直微抬停 1 秒'
        : '重心移向右脚...';
  }

  // ========== 第 1 课 · 模块 5：草地企鹅踏步与急停蹲 ==========
  else if (type === 'l1_penguin_squat') {
    const t =
      lockedStepIdx === 0
        ? (animTime * 0.65) % 2
        : lockedStepIdx === 1
          ? 3.5
          : (animTime * 0.65) % 4;
    drawGrid(ctx, w, h, t < 3 ? animTime * 24 : 0);
    const isSquat = t >= 3;
    let ly = cy + 8,
      ry = cy + 8,
      cogX = cx;

    if (!isSquat) {
      const stepIdx = Math.floor(t);
      const u = t - stepIdx;
      if (stepIdx % 2 === 0) {
        ly = cy + 8 - Math.sin(u * Math.PI) * 22;
        cogX = cx + 20;
        phaseText = `第 ${stepIdx + 1} 步：外八字左脚小步前迈`;
      } else {
        ry = cy + 8 - Math.sin(u * Math.PI) * 22;
        cogX = cx - 20;
        phaseText = `第 ${stepIdx + 1} 步：外八字右脚小步前迈`;
      }
    } else {
      ctx.fillStyle = 'rgba(244, 63, 94, 0.12)';
      ctx.beginPath();
      ctx.arc(cx, cy + 4, 58, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e11d48';
      ctx.font = 'bold 14px Noto Sans SC, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('急停！双手扶膝快速下蹲', cx, 34);
      phaseText = '急停救场：双手扶膝迅速下蹲定住！';
    }
    drawTopSkate(ctx, cx - 24, ly, -0.45, 'L', { highlight: isSquat });
    drawTopSkate(ctx, cx + 24, ry, 0.45, 'R', { highlight: isSquat, brake: true });
    drawCOG(ctx, cogX, cy + 4);
  }

  // ========== 第 2 课：企鹅步 ==========
  else if (type === 'penguin') {
    if (lockedStepIdx != null) {
      drawGrid(ctx, w, h, 0);
      if (lockedStepIdx === 0) {
        drawTopSkate(ctx, cx - 24, cy + 12, -0.45, 'L', { highlight: true });
        drawTopSkate(ctx, cx + 24, cy + 12, 0.45, 'R', { highlight: true, brake: true });
        drawCOG(ctx, cx, cy + 8);
        phaseText = '定格 1：45° 外八字 V 脚锁死轮子';
      } else if (lockedStepIdx === 1) {
        drawTopSkate(ctx, cx - 24, cy + 16, -0.45, 'L', { highlight: true });
        drawTopSkate(ctx, cx + 24, cy - 10, 0.45, 'R', { lifted: true, brake: true });
        drawArrow(ctx, cx + 24, cy + 12, cx + 24, cy - 18, '#06b6d4');
        drawCOG(ctx, cx - 22, cy + 8);
        phaseText = '定格 2：重心压左脚 → 右脚 V 字前迈半步';
      } else {
        drawTopSkate(ctx, cx - 24, cy + 10, -0.5, 'L', { highlight: true });
        drawTopSkate(ctx, cx + 24, cy + 10, 0.5, 'R', { highlight: true, brake: true });
        drawCOG(ctx, cx, cy + 6);
        ctx.fillStyle = '#e11d48';
        ctx.font = 'bold 12px Noto Sans SC, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('停！双手扶膝下蹲 + V 字锁轮', cx, 32);
        phaseText = '定格 3：急停扶膝下蹲 · V 字锁轮定住';
      }
    } else {
      const t = (animTime * 0.7) % 2;
      drawGrid(ctx, w, h, animTime * 28);
      let ly: number, ry: number, cogX: number;
      if (t < 1) {
        ly = cy + 12 - Math.sin(t * Math.PI) * 24;
        ry = cy + 12;
        cogX = cx + 22;
        phaseText = '重心压右脚 → 左脚小步前迈';
      } else {
        const u = t - 1;
        ly = cy + 12;
        ry = cy + 12 - Math.sin(u * Math.PI) * 24;
        cogX = cx - 22;
        phaseText = '重心压左脚 → 右脚小步前迈';
      }
      drawTopSkate(ctx, cx - 24, ly, -0.45, 'L', { lifted: t < 1 && Math.sin(t * Math.PI) > 0.2 });
      drawTopSkate(ctx, cx + 24, ry, 0.45, 'R', {
        lifted: t >= 1 && Math.sin((t - 1) * Math.PI) > 0.2,
        brake: true,
      });
      drawCOG(ctx, cogX, cy + 5);
    }
  }

  // ========== 第 2 课：走 3 步 + 双脚平行滑行（Ready Roll） ==========
  else if (type === 'ready_roll') {
    if (lockedStepIdx != null) {
      drawGrid(ctx, w, h, 0);
      if (lockedStepIdx === 0) {
        drawTopSkate(ctx, cx - 24, cy + 16, -0.42, 'L', { highlight: true });
        drawTopSkate(ctx, cx + 24, cy + 6, 0.42, 'R');
        drawCOG(ctx, cx - 10, cy + 10);
        phaseText = '定格 1：外八字小步走 3 步获得初速';
      } else if (lockedStepIdx === 1) {
        ctx.strokeStyle = 'rgba(6, 182, 212, 0.35)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(cx - 18, cy + 56);
        ctx.lineTo(cx - 18, cy - 56);
        ctx.moveTo(cx + 18, cy + 56);
        ctx.lineTo(cx + 18, cy - 56);
        ctx.stroke();
        drawArrow(ctx, cx, cy + 36, cx, cy - 42, '#22d3ee');
        drawTopSkate(ctx, cx - 18, cy, 0, 'L', { highlight: true });
        drawTopSkate(ctx, cx + 18, cy, 0, 'R', { highlight: true, brake: true });
        drawCOG(ctx, cx, cy);
        phaseText = '定格 2：双脚并拢平行屈膝滑行 1–2 秒';
      } else {
        drawTopSkate(ctx, cx - 20, cy + 6, -0.5, 'L', { highlight: true });
        drawTopSkate(ctx, cx + 20, cy + 6, 0.5, 'R', { highlight: true, brake: true });
        drawCOG(ctx, cx, cy + 8);
        phaseText = '定格 3：扶膝下蹲并转回 V 字锁轮停稳';
      }
    } else {
      const t = (animTime * 0.65) % 3;
      drawGrid(ctx, w, h, animTime * 34);
      if (t < 1.1) {
        const u = t / 1.1;
        const step = Math.sin(u * Math.PI * 2);
        drawTopSkate(ctx, cx - 22, cy + 12 - Math.max(0, step) * 14, -0.4, 'L', {
          lifted: step > 0.2,
        });
        drawTopSkate(ctx, cx + 22, cy + 12 - Math.max(0, -step) * 14, 0.4, 'R', {
          lifted: -step > 0.2,
          brake: true,
        });
        drawCOG(ctx, cx + step * 12, cy + 10);
        phaseText = '外八字小步走 3 步 · 建立初速';
      } else if (t < 2.2) {
        const u = (t - 1.1) / 1.1;
        const y = cy + 18 - u * 44;
        ctx.strokeStyle = 'rgba(6, 182, 212, 0.35)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(cx - 18, cy + 44);
        ctx.lineTo(cx - 18, y - 24);
        ctx.moveTo(cx + 18, cy + 44);
        ctx.lineTo(cx + 18, y - 24);
        ctx.stroke();
        drawTopSkate(ctx, cx - 18, y, 0, 'L', { highlight: true });
        drawTopSkate(ctx, cx + 18, y, 0, 'R', { highlight: true, brake: true });
        drawCOG(ctx, cx, y);
        phaseText = '双脚平行屈膝滑行（Ready Roll）';
      } else {
        drawTopSkate(ctx, cx - 20, cy - 18, -0.5, 'L', { highlight: true });
        drawTopSkate(ctx, cx + 20, cy - 18, 0.5, 'R', { highlight: true, brake: true });
        drawCOG(ctx, cx, cy - 16);
        phaseText = '扶膝下蹲 · V 字锁轮停稳';
      }
    }
  }

  // ========== 第 3 课：葫芦步 ==========
  else if (type === 'lemon') {
    if (lockedStepIdx != null) {
      drawGrid(ctx, w, h, 0);
      if (lockedStepIdx === 0) {
        drawTopSkate(ctx, cx - 18, cy, 0, 'L', { highlight: true });
        drawTopSkate(ctx, cx + 18, cy, 0, 'R', { highlight: true, brake: true });
        drawCOG(ctx, cx, cy);
        phaseText = '定格 1：双脚并拢平行 · 屈膝蓄力';
      } else if (lockedStepIdx === 1) {
        drawTopSkate(ctx, cx - 50, cy, -0.38, 'L', { highlight: true });
        drawTopSkate(ctx, cx + 50, cy, 0.38, 'R', { highlight: true, brake: true });
        drawArrow(ctx, cx - 24, cy, cx - 52, cy, '#06b6d4');
        drawArrow(ctx, cx + 24, cy, cx + 52, cy, '#06b6d4');
        drawCOG(ctx, cx, cy + 4);
        phaseText = '定格 2：脚尖外展 · 蹲低蹬开略宽于肩';
      } else {
        drawTopSkate(ctx, cx - 22, cy, 0.35, 'L', { highlight: true });
        drawTopSkate(ctx, cx + 22, cy, -0.35, 'R', { highlight: true, brake: true });
        drawArrow(ctx, cx - 48, cy, cx - 20, cy, '#10b981');
        drawArrow(ctx, cx + 48, cy, cx + 20, cy, '#10b981');
        drawCOG(ctx, cx, cy);
        phaseText = '定格 3：脚尖内扣 · 大腿内侧夹紧收拢';
      }
    } else {
      const t = (animTime * 0.55) % 1;
      drawGrid(ctx, w, h, animTime * 45);
      ctx.strokeStyle = 'rgba(6, 182, 212, 0.35)';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 6]);
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        for (let y = 0; y <= h; y += 6) {
          const wave = Math.sin(((y - animTime * 45) / 110) * Math.PI * 2) * 0.5 + 0.5;
          const x = cx + dir * (18 + wave * 34);
          if (y === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.setLineDash([]);
      const spread = Math.sin(t * Math.PI);
      const angle = Math.cos(t * Math.PI) * 0.42;
      drawTopSkate(ctx, cx - (18 + spread * 34), cy, -angle, 'L');
      drawTopSkate(ctx, cx + (18 + spread * 34), cy, angle, 'R', { brake: true });
      drawCOG(ctx, cx, cy);
      phaseText = t < 0.5 ? '脚尖外展 · 向两侧蹬开' : '脚尖内扣 · 大腿夹紧收拢';
    }
  }

  // ========== 第 4 课：蹬地滑行 ==========
  else if (type === 'push_glide') {
    if (lockedStepIdx != null) {
      drawGrid(ctx, w, h, 0);
      if (lockedStepIdx === 0) {
        drawTopSkate(ctx, cx - 18, cy, 0, 'L');
        drawTopSkate(ctx, cx + 18, cy - 6, 0, 'R', { highlight: true, brake: true });
        drawCOG(ctx, cx + 18, cy - 6);
        phaseText = '定格 1：重心 100% 压稳右脚支撑腿';
      } else if (lockedStepIdx === 1) {
        drawTopSkate(ctx, cx - 58, cy + 26, -0.48, 'L');
        drawTopSkate(ctx, cx + 16, cy - 6, 0, 'R', { highlight: true, brake: true });
        drawArrow(ctx, cx - 34, cy + 10, cx - 68, cy + 34, '#06b6d4');
        drawCOG(ctx, cx + 16, cy - 6);
        phaseText = '定格 2：左脚向侧后方 45° 推地发力';
      } else {
        drawTopSkate(ctx, cx - 16, cy - 4, 0, 'L', { highlight: true });
        drawTopSkate(ctx, cx + 16, cy - 6, 0, 'R', { highlight: true, brake: true });
        drawArrow(ctx, cx - 44, cy + 16, cx - 20, cy, '#10b981');
        drawCOG(ctx, cx + 12, cy - 6);
        phaseText = '定格 3：蹬完迅速收脚并拢 · 顺势滑行';
      }
    } else {
      const t = (animTime * 0.45) % 2;
      drawGrid(ctx, w, h, animTime * 75);
      if (t < 1) {
        const push = Math.sin(Math.min(t * 2, 1) * Math.PI);
        const lx = cx - 22 - push * 42,
          ly = cy + push * 28;
        drawTopSkate(ctx, lx, ly, -0.5 * push, 'L');
        drawTopSkate(ctx, cx + 16, cy - 6, 0, 'R', { highlight: true, brake: true });
        if (t < 0.45) drawArrow(ctx, lx, ly, lx - 22, ly + 18, '#06b6d4');
        drawCOG(ctx, cx + 16, cy - 6);
        phaseText = t < 0.5 ? '左脚侧后推地 · 重心压右脚' : '迅速收脚 · 右脚顺势滑行';
      } else {
        const u = t - 1;
        const push = Math.sin(Math.min(u * 2, 1) * Math.PI);
        const rx = cx + 22 + push * 42,
          ry = cy + push * 28;
        drawTopSkate(ctx, cx - 16, cy - 6, 0, 'L', { highlight: true });
        drawTopSkate(ctx, rx, ry, 0.5 * push, 'R', { brake: true });
        if (u < 0.45) drawArrow(ctx, rx, ry, rx + 22, ry + 18, '#06b6d4');
        drawCOG(ctx, cx - 16, cy - 6);
        phaseText = u < 0.5 ? '右脚侧后推地 · 重心压左脚' : '迅速收脚 · 左脚顺势滑行';
      }
    }
  }

  // ========== 第 5 课：后跟刹车 ==========
  else if (type === 'heel_brake') {
    drawGrid(ctx, w, h);
    const press =
      lockedStepIdx != null
        ? lockedStepIdx === 0
          ? 0
          : lockedStepIdx === 1
            ? 0.28
            : 1.0
        : Math.sin(((animTime * 0.4) % 1) * Math.PI);
    const groundY = cy + 54;
    drawGround(ctx, w, groundY, false);

    const backX = lockedStepIdx === 0 ? cx - 26 : cx - 42;
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(backX - 24, groundY - 26, 48, 18, 6);
    ctx.fill();
    ctx.fillStyle = '#475569';
    for (let i = -16; i <= 16; i += 10.5) {
      ctx.beginPath();
      ctx.arc(backX + i, groundY - 5, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('左脚承重', backX, groundY - 14);

    const frontX = lockedStepIdx === 0 ? cx + 28 : cx + 45;
    ctx.save();
    ctx.translate(frontX - 20, groundY - 6);
    ctx.rotate(-0.28 * press);
    ctx.fillStyle = '#0891b2';
    ctx.beginPath();
    ctx.roundRect(0, -20, 48, 18, 6);
    ctx.fill();
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.roundRect(-8, -8, 10, 10, 2);
    ctx.fill();
    ctx.fillStyle = '#475569';
    for (let i = 6; i <= 40; i += 11) {
      ctx.beginPath();
      ctx.arc(i, 1, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (press > 0.5) {
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(frontX - 26 - i * 8, groundY - 2);
        ctx.lineTo(frontX - 34 - i * 8, groundY - 8 - i * 2);
        ctx.stroke();
      }
    }
    drawCOG(ctx, backX + 4, groundY - 68 + press * 14);
    drawArrow(ctx, backX + 4, groundY - 54 + press * 14, backX + 4, groundY - 32, '#f97316');
    phaseText =
      lockedStepIdx === 0
        ? '定格 1：双脚平行屈膝降重心'
        : lockedStepIdx === 1
          ? '定格 2：右脚前伸半步 · 80% 重心坐后脚'
          : lockedStepIdx === 2
            ? '定格 3：前脚尖上翘 · 刹车块加压停稳'
            : press > 0.4
              ? '重心压后脚下蹲 · 前脚脚尖上翘刹停'
              : '准备：右脚前伸半步';
  }

  // ========== 第 6 课：滑行+定点刹车 ==========
  else if (type === 'glide_stop') {
    const t =
      lockedStepIdx != null
        ? lockedStepIdx === 0
          ? 0.25
          : lockedStepIdx === 1
            ? 0.62
            : 0.94
        : (animTime * 0.3) % 1;
    drawGrid(ctx, w, h);
    const lineY = 58;
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(30, lineY);
    ctx.lineTo(w - 30, lineY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#e11d48';
    ctx.font = 'bold 11px Noto Sans SC, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('目标刹停线', w - 36, lineY - 8);

    const easeOut = 1 - Math.pow(1 - t, 2.2);
    const y = h - 40 - easeOut * (h - 40 - (lineY + 34));
    const isBraking = t > 0.55;
    drawTopSkate(ctx, cx - 18, y + (isBraking ? 10 : 0), 0, 'L', { highlight: isBraking });
    drawTopSkate(ctx, cx + 18, y - (isBraking ? 14 : 0), 0, 'R', {
      brake: true,
      highlight: isBraking,
    });
    drawCOG(ctx, cx + (isBraking ? -10 : 0), y + (isBraking ? 8 : 0));
    phaseText =
      lockedStepIdx === 0
        ? '定格 1：交替蹬地滑行 · 眼睛盯住标线'
        : lockedStepIdx === 1
          ? '定格 2：提前 3 米停止蹬地 · 双脚平行准备'
          : lockedStepIdx === 2
            ? '定格 3：后跟刹车稳停标线前'
            : isBraking
              ? '提前启动后跟刹车 · 稳停标线前'
              : '交替蹬地滑行 · 眼睛看标线';
  }

  // ========== 第 4 课：户外草地跑停避险 ==========
  else if (type === 'grass_stop') {
    const grassY = h * 0.46;
    const drawSplitSurface = () => {
      drawGrid(ctx, w, h, 0);
      ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
      ctx.fillRect(0, 0, w, grassY);
      ctx.strokeStyle = '#10b981';
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(16, grassY);
      ctx.lineTo(w - 16, grassY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#047857';
      ctx.font = 'bold 11px Noto Sans SC, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('草坪缓冲带', w - 20, grassY - 8);
    };

    if (lockedStepIdx != null) {
      drawSplitSurface();
      if (lockedStepIdx === 0) {
        const y = h * 0.68;
        drawTopSkate(ctx, cx - 18, y + 10, 0, 'L', { highlight: true });
        drawTopSkate(ctx, cx + 18, y - 10, 0, 'R', { highlight: true, brake: true });
        drawCOG(ctx, cx, y);
        phaseText = '定格 1：低重心错脚接近草坪边缘';
      } else if (lockedStepIdx === 1) {
        const y = h * 0.27;
        drawTopSkate(ctx, cx - 20, y - 12, -0.15, 'L', { lifted: true, highlight: true });
        drawTopSkate(ctx, cx + 20, y + 10, 0.15, 'R', { brake: true });
        drawCOG(ctx, cx + 8, y);
        phaseText = '定格 2：入草坪切小碎步跑停卸力';
      } else {
        const y = h * 0.24;
        drawTopSkate(ctx, cx - 22, y, -0.45, 'L', { highlight: true });
        drawTopSkate(ctx, cx + 22, y, 0.45, 'R', { highlight: true, brake: true });
        drawCOG(ctx, cx, y + 2);
        phaseText = '定格 3：稳稳停住 · V 字锁轮站稳';
      }
    } else {
      const t = (animTime * 0.48) % 1;
      drawSplitSurface();
      const y = h - 32 - t * (h * 0.62);
      const onGrass = y < grassY;
      if (!onGrass) {
        drawTopSkate(ctx, cx - 18, y + 10, 0, 'L', { highlight: true });
        drawTopSkate(ctx, cx + 18, y - 10, 0, 'R', { brake: true });
        drawCOG(ctx, cx, y);
        phaseText = '低重心错脚滑向草坪边缘';
      } else {
        const jog = Math.sin(animTime * 10);
        drawTopSkate(ctx, cx - 20, y - jog * 8, -0.2, 'L', { lifted: jog > 0.2 });
        drawTopSkate(ctx, cx + 20, y + jog * 8, 0.2, 'R', {
          lifted: jog < -0.2,
          brake: true,
        });
        drawCOG(ctx, cx, y);
        phaseText = '踩入草地小碎步跑停 · 安全卸力';
      }
    }
  }

  // ========== 第 7 课：A 字宽站姿转弯 ==========
  else if (type === 'a_frame_turn') {
    const r = Math.min(w, h) * 0.42;
    const arcCx = cx - r * 0.58;
    const arcCy = cy + r * 0.34;
    const drawCurve = () => {
      drawGrid(ctx, w, h, 0);
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.22)';
      ctx.lineWidth = 34;
      ctx.beginPath();
      ctx.arc(arcCx, arcCy, r, -Math.PI * 0.48, 0.12);
      ctx.stroke();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(arcCx + r * 0.42, arcCy - r * 0.25, 7, 0, Math.PI * 2);
      ctx.fill();
    };

    if (lockedStepIdx != null) {
      drawCurve();
      if (lockedStepIdx === 0) {
        drawTopSkate(ctx, cx - 30, cy + 20, 0.15, 'L', { highlight: true });
        drawTopSkate(ctx, cx + 30, cy + 20, -0.15, 'R', { highlight: true, brake: true });
        drawCOG(ctx, cx, cy + 16);
        phaseText = '定格 1：双脚宽于肩摆出稳固 A 字站姿';
      } else if (lockedStepIdx === 1) {
        const ang = -Math.PI * 0.24;
        const px = arcCx + Math.cos(ang) * r;
        const py = arcCy + Math.sin(ang) * r;
        const heading = ang;
        drawTopSkate(ctx, px - 22, py - 10, heading + 0.12, 'L');
        drawTopSkate(ctx, px + 22, py + 10, heading - 0.2, 'R', { highlight: true, brake: true });
        drawArrow(ctx, px + 24, py + 10, px - 12, py - 14, '#10b981');
        drawCOG(ctx, px + 6, py + 2);
        phaseText = '定格 2：压住外侧脚内侧轮 · 平稳画弧左转';
      } else {
        drawTopSkate(ctx, cx - 24, cy - 36, 0, 'L', { highlight: true });
        drawTopSkate(ctx, cx + 24, cy - 36, 0, 'R', { highlight: true, brake: true });
        drawCOG(ctx, cx, cy - 36);
        phaseText = '定格 3：回正双脚低重心直线滑出';
      }
    } else {
      const t = (animTime * 0.42) % 1;
      const ang = 0.08 - t * Math.PI * 0.54;
      const px = arcCx + Math.cos(ang) * r;
      const py = arcCy + Math.sin(ang) * r;
      const heading = ang;
      drawCurve();
      drawTopSkate(
        ctx,
        px - Math.cos(heading) * 24,
        py - Math.sin(heading) * 24,
        heading + 0.14,
        'L'
      );
      drawTopSkate(
        ctx,
        px + Math.cos(heading) * 24,
        py + Math.sin(heading) * 24,
        heading - 0.18,
        'R',
        { highlight: true, brake: true }
      );
      drawCOG(ctx, px + Math.cos(heading) * 6, py + Math.sin(heading) * 6);
      phaseText = 'A 字宽站姿压外侧内刃 · 稳稳拐弯';
    }
  }

  // ========== 第 8 课：剪刀步转弯 ==========
  else if (type === 'scissor_turn') {
    if (lockedStepIdx != null) {
      drawGrid(ctx, w, h, 0);
      const r = Math.min(w, h) * 0.42;
      const arcCx = cx - r * 0.6,
        arcCy = cy + r * 0.35;
      ctx.strokeStyle = 'rgba(6, 182, 212, 0.25)';
      ctx.lineWidth = 28;
      ctx.beginPath();
      ctx.arc(arcCx, arcCy, r, -Math.PI * 0.05, -Math.PI * 0.65, true);
      ctx.stroke();

      if (lockedStepIdx === 0) {
        drawTopSkate(ctx, cx - 16, cy - 16, 0, 'L', { highlight: true });
        drawTopSkate(ctx, cx + 16, cy + 16, 0, 'R', { brake: true });
        drawCOG(ctx, cx, cy);
        phaseText = '定格 1：直线前后剪刀步 · 一脚在前半步';
      } else if (lockedStepIdx === 1) {
        drawTopSkate(ctx, cx - 16, cy - 16, -0.22, 'L', { highlight: true });
        drawTopSkate(ctx, cx + 16, cy + 16, -0.22, 'R', { brake: true });
        drawArrow(ctx, cx, cy, cx - 34, cy - 10, '#06b6d4');
        drawCOG(ctx, cx - 22, cy - 6);
        phaseText = '定格 2：视线看弯心 · 双膝整体向弯内倾斜';
      } else {
        const ang = -Math.PI * 0.45;
        const px = arcCx + Math.cos(ang) * r,
          py = arcCy + Math.sin(ang) * r;
        const tangent = ang - Math.PI / 2;
        const fx = px + Math.cos(tangent) * 14 - Math.sin(tangent) * -14;
        const fy = py + Math.sin(tangent) * 14 + Math.cos(tangent) * -14;
        const bx = px - Math.cos(tangent) * 14 - Math.sin(tangent) * 14;
        const by = py - Math.sin(tangent) * 14 + Math.cos(tangent) * 14;
        drawTopSkate(ctx, fx, fy, tangent + Math.PI / 2, 'L', { highlight: true });
        drawTopSkate(ctx, bx, by, tangent + Math.PI / 2, 'R', { brake: true });
        drawCOG(ctx, px - Math.cos(ang) * 16, py - Math.sin(ang) * 16);
        phaseText = '定格 3：稳稳切出流畅大圆弧转弯';
      }
    } else {
      const t = (animTime * 0.35) % 1;
      drawGrid(ctx, w, h);
      const r = Math.min(w, h) * 0.42;
      const arcCx = cx - r * 0.6,
        arcCy = cy + r * 0.35;
      ctx.strokeStyle = 'rgba(6, 182, 212, 0.25)';
      ctx.lineWidth = 28;
      ctx.beginPath();
      ctx.arc(arcCx, arcCy, r, -Math.PI * 0.05, -Math.PI * 0.65, true);
      ctx.stroke();

      const ang = -Math.PI * 0.05 - t * Math.PI * 0.6;
      const px = arcCx + Math.cos(ang) * r,
        py = arcCy + Math.sin(ang) * r;
      const tangent = ang - Math.PI / 2;
      const fx = px + Math.cos(tangent) * 14 - Math.sin(tangent) * -14;
      const fy = py + Math.sin(tangent) * 14 + Math.cos(tangent) * -14;
      const bx = px - Math.cos(tangent) * 14 - Math.sin(tangent) * 14;
      const by = py - Math.sin(tangent) * 14 + Math.cos(tangent) * 14;

      drawTopSkate(ctx, fx, fy, tangent + Math.PI / 2, 'L', { highlight: true });
      drawTopSkate(ctx, bx, by, tangent + Math.PI / 2, 'R', { brake: true });
      drawCOG(ctx, px - Math.cos(ang) * 16, py - Math.sin(ang) * 16);
      phaseText = '左转：左脚在前剪刀步 · 重心向弯内倾';
    }
  }

  // ========== 第 8 课：单脚滑行 ==========
  else if (type === 'single_foot') {
    if (lockedStepIdx != null) {
      drawGrid(ctx, w, h, 0);
      if (lockedStepIdx === 0) {
        drawTopSkate(ctx, cx - 14, cy, 0, 'L', { highlight: true });
        drawTopSkate(ctx, cx + 20, cy + 4, 0, 'R', { brake: true });
        drawCOG(ctx, cx - 14, cy);
        phaseText = '定格 1：重心 100% 移至左支撑脚正上方';
      } else if (lockedStepIdx === 1) {
        drawTopSkate(ctx, cx - 14, cy, 0, 'L', { highlight: true });
        drawTopSkate(ctx, cx + 18, cy + 8, 0, 'R', { lifted: true, brake: true });
        drawArrow(ctx, cx + 18, cy + 20, cx + 18, cy - 6, '#06b6d4');
        drawCOG(ctx, cx - 14, cy);
        phaseText = '定格 2：右脚贴内侧轻抬 1–2 厘米';
      } else {
        drawTopSkate(ctx, cx - 14, cy - 8, 0, 'L', { highlight: true });
        drawTopSkate(ctx, cx + 18, cy + 10, 0, 'R', { lifted: true, brake: true });
        drawArrow(ctx, cx - 14, cy + 20, cx - 14, cy - 36, '#10b981');
        drawCOG(ctx, cx - 14, cy - 8);
        phaseText = '定格 3：脚踝挺直 · 单脚直滑 2–3 秒';
      }
    } else {
      const t = (animTime * 0.4) % 2;
      drawGrid(ctx, w, h, animTime * 75);
      const isLeftSupport = t < 1;
      const sub = t % 1;
      const lifted = sub > 0.2 && sub < 0.85;
      if (isLeftSupport) {
        drawTopSkate(ctx, cx - 14, cy, 0, 'L', { highlight: true });
        drawTopSkate(ctx, cx + 20, cy + 8, 0, 'R', { lifted, brake: true });
        drawCOG(ctx, cx - 14, cy);
        phaseText = lifted ? '左脚单脚直滑 · 右脚轻抬 1 厘米' : '重心准备切换';
      } else {
        drawTopSkate(ctx, cx - 20, cy + 8, 0, 'L', { lifted });
        drawTopSkate(ctx, cx + 14, cy, 0, 'R', { highlight: true, brake: true });
        drawCOG(ctx, cx + 14, cy);
        phaseText = lifted ? '右脚单脚直滑 · 左脚轻抬 1 厘米' : '重心准备切换';
      }
    }
  }

  // ========== 第 9 课：S弯 + 犁式刹车 ==========
  else if (type === 's_plow') {
    if (lockedStepIdx != null) {
      drawGrid(ctx, w, h, 0);
      if (lockedStepIdx === 0) {
        drawTopSkate(ctx, cx - 42, cy - 12, -0.42, 'L', { highlight: true });
        drawTopSkate(ctx, cx - 10, cy + 12, -0.42, 'R', { brake: true });
        drawCOG(ctx, cx - 28, cy);
        phaseText = '定格 1：左剪刀步向左画半圆控速';
      } else if (lockedStepIdx === 1) {
        drawTopSkate(ctx, cx + 10, cy + 12, 0.42, 'L');
        drawTopSkate(ctx, cx + 42, cy - 12, 0.42, 'R', { highlight: true, brake: true });
        drawCOG(ctx, cx + 28, cy);
        phaseText = '定格 2：重心倒换 · 切右剪刀步画弧';
      } else {
        drawTopSkate(ctx, cx - 50, cy, 0.44, 'L', { highlight: true });
        drawTopSkate(ctx, cx + 50, cy, -0.44, 'R', { highlight: true, brake: true });
        drawArrow(ctx, cx - 50, cy + 16, cx - 26, cy + 16, '#f43f5e');
        drawArrow(ctx, cx + 50, cy + 16, cx + 26, cy + 16, '#f43f5e');
        drawCOG(ctx, cx, cy + 8);
        phaseText = '定格 3：宽于肩 + 脚尖内扣倒 V 犁式刹停';
      }
    } else {
      const t = (animTime * 0.3) % 1;
      drawGrid(ctx, w, h, animTime * (t < 0.65 ? 55 : 15));
      if (t < 0.65) {
        const u = t / 0.65;
        const sway = Math.sin(u * Math.PI * 2) * 58;
        const tilt = Math.cos(u * Math.PI * 2) * 0.45;
        drawTopSkate(ctx, cx + sway - 16, cy - tilt * 14, tilt, 'L');
        drawTopSkate(ctx, cx + sway + 16, cy + tilt * 14, tilt, 'R', { brake: true });
        drawCOG(ctx, cx + sway, cy);
        phaseText = '左右连续画大 S 弯控速';
      } else {
        const u = (t - 0.65) / 0.35;
        const spread = 24 + Math.min(u * 2, 1) * 28;
        drawTopSkate(ctx, cx - spread, cy, 0.42, 'L', { highlight: true });
        drawTopSkate(ctx, cx + spread, cy, -0.42, 'R', { highlight: true, brake: true });
        drawCOG(ctx, cx, cy + 8);
        phaseText = '双脚宽于肩 · 脚尖内扣倒 V 犁式刹车';
      }
    }
  }

  // ========== 第 10 课：T字刹车 ==========
  else if (type === 't_stop') {
    if (lockedStepIdx != null) {
      drawGrid(ctx, w, h, 0);
      if (lockedStepIdx === 0) {
        drawTopSkate(ctx, cx - 4, cy - 16, 0, 'L', { highlight: true });
        drawTopSkate(ctx, cx + 26, cy + 4, 0, 'R', { brake: true });
        drawCOG(ctx, cx - 4, cy - 16);
        phaseText = '定格 1：前脚直行承重 90%';
      } else if (lockedStepIdx === 1) {
        drawTopSkate(ctx, cx - 4, cy - 16, 0, 'L', { highlight: true });
        drawTopSkate(ctx, cx + 4, cy + 28, Math.PI / 2, 'R', { brake: true });
        drawCOG(ctx, cx - 4, cy - 16);
        phaseText = '定格 2：后脚贴近前脚跟呈 90° T 字';
      } else {
        drawTopSkate(ctx, cx - 4, cy - 16, 0, 'L', { highlight: true });
        drawTopSkate(ctx, cx + 4, cy + 28, Math.PI / 2, 'R', { highlight: true, brake: true });
        drawCOG(ctx, cx - 4, cy - 16);
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx - 10, cy + 42);
        ctx.lineTo(cx - 10, cy + 54);
        ctx.moveTo(cx + 18, cy + 42);
        ctx.lineTo(cx + 18, cy + 54);
        ctx.stroke();
        phaseText = '定格 3：四轮轻蹭渐进加压 · 直线停稳';
      }
    } else {
      const t = (animTime * 0.35) % 1;
      drawGrid(ctx, w, h, animTime * (t < 0.3 ? 65 : 22));
      const dragging = t > 0.3;
      drawTopSkate(ctx, cx - 4, cy - 16, 0, 'L', { highlight: true });
      const rx = dragging ? cx + 4 : cx + 26;
      const ry = dragging ? cy + 28 : cy + 4;
      drawTopSkate(ctx, rx, ry, dragging ? Math.PI / 2 : 0, 'R', { brake: true });
      drawCOG(ctx, cx - 4, cy - 16);
      if (dragging) {
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(rx - 14, ry + 14);
        ctx.lineTo(rx - 14, ry + 26);
        ctx.moveTo(rx + 14, ry + 14);
        ctx.lineTo(rx + 14, ry + 26);
        ctx.stroke();
      }
      phaseText = dragging ? '重心 90% 留前脚 · 后脚垂直轻蹭减速' : '单脚直滑准备进入 T 刹';
    }
  }

  // ========== 第 11 课：绕桩与过缝 ==========
  else if (type === 'slalom_crack') {
    const drawConesAndCrack = () => {
      [h * 0.78, h * 0.56, h * 0.34].forEach((cyPos) => {
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(cx, cyPos, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      });
      const crackY = h * 0.17;
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(20, crackY);
      ctx.lineTo(w - 20, crackY);
      ctx.stroke();
      ctx.fillStyle = '#475569';
      ctx.font = 'bold 11px Noto Sans SC, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('地面接缝', w - 26, crackY - 6);
    };

    if (lockedStepIdx != null) {
      drawGrid(ctx, w, h);
      drawConesAndCrack();
      if (lockedStepIdx === 0) {
        const y = h * 0.65;
        drawTopSkate(ctx, cx + 28, y, 0.35, 'L', { highlight: true });
        drawTopSkate(ctx, cx + 52, y + 10, 0.35, 'R', { brake: true });
        drawCOG(ctx, cx + 40, y + 4);
        phaseText = '定格 1：视线看下一桩 · 小 S 弯灵活绕桩';
      } else if (lockedStepIdx === 1) {
        const y = h * 0.25;
        drawTopSkate(ctx, cx - 14, y - 16, 0, 'L', { highlight: true });
        drawTopSkate(ctx, cx + 14, y + 16, 0, 'R', { highlight: true, brake: true });
        drawCOG(ctx, cx, y);
        phaseText = '定格 2：过接缝前切大跨度前后剪刀步';
      } else {
        const y = h * 0.12;
        drawTopSkate(ctx, cx - 14, y - 12, 0, 'L', { highlight: true });
        drawTopSkate(ctx, cx + 14, y + 12, 0, 'R', { highlight: true, brake: true });
        drawCOG(ctx, cx, y);
        phaseText = '定格 3：膝盖放松如减震器平稳通过';
      }
    } else {
      const t = (animTime * 0.28) % 1;
      drawGrid(ctx, w, h);
      drawConesAndCrack();

      const y = h - 24 - t * (h - 48);
      const isCrossing = y < h * 0.28;
      const sway = isCrossing ? 0 : Math.sin(t * Math.PI * 3.5) * 44;
      const tilt = isCrossing ? 0 : Math.cos(t * Math.PI * 3.5) * 0.35;
      drawTopSkate(ctx, cx + sway - 14, y - (isCrossing ? 14 : 0), tilt, 'L', {
        highlight: isCrossing,
      });
      drawTopSkate(ctx, cx + sway + 14, y + (isCrossing ? 14 : 0), tilt, 'R', {
        brake: true,
        highlight: isCrossing,
      });
      drawCOG(ctx, cx + sway, y);
      phaseText = isCrossing ? '剪刀步 + 低重心平稳过接缝' : '灵活重心切换绕过水瓶桩';
    }
  }

  // ========== 第 12 课：综合实战自由滑行 ==========
  else {
    const rx = w * 0.32,
      ry = h * 0.3;
    drawGrid(ctx, w, h);
    ctx.strokeStyle = 'rgba(79, 70, 229, 0.18)';
    ctx.lineWidth = 26;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    const t =
      lockedStepIdx != null
        ? lockedStepIdx === 0
          ? 0.12
          : lockedStepIdx === 1
            ? 0.42
            : 0.78
        : (animTime * 0.35) % 1;
    const ang = t * Math.PI * 2;
    const px = cx + Math.cos(ang) * rx,
      py = cy + Math.sin(ang) * ry;
    const heading = Math.atan2(Math.cos(ang) * ry, -Math.sin(ang) * rx) + Math.PI / 2;

    drawTopSkate(ctx, px - Math.cos(heading) * 14, py - Math.sin(heading) * 14, heading, 'L', {
      highlight: true,
    });
    drawTopSkate(ctx, px + Math.cos(heading) * 14, py + Math.sin(heading) * 14, heading, 'R', {
      brake: true,
    });
    drawCOG(ctx, px, py);
    phaseText =
      lockedStepIdx === 0
        ? '定格 1：舒适推滑节奏 · 长距离巡航'
        : lockedStepIdx === 1
          ? '定格 2：串联剪刀步过弯与单脚平衡'
          : lockedStepIdx === 2
            ? '定格 3：礼让行人 · 平稳刹停毕业！'
            : '公园绿道自由滑行 · 享受风的感觉！';
  }

  return phaseText;
}
