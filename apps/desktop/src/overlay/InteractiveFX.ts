import { WINTER_WALLPAPERS, type AppSettings, type WindowRect } from '@winterdesk/shared';
import type { SoundEngine } from './SoundEngine';

interface Ember {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  size: number;
}

interface Snowball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  color: string;
}

interface SantaState {
  active: boolean;
  x: number;
  y: number;
  speed: number;
  dropped: boolean;
}

interface GiftBox {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  landed: boolean;
  bobOffset: number;
}

interface Snowman {
  x: number;
  y: number;
  radius: number;
  complete: boolean;
}

export class InteractiveFX {
  private width = 1920;
  private height = 1080;

  // Fireplace
  public fireplacePos: { x: number; y: number } = { x: 220, y: 840 };
  private draggingFireplace = false;
  private dragOffset = { x: 0, y: 0 };
  private embers: Ember[] = [];

  // Santa & Present
  private santa: SantaState = { active: false, x: -240, y: 110, speed: 4.5, dropped: false };
  private gift: GiftBox = { active: false, x: 0, y: 0, vy: 0, landed: false, bobOffset: 0 };
  private nextSantaAt = performance.now() + 28000;

  // Snowballs & Bursts
  private snowballs: Snowball[] = [];
  private bursts: BurstParticle[] = [];

  // Scrapeable Frost
  private frostCanvas: HTMLCanvasElement;
  private frostCtx: CanvasRenderingContext2D;
  private frostAmount = 0;

  // Snowman (Hold Alt + Drag)
  private activeSnowballRoll: { x: number; y: number; r: number } | null = null;
  private snowmen: Snowman[] = [];

  // Lightning
  private lightningAlpha = 0;
  private nextLightningAt = performance.now() + 9000;
  private santaImg: HTMLImageElement | null = null;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.fireplacePos = { x: Math.min(240, width * 0.2), y: height - 150 };
    if (typeof Image !== 'undefined') {
      const img = new Image();
      img.src = './sprites/santa-sleigh.png';
      this.santaImg = img;
    }

