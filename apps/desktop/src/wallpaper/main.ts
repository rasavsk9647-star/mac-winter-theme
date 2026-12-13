import { WINTER_WALLPAPERS } from '@winterdesk/shared';

const params = new URLSearchParams(window.location.search);
const wallpaperId = params.get('id') || WINTER_WALLPAPERS[0].id;
const item = WINTER_WALLPAPERS.find((w) => w.id === wallpaperId) ?? WINTER_WALLPAPERS[0];

const canvas = document.getElementById('canvas') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;

const bgImg = new Image();
bgImg.src = `./wallpapers/${item.id}.jpg`;

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resize();
window.addEventListener('resize', resize);

const stars = Array.from({ length: 70 }, () => ({
  x: Math.random(),
  y: Math.random() * 0.65,
  r: 0.8 + Math.random() * 1.4,
  phase: Math.random() * Math.PI * 2,
}));

const flakes = Array.from({ length: 110 }, () => ({
  x: Math.random() * window.innerWidth,
  y: Math.random() * window.innerHeight,
  r: 1 + Math.random() * 2.4,
  vy: 0.45 + Math.random() * 1.0,
}));

let time = 0;
function loop() {
  requestAnimationFrame(loop);
  time += 0.016;
  const w = canvas.width;
  const h = canvas.height;

  if (bgImg.complete && bgImg.naturalWidth > 0) {
    const scale = Math.max(w / bgImg.naturalWidth, h / bgImg.naturalHeight);
    const dw = bgImg.naturalWidth * scale;
    const dh = bgImg.naturalHeight * scale;
    ctx.drawImage(bgImg, (w - dw) * 0.5, (h - dh) * 0.5, dw, dh);
  } else {
    const [c1, c2, c3] = item.palette;
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, c1);
    sky.addColorStop(0.55, c2);
    sky.addColorStop(1, c3);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 24) {
      const hill = h * 0.7 + Math.sin(x * 0.004) * 34 + Math.cos(x * 0.011) * 14;
      ctx.lineTo(x, hill);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fillStyle = 'rgba(232, 240, 252, 0.86)';
    ctx.fill();
  }

  if (item.effectHint === 'aurora') {
    const grad = ctx.createRadialGradient(
      w * (0.5 + Math.sin(time * 0.25) * 0.15),
      h * 0.28,
      20,
      w * 0.5,
      h * 0.28,
      w * 0.55
    );
    grad.addColorStop(0, 'rgba(72, 219, 178, 0.22)');
    grad.addColorStop(1, 'rgba(72, 219, 178, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  for (const s of stars) {
    const alpha = 0.3 + 0.5 * Math.sin(time * 1.6 + s.phase);
    ctx.beginPath();
    ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(245, 236, 221, ${alpha})`;
    ctx.fill();
  }

  for (const f of flakes) {
    f.y += f.vy;
    f.x += Math.sin(time + f.y * 0.01) * 0.35;
    if (f.y > h) {
      f.y = -4;
      f.x = Math.random() * w;
    }
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(244, 248, 255, 0.72)';
    ctx.fill();
  }
}

requestAnimationFrame(loop);
