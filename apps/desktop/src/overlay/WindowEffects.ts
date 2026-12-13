import type { AppSettings, WindowRect } from '@winterdesk/shared';
import type { SnowEngine } from './SnowEngine';

interface WindowSnowState {
  snowDepth: number; // 0..14
  lastX: number;
  lastY: number;
  lastDir: number;
  shakeScore: number;
  lastShakeAt: number;
}

export class WindowEffects {
  private states = new Map<string, WindowSnowState>();

  public updateAndDraw(
    ctx: CanvasRenderingContext2D,
    windows: WindowRect[],
    settings: AppSettings,
    time: number,
    screenH: number,
    snowEngine: SnowEngine,
    fireplacePos: { x: number; y: number } | null
  ): void {
    const activeHwnds = new Set<string>();
    const now = performance.now();

    for (const win of windows) {
      activeHwnds.add(win.hwnd);
      let st = this.states.get(win.hwnd);
      if (!st) {
        st = {
          snowDepth: settings.snowOnWindows ? 6 : 0,
          lastX: win.x,
          lastY: win.y,
          lastDir: 0,
          shakeScore: 0,
          lastShakeAt: 0,
        };
        this.states.set(win.hwnd, st);
      }

      // Detect rapid horizontal shake to drop snowcap
      const dx = win.x - st.lastX;
      if (Math.abs(dx) > 10) {
        const dir = Math.sign(dx);
        if (st.lastDir !== 0 && dir !== st.lastDir && now - st.lastShakeAt < 420) {
          st.shakeScore += 1;
        }
        st.lastDir = dir;
        st.lastShakeAt = now;
      } else if (now - st.lastShakeAt > 480) {
        st.shakeScore = Math.max(0, st.shakeScore - 0.2);
      }

      if (st.shakeScore >= 2.5 && st.snowDepth > 1.5) {
        snowEngine.spawnDroppedSnow(win.x + win.width * 0.5, win.y, 18);
        st.snowDepth = 0;
        st.shakeScore = 0;
      }

      st.lastX = win.x;
      st.lastY = win.y;

      if (win.y < -10 || win.y > screenH - 12) continue;

      // Grow snowcap gradually when fallingSnow & snowOnWindows are on
      if (settings.snowOnWindows) {
        if (settings.fallingSnow && st.snowDepth < 18) {
          st.snowDepth = Math.min(18, st.snowDepth + 0.022 * settings.snowIntensity);
        }

        // Melt if fireplace is nearby
        if (settings.fireplace && fireplacePos) {
          const cx = win.x + win.width * 0.5;
          const dist = Math.hypot(cx - fireplacePos.x, win.y - fireplacePos.y);
          if (dist < 240) {
            st.snowDepth = Math.max(0, st.snowDepth - 0.09);
          }
        }

        if (st.snowDepth > 0.6) {
          this.drawSnowcap(ctx, win, st.snowDepth);
        }
      }

      // Twinkling Christmas lights along top edge
      if (settings.christmasLights) {
        this.drawLights(ctx, win, time);
      }
    }

    // Prune closed windows
    for (const key of this.states.keys()) {
      if (!activeHwnds.has(key)) {
        this.states.delete(key);
      }
    }
  }

  private drawSnowcap(ctx: CanvasRenderingContext2D, win: WindowRect, depth: number): void {
    const startX = win.x + 6;
    const endX = win.x + win.width - 6;
    const w = endX - startX;
    if (w < 24) return;

    ctx.save();
    // Soft drop shadow onto window titlebar
    ctx.shadowColor = 'rgba(8, 16, 30, 0.35)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;

    ctx.beginPath();
    ctx.moveTo(startX, win.y + 3);
    const segments = Math.max(6, Math.floor(w / 22));
    for (let i = 0; i <= segments; i++) {
      const px = startX + (w * i) / segments;
      const edgeTaper = Math.sin((i / segments) * Math.PI);
      const mound = Math.sin(i * 1.7 + win.x * 0.015) * 3.2;
      ctx.lineTo(px, win.y - depth * (0.35 + 0.65 * edgeTaper) + mound);
    }
    ctx.lineTo(endX, win.y + 3);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, win.y - depth - 4, 0, win.y + 4);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
    grad.addColorStop(0.65, 'rgba(232, 242, 255, 0.94)');
    grad.addColorStop(1, 'rgba(195, 218, 245, 0.82)');
    ctx.fillStyle = grad;
    ctx.fill();

    // Subtle icy rim highlight
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  private drawLights(ctx: CanvasRenderingContext2D, win: WindowRect, time: number): void {
    const startX = win.x + 14;
    const endX = win.x + win.width - 14;
    if (endX - startX < 30) return;

    const spacing = 28;
    const colors = ['#f7c27a', '#ff6b6b', '#6ee7b7', '#7dd3fc'];

    // Subtle dark wire
    ctx.save();
    ctx.strokeStyle = 'rgba(20, 30, 48, 0.7)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let lx = startX; lx <= endX; lx += 8) {
      const sag = Math.sin(((lx - startX) / spacing) * Math.PI) * 3.5;
      if (lx === startX) ctx.moveTo(lx, win.y + 1 + sag);
      else ctx.lineTo(lx, win.y + 1 + sag);
    }
    ctx.stroke();

    for (let lx = startX, idx = 0; lx <= endX; lx += spacing, idx++) {
      const sag = Math.sin(((lx - startX) / spacing) * Math.PI) * 3.5;
      const twinkle = 0.52 + 0.48 * Math.sin(time * 3.4 + idx * 1.4);
      const color = colors[idx % colors.length];
      ctx.beginPath();
      ctx.arc(lx, win.y + 4 + sag, 3.3, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.globalAlpha = twinkle;
      ctx.shadowColor = color;
      ctx.shadowBlur = 12;
      ctx.fill();
    }
    ctx.restore();
  }
}
