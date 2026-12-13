import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import koffi from 'koffi';
import { WINTER_WALLPAPERS } from '@winterdesk/shared';

const user32 = koffi.load('user32.dll');

const SystemParametersInfoW = user32.func(
  'bool __stdcall SystemParametersInfoW(uint32_t uiAction, uint32_t uiParam, uint16_t *pvParam, uint32_t fWinIni)'
);
const FindWindowW = user32.func(
  'uintptr_t __stdcall FindWindowW(const uint16_t *lpClassName, const uint16_t *lpWindowName)'
);
const FindWindowExW = user32.func(
  'uintptr_t __stdcall FindWindowExW(uintptr_t hWndParent, uintptr_t hWndChildAfter, const uint16_t *lpszClass, const uint16_t *lpszWindow)'
);
const SendMessageTimeoutW = user32.func(
  'intptr_t __stdcall SendMessageTimeoutW(uintptr_t hWnd, uint32_t Msg, uintptr_t wParam, intptr_t lParam, uint32_t fuFlags, uint32_t uTimeout, _Out_ uintptr_t *lpdwResult)'
);
const SetParent = user32.func('uintptr_t __stdcall SetParent(uintptr_t hWndChild, uintptr_t hWndNewParent)');
const SetWindowPos = user32.func(
  'bool __stdcall SetWindowPos(uintptr_t hWnd, uintptr_t hWndInsertAfter, int X, int Y, int cx, int cy, uint32_t uFlags)'
);

const SWP_NOSIZE = 0x0001;
const SWP_NOMOVE = 0x0002;
const SWP_NOACTIVATE = 0x0010;
const HWND_BOTTOM = 1;

const SPI_GETDESKWALLPAPER = 0x0073;
const SPI_SETDESKWALLPAPER = 0x0014;
const SPIF_UPDATEINIFILE = 0x01;
const SPIF_SENDCHANGE = 0x02;

function toUtf16(str: string): Uint16Array {
  const buf = Buffer.from(`${str}\0`, 'utf16le');
  return new Uint16Array(buf.buffer, buf.byteOffset, buf.byteLength / 2);
}

export function getCurrentWallpaperPath(): string | null {
  try {
    const buf = new Uint16Array(520);
    const ok = SystemParametersInfoW(SPI_GETDESKWALLPAPER, 260, buf, 0);
    if (!ok) return null;
    let end = buf.indexOf(0);
    if (end === -1) end = buf.length;
    const str = Buffer.from(buf.buffer, 0, end * 2).toString('utf16le').trim();
    return str || null;
  } catch {
    return null;
  }
}

export function setStillWallpaper(imagePath: string): boolean {
  try {
    return SystemParametersInfoW(
      SPI_SETDESKWALLPAPER,
      0,
      toUtf16(imagePath),
      SPIF_UPDATEINIFILE | SPIF_SENDCHANGE
    );
  } catch {
    return false;
  }
}

/**
 * Places the animated wallpaper window behind Windows desktop icons (Win10 & Win11 22H2-24H2).
 */
export function attachWindowBehindDesktopIcons(childHwndBuffer: Buffer): boolean {
  try {
    const childHwnd = Number(childHwndBuffer.readBigUInt64LE(0));
    const progman = FindWindowW(toUtf16('Progman'), null);
    if (!progman) return false;

    const resultOut = [0];
    SendMessageTimeoutW(progman, 0x052c, 0x0d, 0x1, 0x0000, 1000, resultOut);
    SendMessageTimeoutW(progman, 0x052c, 0, 0, 0x0000, 1000, resultOut);

    // 1. Classic Win10 / Win11 22H2-23H2: top-level WorkerW sibling after SHELLDLL_DefView
    let workerW = 0;
    let current = 0;
    for (let i = 0; i < 64; i++) {
      current = FindWindowExW(0, current, toUtf16('WorkerW'), null);
      if (!current) break;
      const shellView = FindWindowExW(current, 0, toUtf16('SHELLDLL_DefView'), null);
      if (shellView) {
        workerW = FindWindowExW(0, current, toUtf16('WorkerW'), null);
        break;
      }
    }

    if (workerW) {
      SetParent(childHwnd, workerW);
      return true;
    }

    // 2. Windows 11 24H2: SHELLDLL_DefView & WorkerW live inside Progman
    const progmanShell = FindWindowExW(progman, 0, toUtf16('SHELLDLL_DefView'), null);
    const progmanWorker = FindWindowExW(progman, 0, toUtf16('WorkerW'), null);
    if (progmanShell && progmanWorker) {
      SetParent(childHwnd, progman);
      // Place directly behind SHELLDLL_DefView
      SetWindowPos(childHwnd, progmanShell, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE);
      return true;
    }

    // Fallback: keep at very bottom of Z-order so it never covers apps/controls
    SetWindowPos(childHwnd, HWND_BOTTOM, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE);
    return false;
  } catch {
    return false;
  }
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

/**
 * Generates a 1920x1080 painterly winter PNG wallpaper from the catalog palette.
 */
export function ensureStillWallpaperGenerated(wallpaperId: string, wallpapersDir: string): string | null {
  const item = WINTER_WALLPAPERS.find((w) => w.id === wallpaperId);
  if (!item) return null;

  fs.mkdirSync(wallpapersDir, { recursive: true });
  const outPath = path.join(wallpapersDir, `${item.id}.png`);
  if (fs.existsSync(outPath)) return outPath;

  const w = 1280;
  const h = 720;
  const [c1, c2, c3] = item.palette.map(hexToRgb);
  const stride = w * 4 + 1;
  const raw = Buffer.alloc(stride * h);

  for (let y = 0; y < h; y++) {
    const t = y / h;
    raw[y * stride] = 0;
    const [r, g, b] =
      t < 0.55
        ? [
            Math.round(c1[0] + (c2[0] - c1[0]) * (t / 0.55)),
            Math.round(c1[1] + (c2[1] - c1[1]) * (t / 0.55)),
            Math.round(c1[2] + (c2[2] - c1[2]) * (t / 0.55)),
          ]
        : [
            Math.round(c2[0] + (c3[0] - c2[0]) * ((t - 0.55) / 0.45)),
            Math.round(c2[1] + (c3[1] - c2[1]) * ((t - 0.55) / 0.45)),
            Math.round(c2[2] + (c3[2] - c2[2]) * ((t - 0.55) / 0.45)),
          ];

    for (let x = 0; x < w; x++) {
      const idx = y * stride + 1 + x * 4;
      const hillY = h * 0.68 + Math.sin(x * 0.005) * 32 + Math.cos(x * 0.013) * 14;
      if (y > hillY) {
        raw[idx] = Math.min(255, Math.round(c3[0] * 0.25 + 235 * 0.75));
        raw[idx + 1] = Math.min(255, Math.round(c3[1] * 0.25 + 242 * 0.75));
        raw[idx + 2] = Math.min(255, Math.round(c3[2] * 0.25 + 250 * 0.75));
      } else {
        raw[idx] = r;
        raw[idx + 1] = g;
        raw[idx + 2] = b;
      }
      raw[idx + 3] = 255;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const idat = zlib.deflateSync(raw);
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
  fs.writeFileSync(outPath, png);
  return outPath;
}
