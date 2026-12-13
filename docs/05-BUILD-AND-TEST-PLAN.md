# Step-by-Step Build & Test Plan

Each phase is built and verified before moving to the next so nothing is missed.

---

## Phase 1: Monorepo & Shared Foundation
- **Build:** Initialize `package.json` workspaces (`packages/shared`, `apps/desktop`, `apps/web`), TypeScript configs, `tokens.css`, `types.ts`, and `catalog.ts` (11 wallpapers + 12 folder icons).
- **Test:** Type-check `packages/shared` (`tsc --noEmit`) with zero errors.

## Phase 2: Windows Desktop Shell & Click-Through Overlay
- **Build:** Set up Electron main process with:
  - Transparent, frameless, always-on-top overlay window spanning the display(s) with `setIgnoreMouseEvents(true, { forward: true })`.
  - Frosted-glass Control Panel window + System Tray menu (`Show Controls`, `Pause/Resume`, `Restore Defaults`, `Quit`).
  - `koffi` Win32 `windowTracker.ts` polling visible open windows (`DwmGetWindowAttribute`) + `systemState.ts` (fullscreen/battery detection).
- **Test:** Launch desktop app on Windows; verify clicks pass through the overlay to desktop/other apps, open windows are tracked accurately, and tray quit closes cleanly.

## Phase 3: Core Snow, Window Physics & Lights
- **Build:** Implement `SnowEngine.ts` (falling snow, wind, bottom drift) and `WindowEffects.ts`:
  - Snow piling on top of open Windows apps.
  - Twinkling Christmas lights draped across window tops.
  - Drag-window sync (snow & lights follow) + shake-window detection (drops snowcap).
- **Test:** Open Notepad/Explorer/Browser, drag and shake windows, verify snowcaps and lights track smoothly at 60fps without blocking clicks.

## Phase 4: Interactive Play Features & Cozy Audio
- **Build:** Implement `InteractiveFX.ts` and `SoundEngine.ts`:
  - Draggable **Fireplace** (melts nearby snow on windows & ground).
  - **Santa sleigh** + clickable gift box (unlocks secret wallpapers).
  - **Snowball fight** (bursts on windows), **Bury my desktop**, **Snowplough**, **Scrapeable frost**, **Snow globe** swirl, **Hold `Alt` to roll a snowman**, and **Lightning**.
  - Cozy Web Audio sound effects (fireplace, wind, bells, snowball, frost).
- **Test:** Trigger every single Play action and toggle from the Control Panel, verify dynamic click-through works for dragging the fireplace and scraping frost, and test `Alt`+drag snowman rolling.

## Phase 5: Live Weather, 11 Wallpapers & 12 Folder Icons
- **Build:**
  - Live Weather sync via Open-Meteo API + `WeatherFX.ts` (snow, rain, fog, storm, clear night + shooting stars).
  - Generate 12 crisp `.ico` Christmas/winter folder icons + `folderIcons.ts` (`desktop.ini` + `SHChangeNotify`) with one-click apply & restore.
  - Generate 11 winter wallpapers (8 standard + 3 Santa-secret) with **Still** (`SystemParametersInfo`) and **Animated** (`WorkerW` desktop parenting) + restore original.
- **Test:** Apply and restore a folder icon on a test folder in Windows Explorer; apply still & animated wallpapers and restore the original wallpaper; test live weather city search.

## Phase 6: Marketing & Sales Website (`apps/web`)
- **Build:** Build the complete `dreamymac.com`-inspired Windows landing page:
  - Navbar, sticky bottom CTA, Hero with **live interactive control mockup**, `#see` (7 cards), `#play` (3 physics cards), `#weather` switcher, `#wallpapers` (11 wallpapers Animated/Still + 12 folder icons), `#pricing` (\$7.99), `#faq` (8 items), Footer.
- **Test:** Run Vite dev/build, inspect in the real browser across desktop & mobile viewports, verify every toggle, tab, accordion, and zero console errors.

## Phase 7: Packaging, Installer & End-to-End Verification
- **Build:** Configure `electron-builder` NSIS `.exe` installer, license key activation UI (Lemon Squeezy / Gumroad / Paddle ready), and `Restore All Defaults` safety flow.
- **Test:** Build production bundles for both `apps/desktop` and `apps/web`, run full end-to-end smoke test.
