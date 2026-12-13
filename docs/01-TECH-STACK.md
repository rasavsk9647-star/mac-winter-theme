# Tech Stack & Windows Architecture

## Environment Verified
- **OS:** Windows (10 / 11)
- **Node.js:** `v24.21.0` (installed & verified)
- **Python:** `3.12.4` (installed & verified)

---

## Chosen Stack

### 1. Desktop App (`apps/desktop`)
| Layer | Technology | Why |
| :--- | :--- | :--- |
| **Shell & Windowing** | **Electron + TypeScript** | Supports frameless, transparent, always-on-top, dynamic click-through (`setIgnoreMouseEvents(true, { forward: true })`) across multiple monitors out of the box. |
| **Control Panel UI** | **React 19 + Vite + CSS Modules / Tailwind** | Fast, crisp frosted-glass UI matching the winter aesthetic with zero boilerplate. |
| **Overlay Renderer** | **HTML5 2D Canvas / WebGL2 (60fps)** | Hardware-accelerated particle physics (snow, snowballs, frost, fireplace embers, lightning, snowplough, snowman rolling, window snowcaps). |
| **Win32 Native Bridge** | **`koffi` (Win32 FFI)** | Zero-C++-compiler FFI to call `user32.dll`, `dwmapi.dll`, `shell32.dll` directly from Node/TS. |
| **Audio Engine** | **Web Audio API** | Lightweight procedural + sample-based cozy sounds (fireplace crackle, wind, sleigh bells, snowball pop, frost scrape) with per-effect volume. |
| **Packaging & Installer** | **`electron-builder` (NSIS `.exe`)** | Clean Windows installer with Start Menu shortcut, uninstaller, and auto-cleanup. |

### 2. Marketing & Sales Website (`apps/web`)
| Layer | Technology | Why |
| :--- | :--- | :--- |
| **Framework** | **Vite + React + TypeScript** | Shares design tokens, canvas snow engine, and assets directly with `apps/desktop`. |
| **Interactive Hero** | **Live Canvas + Mockup Controls** | Visitors can test toggles (snow, lights, fireplace, frost) directly in the browser. |
| **Payments & Licensing** | **Lemon Squeezy / Gumroad / Paddle** | Handles global payments, VAT/taxes, and license key generation. |

---

## Windows Native APIs Used (via `koffi` & PowerShell/Shell)

| Feature | Windows API / Mechanism |
| :--- | :--- |
| **Click-through transparent overlay** | Electron `transparent: true, frame: false, alwaysOnTop: true` + `setIgnoreMouseEvents(true, { forward: true })` |
| **Track open windows (snow on windows, lights, drag, shake)** | `EnumWindows`, `IsWindowVisible`, `DwmGetWindowAttribute` (`DWMWA_EXTENDED_FRAME_BOUNDS`, `DWMWA_CLOAKED`) |
| **Static 5K wallpapers** | `SystemParametersInfoW(SPI_SETDESKWALLPAPER, ...)` |
| **Animated wallpapers behind desktop icons** | `WorkerW` Explorer window parenting (`FindWindow("Progman")`, `SendMessageTimeout(0x052C)`) |
| **One-click Christmas folder icons** | `.ico` assets + `desktop.ini` (`[.ShellClassInfo] IconResource=...`) + folder system/read-only attributes + `SHChangeNotify` |
| **Fullscreen / Game auto-pause** | `SHQueryUserNotificationState` (`QUNS_RUNNING_D3D_FULL_SCREEN`, `QUNS_BUSY`) |
| **Battery-saver mode** | `GetSystemPowerStatus` (`ACLineStatus`) |
