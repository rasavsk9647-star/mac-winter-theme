import type { AppSettings } from '@winterdesk/shared';

interface Flake {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  alpha: number;
  layer: number;
}

interface PloughState {
  active: boolean;
  x: number;
  speed: number;
  spray: { x: number; y: number; vx: number; vy: number; r: number; life: number }[];
}

export class SnowEngine {
  private flakes: Flake[] = [];
  private drift: Float32Array = new Float32Array(0);
  private bucketSize = 6;
  private width = 1920;
  private height = 1080;
  private buryActive = false;
  private buryTimer = 0;
  private plough: PloughState = { active: false, x: -220, speed: 6.5, spray: [] };
  private ploughImg: HTMLImageElement | null = null;

  constructor(width: number, height: number) {
    this.resize(width, height);
    if (typeof Image !== 'undefined') {
      const img = new Image();
      img.src = './sprites/snowplough.png';
      this.ploughImg = img;
    }
    this.flakes = Array.from({ length: 240 }, (_, i) => {
      const layer = i % 3;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1.0 + layer * 0.9 + Math.random() * 1.1,
        vy: 0.55 + layer * 0.55 + Math.random() * 0.6,
        vx: (Math.random() - 0.5) * 0.5,
        alpha: 0.35 + layer * 0.2 + Math.random() * 0.2,
        layer,
      };
    });
  }

  public resize(width: number, height: number): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    const buckets = Math.ceil(this.width / this.bucketSize) + 2;
    const next = new Float32Array(buckets);
    if (this.drift.length > 0) {
      next.set(this.drift.subarray(0, Math.min(this.drift.length, buckets)));
    }
    this.drift = next;
  }

  public triggerBuryDesktop(): void {
    this.buryActive = true;
    this.buryTimer = 7.5; // seconds of rapid snowfall accumulation
  }

  public triggerSnowplough(): void {
    this.buryActive = false;
    this.plough = { active: true, x: -200, speed: 7.5, spray: [] };
  }

  public getDriftHeightAt(x: number): number {
    const idx = Math.max(0, Math.min(this.drift.length - 1, Math.floor(x / this.bucketSize)));
    return this.drift[idx] ?? 0;
  }

  public clearDriftAround(x: number, radius: number, amount: number): void {
    const start = Math.max(0, Math.floor((x - radius) / this.bucketSize));
    const end = Math.min(this.drift.length - 1, Math.ceil((x + radius) / this.bucketSize));
    for (let i = start; i <= end; i++) {
      const dist = Math.abs(i * this.bucketSize - x);
      const factor = Math.max(0, 1 - dist / radius);
      this.drift[i] = Math.max(0, this.drift[i] - amount * factor);
    }
  }

  public spawnDroppedSnow(x: number, y: number, count: number): void {
    for (let i = 0; i < Math.min(count, 24); i++) {
      const target = this.flakes[Math.floor(Math.random() * this.flakes.length)];
      target.x = x + (Math.random() - 0.5) * 90;
      target.y = y + Math.random() * 12;
      target.vy = 2.4 + Math.random() * 2.0;
    }
  }

  public updateAndDraw(
    ctx: CanvasRenderingContext2D,
    settings: AppSettings,
    time: number,
    onBattery: boolean,
    fireplacePos: { x: number; y: number } | null
  ): void {
    const dt = 0.016;

    // Bury mode raises snow floor smoothly
    if (this.buryActive) {
      this.buryTimer -= dt;
      if (this.buryTimer <= 0) this.buryActive = false;
      const targetMax = this.height * 0.42;
      for (let i = 0; i < this.drift.length; i++) {
        const wave = Math.sin(i * 0.12 + time * 0.5) * 8;
        if (this.drift[i] < targetMax + wave) {
          this.drift[i] += 1.45;
        }
      }
    }

    // Fireplace melts nearby bottom drift
    if (settings.fireplace && fireplacePos && fireplacePos.y > this.height - 260) {
      this.clearDriftAround(fireplacePos.x, 140, 0.35);
    }

    // Smooth drift neighbors slightly
    for (let i = 1; i < this.drift.length - 1; i++) {
      this.drift[i] = this.drift[i] * 0.96 + (this.drift[i - 1] + this.drift[i + 1]) * 0.02;
    }

    // Draw falling snow
    if (settings.fallingSnow || this.buryActive) {
      const densityScale = (settings.batterySaver && onBattery ? 0.55 : 1) * (this.buryActive ? 1.4 : settings.snowIntensity);
      const activeCount = Math.min(this.flakes.length, Math.floor(this.flakes.length * Math.min(1, densityScale * 0.65)));

      const cx = this.width * 0.5;
      const cy = this.height * 0.5;

      for (let i = 0; i < activeCount; i++) {
        const f = this.flakes[i];

        if (settings.snowGlobe) {
          // Swirl around screen center
          const dx = f.x - cx;
          const dy = f.y - cy;
          const angle = Math.atan2(dy, dx) + 0.035;
          const dist = Math.max(30, Math.sqrt(dx * dx + dy * dy) * 0.996 + Math.sin(time * 2 + i) * 1.4);
          f.x = cx + Math.cos(angle) * dist;
          f.y = cy + Math.sin(angle) * dist;
        } else {
          f.y += f.vy * (0.75 + settings.snowIntensity * 0.45) * (this.buryActive ? 1.8 : 1);
          f.x += f.vx + settings.windStrength * 1.3 + Math.sin(time * 1.4 + i) * 0.25;
        }

        const bucket = Math.max(0, Math.min(this.drift.length - 1, Math.floor(f.x / this.bucketSize)));
        const floorY = this.height - (this.drift[bucket] ?? 0);

        if (f.y >= floorY) {
          if (this.drift[bucket] < 65) {
            this.drift[bucket] += 0.35;
          }
          f.y = -6;
          f.x = Math.random() * this.width;
        }
        if (f.x > this.width + 8) f.x = -8;
        if (f.x < -8) f.x = this.width + 8;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(244, 248, 255, ${f.alpha})`;
        ctx.fill();
      }
    }

    // Draw bottom snowdrift
    let hasDrift = false;
    for (let i = 0; i < this.drift.length; i++) {
      if (this.drift[i] > 0.5) {
        hasDrift = true;
        break;
      }
    }

    if (hasDrift) {
      ctx.beginPath();
      ctx.moveTo(0, this.height);
      for (let i = 0; i < this.drift.length; i++) {
        ctx.lineTo(i * this.bucketSize, this.height - this.drift[i]);
      }
      ctx.lineTo(this.width, this.height);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, this.height - 90, 0, this.height);
      grad.addColorStop(0, 'rgba(244, 248, 255, 0.95)');
      grad.addColorStop(1, 'rgba(210, 226, 245, 0.98)');
      ctx.fillStyle = grad;
      ctx.fill();
    }

    // Update & draw Snowplough
    if (this.plough.active) {
      this.plough.x += this.plough.speed;
      const bladeX = this.plough.x + 150;
      const cleared = this.getDriftHeightAt(bladeX);
      this.clearDriftAround(bladeX, 46, 200);

      if (cleared > 2 && Math.random() < 0.85) {
        for (let s = 0; s < 4; s++) {
          this.plough.spray.push({
            x: bladeX,
            y: this.height - 14 - Math.random() * Math.min(40, cleared),
            vx: 2 + Math.random() * 4,
            vy: -3 - Math.random() * 4.5,
            r: 2 + Math.random() * 3,
            life: 1,
          });
        }
      }

      this.drawSnowplough(ctx, this.plough.x, this.height);

      for (let i = this.plough.spray.length - 1; i >= 0; i--) {
        const p = this.plough.spray[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.22;
        p.life -= 0.03;
        if (p.life <= 0) {
          this.plough.spray.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(244, 248, 255, ${p.life})`;
        ctx.fill();
      }

      if (this.plough.x > this.width + 240) {
        this.plough.active = false;
      }
    }
  }

  private drawSnowplough(ctx: CanvasRenderingContext2D, x: number, screenH: number): void {
    if (this.ploughImg && this.ploughImg.complete && this.ploughImg.naturalWidth > 0) {
      const targetH = 128;
      const targetW = (this.ploughImg.naturalWidth / this.ploughImg.naturalHeight) * targetH;
      const drawY = screenH - targetH - 4;
      ctx.save();
      // Subtle headlight glow ahead of truck
      const beam = ctx.createLinearGradient(x + targetW * 0.8, drawY + targetH * 0.65, x + targetW + 170, drawY + targetH * 0.75);
      beam.addColorStop(0, 'rgba(254, 240, 138, 0.35)');
      beam.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(x + targetW * 0.85, drawY + targetH * 0.58);
      ctx.lineTo(x + targetW + 170, drawY + targetH * 0.35);
      ctx.lineTo(x + targetW + 170, drawY + targetH);
      ctx.closePath();
      ctx.fill();

      ctx.drawImage(this.ploughImg, x, drawY, targetW, targetH);
      ctx.restore();
      return;
    }
    const baseY = screenH - 16;
    ctx.save();
    ctx.translate(x, baseY);

    // Headlight beam
    const beam = ctx.createLinearGradient(120, -34, 290, -10);
    beam.addColorStop(0, 'rgba(254, 240, 138, 0.48)');
    beam.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(116, -34);
    ctx.lineTo(290, -68);
    ctx.lineTo(290, 14);
    ctx.lineTo(116, -20);
    ctx.closePath();
    ctx.fill();

    // Exhaust stack
    ctx.fillStyle = '#475569';
    ctx.fillRect(58, -96, 6, 36);

    // Truck cargo bed (salt spreader)
    const bedGrad = ctx.createLinearGradient(0, -60, 0, -12);
    bedGrad.addColorStop(0, '#f97316');
    bedGrad.addColorStop(1, '#c2410c');
    ctx.fillStyle = bedGrad;
    ctx.beginPath();
    ctx.roundRect(0, -58, 66, 42, 6);
    ctx.fill();

    // Snow pile in truck bed
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(6, -58);
    ctx.quadraticCurveTo(33, -72, 60, -58);
    ctx.closePath();
    ctx.fill();

    // Cab
    const cabGrad = ctx.createLinearGradient(66, -86, 66, -16);
    cabGrad.addColorStop(0, '#fb923c');
    cabGrad.addColorStop(1, '#ea580c');
    ctx.fillStyle = cabGrad;
    ctx.beginPath();
    ctx.roundRect(66, -86, 52, 70, [10, 14, 4, 4]);
    ctx.fill();

    // Windshield
    ctx.fillStyle = 'rgba(186, 230, 253, 0.88)';
    ctx.beginPath();
    ctx.roundRect(78, -78, 34, 26, [4, 10, 2, 2]);
    ctx.fill();

    // Front grille & headlight
    ctx.fillStyle = '#334155';
    ctx.fillRect(114, -46, 5, 26);
    ctx.fillStyle = '#fef08a';
    ctx.shadowColor = '#fef08a';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(116, -28, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Rotating amber roof beacon
    const pulse = 0.6 + 0.4 * Math.sin(performance.now() * 0.02);
    ctx.fillStyle = `rgba(253, 224, 71, ${pulse})`;
    ctx.shadowColor = '#facc15';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(88, -92, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Hydraulic arm + curved steel plough blade
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(114, -22);
    ctx.lineTo(136, -16);
    ctx.stroke();

    const bladeGrad = ctx.createLinearGradient(130, -52, 174, 12);
    bladeGrad.addColorStop(0, '#facc15');
    bladeGrad.addColorStop(1, '#eab308');
    ctx.fillStyle = bladeGrad;
    ctx.beginPath();
    ctx.moveTo(130, -50);
    ctx.quadraticCurveTo(176, -22, 172, 14);
    ctx.lineTo(130, 14);
    ctx.quadraticCurveTo(142, -16, 130, -50);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Heavy treaded wheels
    for (const wx of [24, 92]) {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(wx, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.arc(wx, 0, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
