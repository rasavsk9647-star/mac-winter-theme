import koffi from 'koffi';
import type { WindowRect } from '@winterdesk/shared';

const user32 = koffi.load('user32.dll');
const dwmapi = koffi.load('dwmapi.dll');

const RECT = koffi.struct('RECT', {
  left: 'int32',
  top: 'int32',
  right: 'int32',
  bottom: 'int32',
});

const EnumWindowsProc = koffi.proto('bool __stdcall EnumWindowsProc(uintptr_t hwnd, intptr_t lParam)');

const EnumWindows = user32.func('bool __stdcall EnumWindows(EnumWindowsProc *lpEnumFunc, intptr_t lParam)');
const IsWindowVisible = user32.func('bool __stdcall IsWindowVisible(uintptr_t hwnd)');
const IsIconic = user32.func('bool __stdcall IsIconic(uintptr_t hwnd)');
const GetForegroundWindow = user32.func('uintptr_t __stdcall GetForegroundWindow()');
const GetWindowTextLengthW = user32.func('int __stdcall GetWindowTextLengthW(uintptr_t hwnd)');
const GetWindowTextW = user32.func('int __stdcall GetWindowTextW(uintptr_t hwnd, uint16_t *lpString, int nMaxCount)');
const GetWindowThreadProcessId = user32.func('uint32_t __stdcall GetWindowThreadProcessId(uintptr_t hwnd, _Out_ uint32_t *lpdwProcessId)');
const GetWindowLongW = user32.func('int32_t __stdcall GetWindowLongW(uintptr_t hwnd, int nIndex)');

const DwmGetWindowAttributeInt = dwmapi.func(
  'int32_t __stdcall DwmGetWindowAttribute(uintptr_t hwnd, uint32_t dwAttribute, _Out_ int32_t *pvAttribute, uint32_t cbAttribute)'
);
const DwmGetWindowAttributeRect = dwmapi.func(
  'int32_t __stdcall DwmGetWindowAttribute(uintptr_t hwnd, uint32_t dwAttribute, _Out_ RECT *pvAttribute, uint32_t cbAttribute)'
);

const DWMWA_EXTENDED_FRAME_BOUNDS = 9;
const DWMWA_CLOAKED = 14;
const GWL_EXSTYLE = -20;
const WS_EX_TOOLWINDOW = 0x00000080;

// Reusable scratch state for synchronous EnumWindows pass (avoids leaking koffi callbacks)
let collectedWindows: WindowRect[] = [];
let currentForeground = 0;
let ignoredPid = process.pid;

const enumCallback = koffi.register((hwnd: number) => {
  if (!IsWindowVisible(hwnd) || IsIconic(hwnd)) return true;

  const pidOut = [0];
  GetWindowThreadProcessId(hwnd, pidOut);
  if (pidOut[0] === ignoredPid) return true;

  const exStyle = GetWindowLongW(hwnd, GWL_EXSTYLE);
  if ((exStyle & WS_EX_TOOLWINDOW) !== 0) return true;

  const cloakedOut = [0];
  const cloakHr = DwmGetWindowAttributeInt(hwnd, DWMWA_CLOAKED, cloakedOut, 4);
  if (cloakHr === 0 && cloakedOut[0] !== 0) return true;

  const titleLen = GetWindowTextLengthW(hwnd);
  if (titleLen <= 0) return true;

  const buf = new Uint16Array(Math.min(titleLen + 1, 256));
  const copied = GetWindowTextW(hwnd, buf, buf.length);
  const title = Buffer.from(buf.buffer, 0, copied * 2).toString('utf16le');
  if (!title || title === 'Program Manager' || title === 'Windows Input Experience') {
    return true;
  }

  const rect: { left: number; top: number; right: number; bottom: number } = {
    left: 0,
    top: 0,
    right: 0,
    bottom: 0,
  };
  const hr = DwmGetWindowAttributeRect(hwnd, DWMWA_EXTENDED_FRAME_BOUNDS, rect, koffi.sizeof(RECT));
  if (hr !== 0) return true;

  const width = rect.right - rect.left;
  const height = rect.bottom - rect.top;
  if (width < 80 || height < 40) return true;

  collectedWindows.push({
    hwnd: String(hwnd),
    title,
    x: rect.left,
    y: rect.top,
    width,
    height,
    isFocused: hwnd === currentForeground,
  });

  return true;
}, koffi.pointer(EnumWindowsProc));

export function getVisibleWindows(excludePid: number = process.pid): WindowRect[] {
  collectedWindows = [];
  ignoredPid = excludePid;
  currentForeground = GetForegroundWindow();
  EnumWindows(enumCallback, 0);
  return collectedWindows;
}