    this.frostCanvas = document.createElement('canvas');
    this.frostCanvas.width = width;
    this.frostCanvas.height = height;
    this.frostCtx = this.frostCanvas.getContext('2d')!;
  }

  public resize(width: number, height: number): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.frostCanvas.width = this.width;
    this.frostCanvas.height = this.height;
    this.fireplacePos.x = Math.min(this.width - 90, Math.max(90, this.fireplacePos.x));
    this.fireplacePos.y = Math.min(this.height - 90, Math.max(90, this.fireplacePos.y));
  }

  public triggerSanta(sound: SoundEngine): void {
    this.santa = {
      active: true,
      x: -240,
      y: Math.max(70, Math.min(160, this.height * 0.14)),
      speed: 5.2,
      dropped: false,
    };
    sound.playSleighBells();
  }

  public triggerSnowballFight(sound: SoundEngine): void {
    for (let i = 0; i < 6; i++) {
      const fromLeft = i % 2 === 0;
      this.snowballs.push({
        x: fromLeft ? -20 : this.width + 20,
        y: 120 + Math.random() * (this.height * 0.55),
        vx: (fromLeft ? 1 : -1) * (10 + Math.random() * 6),
        vy: -3.5 - Math.random() * 2.5,
        r: 9 + Math.random() * 5,
      });
    }
    sound.playSnowballPop();
  }

  public triggerFrost(): void {
    this.frostAmount = 1;
    const ctx = this.frostCtx;
    ctx.clearRect(0, 0, this.width, this.height);
    const grad = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.5,
      Math.min(this.width, this.height) * 0.12,
      this.width * 0.5,
      this.height * 0.5,
      Math.max(this.width, this.height) * 0.72
    );
    grad.addColorStop(0, 'rgba(210, 232, 255, 0.18)');
    grad.addColorStop(0.55, 'rgba(210, 232, 255, 0.52)');
    grad.addColorStop(1, 'rgba(232, 245, 255, 0.88)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle crystalline ice needles around borders
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 120; i++) {
      const edge = i % 4;
      const sx = edge === 0 ? 0 : edge === 1 ? this.width : Math.random() * this.width;
      const sy = edge === 2 ? 0 : edge === 3 ? this.height : Math.random() * this.height;
      const ang = Math.atan2(this.height * 0.5 - sy, this.width * 0.5 - sx) + (Math.random() - 0.5) * 0.8;
      const len = 35 + Math.random() * 90;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
      ctx.stroke();
    }
  }

  public isPointInteractive(x: number, y: number, settings: AppSettings): boolean {
    // Frost scrapes via forwarded mousemove while clicks pass straight through!
    if (settings.fireplace) {
      if (Math.abs(x - this.fireplacePos.x) < 75 && Math.abs(y - this.fireplacePos.y) < 75) {
        return true;
      }
    }
    if (this.gift.active) {
      if (Math.abs(x - this.gift.x) < 34 && Math.abs(y - this.gift.y) < 34) {
        return true;
      }
    }
    return this.draggingFireplace;
  }

  public handlePointerDown(
    x: number,
    y: number,
    altKey: boolean,
    settings: AppSettings,
    onUnlockSecret: (wallpaperId: string) => void,
    sound: SoundEngine
  ): void {
    if (this.gift.active && Math.abs(x - this.gift.x) < 36 && Math.abs(y - this.gift.y) < 36) {
      this.gift.active = false;
      this.spawnBurst(this.gift.x, this.gift.y, '#f4c27e', 28);
      sound.playSleighBells();
      const secrets = WINTER_WALLPAPERS.filter((w) => w.secret);
      const locked = secrets.filter((w) => !settings.unlockedWallpapers.includes(w.id));
      const pick = locked[0] ?? secrets[0];
      if (pick) onUnlockSecret(pick.id);
      return;
    }

    if (settings.fireplace && Math.abs(x - this.fireplacePos.x) < 75 && Math.abs(y - this.fireplacePos.y) < 75) {
      this.draggingFireplace = true;
      this.dragOffset = { x: x - this.fireplacePos.x, y: y - this.fireplacePos.y };
      return;
    }

    if (altKey) {
      this.activeSnowballRoll = { x, y, r: 10 };
    }
  }

  public handlePointerMove(x: number, y: number, altKey: boolean, settings: AppSettings): void {
    if (this.draggingFireplace) {
      this.fireplacePos = {
        x: Math.min(this.width - 75, Math.max(75, x - this.dragOffset.x)),
        y: Math.min(this.height - 75, Math.max(75, y - this.dragOffset.y)),
      };
    }

    if (settings.frostActive && this.frostAmount > 0.05) {
      this.frostCtx.save();
      this.frostCtx.globalCompositeOperation = 'destination-out';
      const grad = this.frostCtx.createRadialGradient(x, y, 8, x, y, 52);
      grad.addColorStop(0, 'rgba(0,0,0,1)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      this.frostCtx.fillStyle = grad;
      this.frostCtx.beginPath();
      this.frostCtx.arc(x, y, 52, 0, Math.PI * 2);
      this.frostCtx.fill();
      this.frostCtx.restore();
    }

    if (altKey && this.activeSnowballRoll) {
      const dist = Math.hypot(x - this.activeSnowballRoll.x, y - this.activeSnowballRoll.y);
      this.activeSnowballRoll.x = x;
      this.activeSnowballRoll.y = y;
      this.activeSnowballRoll.r = Math.min(36, this.activeSnowballRoll.r + dist * 0.08);
    }
  }

  public handlePointerUp(): void {
    this.draggingFireplace = false;
    if (this.activeSnowballRoll) {
      if (this.activeSnowballRoll.r >= 18) {
        this.snowmen.push({
          x: this.activeSnowballRoll.x,
          y: this.height - 14,
          radius: this.activeSnowballRoll.r,
          complete: true,
        });
        if (this.snowmen.length > 5) this.snowmen.shift();
      }
      this.activeSnowballRoll = null;
    }
  }

  private spawnBurst(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.5 + Math.random() * 5.2;
      this.bursts.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.5,
        r: 2 + Math.random() * 3,
        life: 1,
        color,
      });
    }
  }

  public updateAndDraw(
    ctx: CanvasRenderingContext2D,
    settings: AppSettings,
    windows: WindowRect[],
    time: number,
    sound: SoundEngine
  ): void {
    const now = performance.now();

    // Periodic Santa Visits
    if (settings.santaVisits && !this.santa.active && now > this.nextSantaAt) {
      this.nextSantaAt = now + 45000 + Math.random() * 35000;
      this.triggerSanta(sound);
    }

    // Lightning flashes
    if (settings.lightning) {
      if (now > this.nextLightningAt) {
        this.lightningAlpha = 0.45;
        this.nextLightningAt = now + 7000 + Math.random() * 11000;
        sound.playThunder();
      }
      if (this.lightningAlpha > 0.01) {
        ctx.fillStyle = `rgba(215, 232, 255, ${this.lightningAlpha})`;
        ctx.fillRect(0, 0, this.width, this.height);
        this.lightningAlpha *= 0.86;
      }
    }

    // Rolled Snowmen
    for (const sm of this.snowmen) {
      this.drawSnowman(ctx, sm);
    }
    if (this.activeSnowballRoll) {
      ctx.beginPath();
      ctx.arc(this.activeSnowballRoll.x, this.activeSnowballRoll.y, this.activeSnowballRoll.r, 0, Math.PI * 2);
      ctx.fillStyle = '#f4f8ff';
      ctx.fill();
    }

    // Snowballs
    for (let i = this.snowballs.length - 1; i >= 0; i--) {
      const sb = this.snowballs[i];
      sb.x += sb.vx;
      sb.y += sb.vy;
      sb.vy += 0.22;

      ctx.beginPath();
      ctx.arc(sb.x, sb.y, sb.r, 0, Math.PI * 2);
      ctx.fillStyle = '#f8fbff';
      ctx.shadowColor = 'rgba(200, 225, 255, 0.8)';
      ctx.shadowBlur = 8;
      ctx.fill();
      ctx.shadowBlur = 0;

      let hit = false;
      for (const w of windows) {
        if (sb.x >= w.x && sb.x <= w.x + w.width && sb.y >= w.y && sb.y <= w.y + w.height) {
          hit = true;
          break;
        }
      }
      if (hit || sb.y > this.height || sb.x < -60 || sb.x > this.width + 60) {
        this.spawnBurst(sb.x, sb.y, '#f4f8ff', 16);
        sound.playSnowballPop();
        this.snowballs.splice(i, 1);
      }
    }

    // Santa Sleigh
    if (this.santa.active) {
      this.santa.x += this.santa.speed;
      const bobY = this.santa.y + Math.sin(time * 3) * 10;
      this.drawSantaSleigh(ctx, this.santa.x, bobY);

      if (!this.santa.dropped && this.santa.x > this.width * 0.35 && this.santa.x < this.width * 0.75) {
        this.santa.dropped = true;
        this.gift = { active: true, x: this.santa.x, y: bobY + 18, vy: 1.5, landed: false, bobOffset: 0 };
      }
      if (this.santa.x > this.width + 260) {
        this.santa.active = false;
      }
    }

    // Gift Box from Santa
    if (this.gift.active) {
      if (!this.gift.landed) {
        this.gift.y += this.gift.vy;
        this.gift.vy = Math.min(6, this.gift.vy + 0.14);

        const targetWin = windows.find(
          (w) => this.gift.x >= w.x + 20 && this.gift.x <= w.x + w.width - 20 && this.gift.y >= w.y - 16 && this.gift.y <= w.y + 18
        );
        if (targetWin) {
          this.gift.y = targetWin.y - 16;
          this.gift.landed = true;
        } else if (this.gift.y >= this.height - 26) {
          this.gift.y = this.height - 26;
          this.gift.landed = true;
        }
      }
      this.drawGiftBox(ctx, this.gift.x, this.gift.y, time);
    }

    // Draggable Fireplace
    if (settings.fireplace) {
      this.drawFireplace(ctx, this.fireplacePos.x, this.fireplacePos.y, time);
    }

    // Frost overlay
    if (settings.frostActive && this.frostAmount > 0.02) {
      ctx.drawImage(this.frostCanvas, 0, 0);
    }

    // Particle bursts
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const p = this.bursts[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.16;
      p.life -= 0.028;
      if (p.life <= 0) {
        this.bursts.splice(i, 1);
        continue;
      }
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.life;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  private drawFireplace(ctx: CanvasRenderingContext2D, x: number, y: number, time: number): void {
    ctx.save();
    ctx.translate(x, y);

    // Warm melt glow
    const glow = ctx.createRadialGradient(0, -10, 12, 0, -10, 160);
    glow.addColorStop(0, 'rgba(247, 154, 62, 0.36)');
    glow.addColorStop(1, 'rgba(247, 154, 62, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -10, 160, 0, Math.PI * 2);
    ctx.fill();

    // Hearthstone frame
    ctx.fillStyle = 'rgba(26, 22, 24, 0.92)';
    ctx.strokeStyle = 'rgba(244, 194, 126, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-56, -54, 112, 86, 14);
    ctx.fill();
    ctx.stroke();

    // Mantelpiece
    ctx.fillStyle = '#4a2c1d';
    ctx.beginPath();
    ctx.roundRect(-64, -62, 128, 14, 5);
    ctx.fill();

    // Firebox opening
    ctx.fillStyle = '#0d090a';
    ctx.beginPath();
    ctx.roundRect(-40, -38, 80, 62, [28, 28, 6, 6]);
    ctx.fill();

    // Logs
    ctx.fillStyle = '#3b2216';
    ctx.beginPath();
    ctx.roundRect(-28, 8, 56, 11, 5);
    ctx.fill();

    // Animated flames
    for (let f = 0; f < 3; f++) {
      const sway = Math.sin(time * 8 + f * 2) * 5;
      const fh = 32 + Math.sin(time * 11 + f) * 7;
      ctx.beginPath();
      ctx.moveTo(-18 + f * 12, 12);
      ctx.quadraticCurveTo(-8 + f * 10 + sway, 12 - fh, 2 + f * 10, 12);
      ctx.fillStyle = f === 1 ? '#fde047' : '#f97316';
      ctx.globalAlpha = 0.85;
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Rising embers
    if (Math.random() < 0.35) {
      this.embers.push({
        x: (Math.random() - 0.5) * 32,
        y: 2,
        vx: (Math.random() - 0.5) * 0.7,
        vy: -0.9 - Math.random() * 1.1,
        life: 1,
        size: 1.5 + Math.random() * 1.5,
      });
    }
    for (let i = this.embers.length - 1; i >= 0; i--) {
      const e = this.embers[i];
      e.x += e.vx;
      e.y += e.vy;
      e.life -= 0.025;
      if (e.life <= 0) {
        this.embers.splice(i, 1);
        continue;
      }
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(253, 224, 71, ${e.life})`;
      ctx.fill();
    }

    ctx.restore();
  }

  private drawSantaSleigh(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    ctx.save();
    ctx.translate(x, y);

    // Golden magic stardust trail
    for (let t = 1; t <= 10; t++) {
      ctx.beginPath();
      ctx.arc(-t * 14, Math.sin(t * 0.9) * 5, Math.max(0.8, 3.6 - t * 0.3), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(244, 194, 126, ${0.75 - t * 0.065})`;
      ctx.fill();
    }

    if (this.santaImg && this.santaImg.complete && this.santaImg.naturalWidth > 0) {
      const targetH = 115;
      const targetW = (this.santaImg.naturalWidth / this.santaImg.naturalHeight) * targetH;
      ctx.drawImage(this.santaImg, -targetW * 0.35, -targetH * 0.55, targetW, targetH);
      ctx.restore();
      return;
    }

    // Toy sack in back of sleigh
    ctx.fillStyle = '#7c2d12';
    ctx.beginPath();
    ctx.ellipse(-26, -15, 13, 12, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // Santa coat, beard & hat
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.roundRect(-14, -24, 16, 16, 6);
    ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(-5, -28, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff'; // beard
    ctx.beginPath();
    ctx.arc(-3, -24, 5, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#dc2626'; // hat
    ctx.beginPath();
    ctx.moveTo(-11, -31);
    ctx.lineTo(-2, -41);
    ctx.lineTo(2, -31);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-2, -41, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Curved ornate sleigh body
    const sleighGrad = ctx.createLinearGradient(-36, -20, 22, 10);
    sleighGrad.addColorStop(0, '#b91c1c');
    sleighGrad.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = sleighGrad;
    ctx.beginPath();
    ctx.moveTo(-38, -16);
    ctx.quadraticCurveTo(-34, 10, -10, 10);
    ctx.lineTo(20, 10);
    ctx.quadraticCurveTo(28, -4, 18, -12);
    ctx.quadraticCurveTo(4, -2, -16, -16);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#f4c27e';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Gold sleigh runners
    ctx.strokeStyle = '#f4c27e';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-40, 15);
    ctx.lineTo(24, 15);
    ctx.quadraticCurveTo(36, 15, 34, 4);
    ctx.stroke();

    // Reins
    ctx.strokeStyle = 'rgba(244, 194, 126, 0.7)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(16, -8);
    ctx.lineTo(132, -12);
    ctx.stroke();

    // 3 Galloping Reindeer with antlers
    const gallops = [56, 92, 128];
    gallops.forEach((rx, idx) => {
      const bob = Math.sin(performance.now() * 0.012 + idx * 1.4) * 3;
      ctx.save();
      ctx.translate(rx, -6 + bob);

      // Body
      ctx.fillStyle = '#78482c';
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 6.5, -0.1, 0, Math.PI * 2);
      ctx.fill();

      // Legs
      ctx.strokeStyle = '#623a22';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-7, 4);
      ctx.lineTo(-11, 13);
      ctx.moveTo(7, 4);
      ctx.lineTo(12, 12);
      ctx.stroke();

      // Neck & head
      ctx.fillStyle = '#78482c';
      ctx.beginPath();
      ctx.ellipse(11, -8, 5.5, 4, -0.25, 0, Math.PI * 2);
      ctx.fill();

      // Antlers
      ctx.strokeStyle = '#d6b48c';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(9, -11);
      ctx.lineTo(6, -19);
      ctx.moveTo(6, -15);
      ctx.lineTo(11, -17);
      ctx.stroke();

      // Rudolph's glowing red nose on lead reindeer
      if (idx === 2) {
        ctx.fillStyle = '#ef4444';
        ctx.shadowColor = '#ef4444';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(17, -9, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      ctx.restore();
    });

    ctx.restore();
  }

  private drawGiftBox(ctx: CanvasRenderingContext2D, x: number, y: number, time: number): void {
    ctx.save();
    ctx.translate(x, y + Math.sin(time * 4) * 2);
    ctx.shadowColor = 'rgba(244, 194, 126, 0.7)';
    ctx.shadowBlur = 16;

    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.roundRect(-14, -14, 28, 28, 5);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.fillStyle = '#f4c27e';
    ctx.fillRect(-3, -14, 6, 28);
    ctx.fillRect(-14, -3, 28, 6);
    ctx.restore();
  }

  private drawSnowman(ctx: CanvasRenderingContext2D, sm: Snowman): void {
    const r1 = sm.radius;
    const r2 = r1 * 0.72;
    const r3 = r1 * 0.5;
    ctx.save();
    ctx.fillStyle = '#f4f8ff';
    ctx.shadowColor = 'rgba(10, 19, 34, 0.35)';
    ctx.shadowBlur = 10;

    // 3 stacked snowballs
    ctx.beginPath();
    ctx.arc(sm.x, sm.y - r1, r1, 0, Math.PI * 2);
    ctx.arc(sm.x, sm.y - r1 * 2 - r2 * 0.65, r2, 0, Math.PI * 2);
    ctx.arc(sm.x, sm.y - r1 * 2 - r2 * 1.45 - r3 * 0.65, r3, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    const headY = sm.y - r1 * 2 - r2 * 1.45 - r3 * 0.65;
    // Scarf
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.roundRect(sm.x - r3 * 0.9, headY + r3 * 0.65, r3 * 1.8, 6, 3);
    ctx.fill();

    // Carrot nose
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(sm.x, headY);
    ctx.lineTo(sm.x + r3 * 0.85, headY + 2);
    ctx.lineTo(sm.x, headY + 4);
    ctx.closePath();
    ctx.fill();

    // Top hat
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(sm.x - r3 * 0.9, headY - r3 * 0.95, r3 * 1.8, 4);
    ctx.fillRect(sm.x - r3 * 0.55, headY - r3 * 1.75, r3 * 1.1, r3 * 0.85);
    ctx.restore();
  }
}
