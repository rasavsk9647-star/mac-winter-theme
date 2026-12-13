import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import koffi from 'koffi';
import { FOLDER_ICONS } from '@winterdesk/shared';

const kernel32 = koffi.load('kernel32.dll');
const shell32 = koffi.load('shell32.dll');

const SetFileAttributesW = kernel32.func(
  'bool __stdcall SetFileAttributesW(const uint16_t *lpFileName, uint32_t dwFileAttributes)'
);
const GetFileAttributesW = kernel32.func(
  'uint32_t __stdcall GetFileAttributesW(const uint16_t *lpFileName)'
);
const SHChangeNotify = shell32.func(
  'void __stdcall SHChangeNotify(int32_t wEventId, uint32_t uFlags, const uint16_t *dwItem1, const uint16_t *dwItem2)'
);

const FILE_ATTRIBUTE_READONLY = 0x00000001;
const FILE_ATTRIBUTE_HIDDEN = 0x00000002;
const FILE_ATTRIBUTE_SYSTEM = 0x00000004;
const SHCNE_UPDATEDIR = 0x00001000;
const SHCNE_ALLEVENTS = 0x7fffffff;
const SHCNF_PATHW = 0x0005;

function toUtf16(str: string): Uint16Array {
  const buf = Buffer.from(`${str}\0`, 'utf16le');
  return new Uint16Array(buf.buffer, buf.byteOffset, buf.byteLength / 2);
}

// CRC32 for PNG chunks
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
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

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function encodeRgbaToPng(size: number, rgba: Buffer): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = size * 4 + 1;
  const raw = Buffer.alloc(stride * size);
  for (let y = 0; y < size; y++) {
    raw[y * stride] = 0; // filter None
    rgba.copy(raw, y * stride + 1, y * size * 4, (y + 1) * size * 4);
  }

  const idat = zlib.deflateSync(raw);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function buildFolderIcoBuffer(accentHex: string, variantIndex: number): Buffer {
  const size = 64;
  const rgba = Buffer.alloc(size * size * 4);
  const [ar, ag, ab] = hexToRgb(accentHex);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      // Classic folder silhouette: top tab (x 6..26, y 10..18) + body (x 6..58, y 16..54)
      const inTab = x >= 6 && x <= 26 && y >= 10 && y <= 18;
      const inBody = x >= 6 && x <= 58 && y >= 16 && y <= 54;
      if (!inTab && !inBody) {
        rgba[idx + 3] = 0;
        continue;
      }

      let r = ar;
      let g = ag;
      let b = ab;

      // Top snowcap / frosting rim on all winter folders
      if (y <= 21 && (variantIndex === 0 || variantIndex === 4 || y <= 18)) {
        r = Math.min(255, Math.round(r * 0.35 + 244 * 0.65));
        g = Math.min(255, Math.round(g * 0.35 + 248 * 0.65));
        b = Math.min(255, Math.round(b * 0.35 + 255 * 0.65));
      }

      // Gift / Candy cane / Knit stripes
      if ((variantIndex === 1 || variantIndex === 10) && (Math.abs(x - 32) <= 3 || Math.abs(y - 35) <= 3)) {
        r = 244;
        g = 194;
        b = 126;
      }

      // Subtle bottom shading
      if (y > 46) {
        r = Math.round(r * 0.78);
        g = Math.round(g * 0.78);
        b = Math.round(b * 0.78);
      }

      rgba[idx] = r;
      rgba[idx + 1] = g;
      rgba[idx + 2] = b;
      rgba[idx + 3] = 255;
    }
  }

  const png = encodeRgbaToPng(size, rgba);
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type = 1 (ICO)
  header.writeUInt16LE(1, 4); // count = 1

  const entry = Buffer.alloc(16);
  entry[0] = size;
  entry[1] = size;
  entry[2] = 0;
  entry[3] = 0;
  entry.writeUInt16LE(1, 4);
  entry.writeUInt16LE(32, 6);
  entry.writeUInt32LE(png.length, 8);
  entry.writeUInt32LE(22, 12);

  return Buffer.concat([header, entry, png]);
}

export function ensureFolderIconsGenerated(iconsDir: string): void {
  fs.mkdirSync(iconsDir, { recursive: true });
  FOLDER_ICONS.forEach((item, idx) => {
    const icoPath = path.join(iconsDir, `${item.id}.ico`);
    if (!fs.existsSync(icoPath)) {
      fs.writeFileSync(icoPath, buildFolderIcoBuffer(item.accentColor, idx));
    }
  });
}

export function applyFolderIcon(folderPath: string, iconId: string, iconsDir: string): { ok: boolean; error?: string } {
  try {
    ensureFolderIconsGenerated(iconsDir);
    const icoPath = path.join(iconsDir, `${iconId}.ico`);
    if (!fs.existsSync(icoPath)) {
      return { ok: false, error: `Icon not found: ${iconId}` };
    }
    if (!fs.existsSync(folderPath)) {
      return { ok: false, error: 'Selected folder does not exist.' };
    }

    const iniPath = path.join(folderPath, 'desktop.ini');
    if (fs.existsSync(iniPath)) {
      SetFileAttributesW(toUtf16(iniPath), 0x80); // FILE_ATTRIBUTE_NORMAL
    }

    const content = `[.ShellClassInfo]\r\nIconResource=${icoPath},0\r\n`;
    fs.writeFileSync(iniPath, content, 'utf-8');

    SetFileAttributesW(toUtf16(iniPath), FILE_ATTRIBUTE_HIDDEN | FILE_ATTRIBUTE_SYSTEM);

    const folderU16 = toUtf16(folderPath);
    const currentAttr = GetFileAttributesW(folderU16);
    SetFileAttributesW(folderU16, (currentAttr === 0xffffffff ? 0 : currentAttr) | FILE_ATTRIBUTE_READONLY);

    SHChangeNotify(SHCNE_UPDATEDIR, SHCNF_PATHW, folderU16, null);
    SHChangeNotify(SHCNE_ALLEVENTS, 0, null, null);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export function restoreFolderIcon(folderPath: string): { ok: boolean; error?: string } {
  try {
    const iniPath = path.join(folderPath, 'desktop.ini');
    if (fs.existsSync(iniPath)) {
      SetFileAttributesW(toUtf16(iniPath), 0x80);
      fs.unlinkSync(iniPath);
    }

    const folderU16 = toUtf16(folderPath);
    const currentAttr = GetFileAttributesW(folderU16);
    if (currentAttr !== 0xffffffff) {
      SetFileAttributesW(folderU16, currentAttr & ~FILE_ATTRIBUTE_READONLY & ~FILE_ATTRIBUTE_SYSTEM);
    }

    SHChangeNotify(SHCNE_UPDATEDIR, SHCNF_PATHW, folderU16, null);
    SHChangeNotify(SHCNE_ALLEVENTS, 0, null, null);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}
