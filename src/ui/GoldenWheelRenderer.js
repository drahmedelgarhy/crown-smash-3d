// EGYSMASH Interactive 360° Dimensional Golden Streak Prize Wheel
// Renders a metallic 24K gold beveled wheel with 8 jewel-toned prize segments,
// 16 physical rim pegs, a spring-deflecting top clapper pointer, and smooth quartic deceleration.

export const GOLDEN_WHEEL_SEGMENTS = Object.freeze([
  { id: 'w_coins_250', labelAr: '+250 ذهب', labelEn: '+250 Gold', short: '+250', sub: '🪙', kind: 'coins', amount: 250, fillA: '#1d5be0', fillB: '#0f3699' },
  { id: 'w_gems_6', labelAr: '+6 دايموند', labelEn: '+6 Gems', short: '+6', sub: '💎', kind: 'diamonds', amount: 6, fillA: '#8b2cf5', fillB: '#5412a8' },
  { id: 'w_star_2', labelAr: '×2 نجمة', labelEn: '×2 Star', short: '×2', sub: '⭐', kind: 'booster', booster: 'star', amount: 2, fillA: '#12b86a', fillB: '#087542' },
  { id: 'w_pts_120', labelAr: '+120 سلسلة', labelEn: '+120 Pts', short: '+120', sub: '🔥', kind: 'points', amount: 120, fillA: '#f59f00', fillB: '#c26200' },
  { id: 'w_coins_500', labelAr: '+500 ذهب', labelEn: '+500 Gold', short: '+500', sub: '🪙', kind: 'coins', amount: 500, fillA: '#e62e5c', fillB: '#991036' },
  { id: 'w_gems_12', labelAr: '+12 دايموند', labelEn: '+12 Gems', short: '+12', sub: '💎', kind: 'diamonds', amount: 12, fillA: '#0ca8c4', fillB: '#066680' },
  { id: 'w_rocket_2', labelAr: '×2 صاروخ', labelEn: '×2 Rocket', short: '×2', sub: '🚀', kind: 'booster', booster: 'rocket', amount: 2, fillA: '#6b32eb', fillB: '#3e129c' },
  { id: 'w_coins_350', labelAr: '+350 ذهب', labelEn: '+350 Gold', short: '+350', sub: '🪙', kind: 'coins', amount: 350, fillA: '#1f70e6', fillB: '#103e99' },
]);

