import type { AppSettings, WeatherCondition } from '@winterdesk/shared';

interface RainDrop {
  x: number;
  y: number;
  len: number;
  vy: number;
}

interface ShootingStar {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

export class WeatherFX {
  private drops: RainDrop[] = [];
  private star: ShootingStar = { active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0 };
  private nextStarAt = performance.now() + 4500;

  constructor(width: number, height: number) {
    this.drops = Array.from({ length: 140 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      len: 12 + Math.random() * 14,
      vy: 11 + Math.random() * 6,
    }));
  }

  public updateAndDraw(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    settings: AppSettings,
    activeCondition: WeatherCondition | null,
    time: number
  ): void {
    const cond = settings.manualWeather ?? (settings.liveWeather ? activeCondition : null);
    if (!cond) return;

    if (cond === 'rain' || cond === 'storm') {
      ctx.save();
      ctx.strokeStyle = 'rgba(180, 215, 255, 0.36)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (const d of this.drops) {
        d.y += d.vy;
        d.x += settings.windStrength * 3.5;
        if (d.y > height + 20) {
          d.y = -20;
          d.x = Math.random() * width;
        }
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x + settings.windStrength * 3, d.y + d.len);
      }
      ctx.stroke();
      ctx.restore();
    }

    if (cond === 'fog') {
      ctx.save();
      for (let i = 0; i < 3; i++) {
        const fx = ((time * (14 + i * 6)) % (width + 400)) - 200;
        const fy = height * (0.25 + i * 0.25);
        const grad = ctx.createRadialGradient(fx, fy, 40, fx, fy, 340);
        grad.addColorStop(0, 'rgba(210, 224, 242, 0.14)');
        grad.addColorStop(1, 'rgba(210, 224, 242, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }
      ctx.restore();
    }

    if (cond === 'clear_night') {
      const now = performance.now();
      if (!this.star.active && now > this.nextStarAt) {
        this.star = {
          active: true,
          x: width * (0.15 + Math.random() * 0.6),
          y: height * (0.06 + Math.random() * 0.2),
          vx: 13,
          vy: 5.5,
          life: 1,
        };
        this.nextStarAt = now + 5000 + Math.random() * 7000;
      }

      if (this.star.active) {
        this.star.x += this.star.vx;
        this.star.y += this.star.vy;
        this.star.life -= 0.032;
        if (this.star.life <= 0) {
          this.star.active = false;
        } else {
          ctx.save();
          const grad = ctx.createLinearGradient(
            this.star.x - this.star.vx * 4,
            this.star.y - this.star.vy * 4,
            this.star.x,
            this.star.y
          );
          grad.addColorStop(0, 'rgba(244, 194, 126, 0)');
          grad.addColorStop(1, `rgba(255, 244, 214, ${this.star.life})`);
          ctx.strokeStyle = grad;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(this.star.x - this.star.vx * 4, this.star.y - this.star.vy * 4);
          ctx.lineTo(this.star.x, this.star.y);
          ctx.stroke();
          ctx.restore();
        }
      }
    }
  }
}