export class GoldenWheelController {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.angle = -Math.PI / 2 - Math.PI / GOLDEN_WHEEL_SEGMENTS.length;
    this.spinning = false;
    this.winIdx = -1;
    this.clapperBounce = 0;
    this.lastPegBucket = -1;
    this.rafId = null;
  }

  draw(highlightIdx = this.winIdx) {
    if (!this.ctx || !this.canvas) return;
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const cx = W * 0.5;
    const cy = H * 0.5 + 8;
    const outerR = Math.min(W, H) * 0.43;
    const innerR = outerR * 0.855;
    const segCount = GOLDEN_WHEEL_SEGMENTS.length;
    const arc = (Math.PI * 2) / segCount;

    ctx.clearRect(0, 0, W, H);

    // 1. Soft grounded shadow under the 3D wheel assembly
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy + 10, outerR + 6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(4, 10, 32, 0.48)';
    ctx.fill();
    ctx.restore();

    // 2. Sculpted outer 24K metallic gold bezel rim
    const rimGrad = ctx.createLinearGradient(cx - outerR, cy - outerR, cx + outerR, cy + outerR);
    rimGrad.addColorStop(0, '#fff7bd');
    rimGrad.addColorStop(0.28, '#ffd43b');
    rimGrad.addColorStop(0.62, '#d98408');
    rimGrad.addColorStop(0.86, '#ffe570');
    rimGrad.addColorStop(1, '#8c4400');

    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctx.fillStyle = rimGrad;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#6b3300';
    ctx.stroke();

    // Inner recessed bevel shadow ring
    ctx.beginPath();
    ctx.arc(cx, cy, innerR + 4, 0, Math.PI * 2);
    ctx.fillStyle = '#5c2a00';
    ctx.fill();

    // 3. Draw 8 Jewel-Toned Dimensional Wedges
    for (let i = 0; i < segCount; i++) {
      const seg = GOLDEN_WHEEL_SEGMENTS[i];
      const a0 = this.angle + i * arc;
      const a1 = a0 + arc;
      const mid = (a0 + a1) * 0.5;
      const isWin = i === highlightIdx;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, innerR, a0, a1);
      ctx.closePath();

      const wGrad = ctx.createRadialGradient(
        cx + Math.cos(mid) * innerR * 0.25,
        cy + Math.sin(mid) * innerR * 0.25,
        16,
        cx,
        cy,
        innerR
      );
      if (isWin) {
        wGrad.addColorStop(0, '#fff5a8');
        wGrad.addColorStop(0.55, '#ffd43b');
        wGrad.addColorStop(1, '#e68a00');
      } else {
        wGrad.addColorStop(0, seg.fillA);
        wGrad.addColorStop(1, seg.fillB);
      }
      ctx.fillStyle = wGrad;
      ctx.fill();

      // Thin refined gold spoke divider
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = isWin ? '#ffffff' : 'rgba(255, 224, 118, 0.85)';
      ctx.stroke();

      // Segment value text aligned radially for crisp readability
      ctx.translate(cx + Math.cos(mid) * innerR * 0.65, cy + Math.sin(mid) * innerR * 0.65);
      ctx.rotate(mid + Math.PI / 2);

      ctx.direction = 'ltr';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 22px "Lilita One", "Baloo Bhaijaan 2", "Fredoka", sans-serif';
      ctx.fillStyle = isWin ? '#521e00' : '#ffffff';
      ctx.shadowColor = isWin ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 4;
      ctx.fillText(seg.short, 0, -10);

      ctx.font = '800 20px sans-serif';
      ctx.fillText(seg.sub, 0, 14);
      ctx.restore();
    }

    // 4. Glossy specular glass sheen over upper half of wheel
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
    ctx.clip();
    const sheen = ctx.createLinearGradient(cx, cy - innerR, cx, cy + innerR * 0.2);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
    sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0.04)');
    sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(cx - innerR, cy - innerR, innerR * 2, innerR * 1.2);
    ctx.restore();

    // 5. 16 Raised 3D Metallic Gold Rim Pegs (rotate with wheel!)
    const pegR = (outerR + innerR) * 0.5 + 1;
    for (let p = 0; p < segCount * 2; p++) {
      const pa = this.angle + (p * Math.PI) / segCount;
      const px = cx + Math.cos(pa) * pegR;
      const py = cy + Math.sin(pa) * pegR;
      ctx.beginPath();
      ctx.arc(px, py + 1.5, 5.2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(70, 28, 0, 0.55)';
      ctx.fill();

      const pg = ctx.createRadialGradient(px - 1.5, py - 1.8, 1, px, py, 5);
      pg.addColorStop(0, '#ffffff');
      pg.addColorStop(0.5, '#ffe066');
      pg.addColorStop(1, '#a65300');
      ctx.beginPath();
      ctx.arc(px, py, 4.8, 0, Math.PI * 2);
      ctx.fillStyle = pg;
      ctx.fill();
    }

    // 6. Central Ornate 3D Ruby & Gold Pharaoh Hub
    const hubR = outerR * 0.22;
    ctx.beginPath();
    ctx.arc(cx, cy + 4, hubR + 3, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fill();

    const hubGold = ctx.createLinearGradient(cx - hubR, cy - hubR, cx + hubR, cy + hubR);
    hubGold.addColorStop(0, '#fff7bd');
    hubGold.addColorStop(0.45, '#ffc824');
    hubGold.addColorStop(1, '#994c00');
    ctx.beginPath();
    ctx.arc(cx, cy, hubR, 0, Math.PI * 2);
    ctx.fillStyle = hubGold;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#632c00';
    ctx.stroke();

    const hubRuby = ctx.createRadialGradient(cx - 7, cy - 8, 3, cx, cy, hubR * 0.72);
    hubRuby.addColorStop(0, '#ff8fa3');
    hubRuby.addColorStop(0.45, '#e01642');
    hubRuby.addColorStop(1, '#75041f');
    ctx.beginPath();
    ctx.arc(cx, cy, hubR * 0.68, 0, Math.PI * 2);
    ctx.fillStyle = hubRuby;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffe994';
    ctx.stroke();

    // Subtle crown star inside hub
    ctx.fillStyle = '#fff5b8';
    ctx.font = '900 20px "Lilita One", "Baloo Bhaijaan 2", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★', cx, cy + 1);

    // 7. Physical Top Gold & Ruby Clapper Pointer Assembly (deflects on peg pass!)
    ctx.save();
    ctx.translate(cx, cy - outerR - 4);
    ctx.rotate(this.clapperBounce);

    ctx.beginPath();
    ctx.moveTo(0, 38);
    ctx.lineTo(-17, -4);
    ctx.quadraticCurveTo(0, -14, 17, -4);
    ctx.closePath();

    const ptrGrad = ctx.createLinearGradient(-15, -10, 15, 36);
    ptrGrad.addColorStop(0, '#ff5c7c');
    ptrGrad.addColorStop(0.55, '#d9123b');
    ptrGrad.addColorStop(1, '#7a051d');
    ctx.fillStyle = ptrGrad;
    ctx.fill();
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = '#ffe066';
    ctx.stroke();

    // Top gold mounting stud
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fillStyle = '#ffe066';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#753800';
    ctx.stroke();
    ctx.restore();
  }

  spin(onTick, onComplete) {
    if (this.spinning) return false;
    this.spinning = true;
    this.winIdx = -1;

    const segCount = GOLDEN_WHEEL_SEGMENTS.length;
    const arc = (Math.PI * 2) / segCount;
    const chosenIdx = Math.floor(Math.random() * segCount);

    // Top pointer is at -Math.PI / 2. Solve target angle so chosenIdx center lands directly under -Math.PI / 2.
    const desiredMod = ((-Math.PI / 2 - (chosenIdx + 0.5) * arc) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    const currentMod = ((this.angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    let delta = desiredMod - currentMod;
    if (delta <= 0) delta += Math.PI * 2;

    const extraTurns = 5 * Math.PI * 2;
    const jitter = (Math.random() - 0.5) * arc * 0.45;
    const totalDelta = extraTurns + delta + jitter;

    const startAngle = this.angle;
    const duration = 3600;
    const startTs = performance.now();

    const step = (now) => {
      const elapsed = now - startTs;
      const t = Math.min(1, elapsed / duration);
      // Smooth physical quartic ease-out deceleration
      const eased = 1 - Math.pow(1 - t, 4);
      this.angle = startAngle + totalDelta * eased;

      // Detect rim peg crossings to animate physical clapper bounce & tick sound
      const pegBucket = Math.floor((this.angle * segCount * 2) / (Math.PI * 2));
      if (pegBucket !== this.lastPegBucket) {
        this.lastPegBucket = pegBucket;
        this.clapperBounce = -0.32 * (1 - t * 0.6);
        if (onTick && t < 0.96) onTick();
      } else {
        this.clapperBounce *= 0.82;
      }

      this.draw(t >= 1 ? chosenIdx : -1);

      if (t < 1) {
        this.rafId = requestAnimationFrame(step);
      } else {
        this.spinning = false;
        this.clapperBounce = 0;
        this.winIdx = chosenIdx;
        this.draw(chosenIdx);
        if (onComplete) onComplete(GOLDEN_WHEEL_SEGMENTS[chosenIdx], chosenIdx);
      }
    };
    this.rafId = requestAnimationFrame(step);
    return true;
  }
}
