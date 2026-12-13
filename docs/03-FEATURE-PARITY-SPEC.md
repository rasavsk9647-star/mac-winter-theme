# Complete Feature Parity Specification (Windows)

Every feature from `dreamymac.com` mapped to our Windows application and website so nothing is missed.

---

## A. Core Toggle Grid (9 App Toggles)

| # | Feature | Behavior on Windows |
| :- | :--- | :--- |
| 1 | **Falling snow** | GPU-rendered 3-layer depth snowfall with gentle wind sway, adjustable density/size, and bottom accumulation. |
| 2 | **Snow on windows** | Tracks visible open windows via `DwmGetWindowAttribute` and piles soft snowcaps along their top borders. |
| 3 | **Sounds** | Cozy ambient audio: fireplace crackle, soft winter wind, sleigh bells, snowball bursts, frost scraping. |
| 4 | **Christmas lights** | Warm glowing, twinkling string lights draped along the top edge of every visible window. |
| 5 | **Fireplace** | Draggable crackling fireplace widget on the desktop; radiates warm glow and melts nearby snow on windows & ground. |
| 6 | **Santa visits** | Periodically (or on trigger) Santa's sleigh flies across the sky and drops a glowing gift box onto an open window; clicking it unlocks a secret wallpaper. |
| 7 | **Snow globe** | Swirls all active snowflakes into a playful vortex/snow-globe shake effect across the screen. |
| 8 | **Live weather** | Fetches real weather for the user's city (via Open-Meteo, no API key required) and syncs desktop snow, rain, fog, storms + lightning, or clear night + shooting stars. |
| 9 | **Lightning** | Soft atmospheric storm flashes across the night sky with optional distant thunder audio. |

---

## B. Interactive Play Actions & Physics

| Feature | Behavior on Windows |
| :--- | :--- |
| **Snowball fight** | Snowballs fly across the desktop and burst with snow particles against open windows (plus click-to-throw mode). |
| **Bury my desktop** | Snow rises steadily from the bottom of the screen until open windows sit under a deep winter drift. |
| **Snowplough** | A bright orange snowplough drives across the bottom of the screen and clears accumulated snow in one pass. |
| **Frost you can scrape** | Crystalline frost creeps inward from the screen edges like a windshield; user scrapes it clear with their cursor before it slowly freezes back. |
| **Shake a window** | Detecting rapid horizontal window movement (`DWM` bounds delta) shakes loose and drops that window's snowcap. |
| **Drag a window** | Moving a window smoothly carries its snowcap and Christmas lights along in real time. |
| **Roll a snowman (`Hold Alt`)** | Holding `Alt` (Windows equivalent of `⌥ Option`) and sweeping the cursor through bottom snow rolls a snowball larger and stacks a 3-tier snowman with scarf/hat/carrot nose. |

---

## C. Wallpapers & Folder Icons

### 1. 11 Winter Wallpapers (Animated + Still)
- Includes 8 unlocked + 3 secret wallpapers (unlocked by Santa's presents or manual reveal in dev/settings).
- Supports **Animated** mode (canvas/video rendered behind desktop icons via `WorkerW` parenting) and **Still** mode (high-res `SystemParametersInfo` wallpaper), plus **Restore Original Wallpaper**.

### 2. 12 Christmas / Winter Folder Icons (One-Click)
Applied natively to any Windows folder via `.ico` + `desktop.ini` + `SHChangeNotify`:
1. Snow-capped
2. Gift box
3. Pine green
4. Gingerbread
5. Frosted glass
6. Hot cocoa
7. Gingerbread man
8. Fireplace
9. Yule log
10. Knit sweater
11. Candy cane
12. Starry night
- Includes **Apply to Folder**, **Apply to Desktop / Documents / Downloads**, and **Restore Original Folder Icon**.

---

## D. Windows Safety, Performance & Commercial Readiness

- **Click-through always:** `setIgnoreMouseEvents(true, { forward: true })` — only captures pointer over the draggable fireplace, Santa present, or active frost-scrape mode.
- **Auto-pause in fullscreen/games:** Pauses rendering when a fullscreen D3D game or video is detected.
- **Battery-saver mode:** Automatically reduces FPS/particles when unplugged on battery.
- **System tray:** Quick toggles, preset switcher, "Restore All Defaults", and "Quit".
- **License activation:** Built-in license key screen ready for Lemon Squeezy / Gumroad / Paddle APIs.

---

## E. Marketing Website (`apps/web`)

1. **Floating Glass Navbar** + **Sticky Bottom CTA Bar** (`Winter · $7.99 once`).
2. **Hero:** Headline, CTAs, trust notes, and **interactive app control mockup** that controls live snow/effects on the website.
3. **`#see` Showcase:** 7 split cards (Santa, Fireplace, Christmas lights, Snowball fight, Bury desktop, Snowplough, Frost scrape).
4. **`#play` Physics:** Shake window, Drag window, Hold `Alt` to roll a snowman.
5. **`#weather` Live Weather:** City weather preview switcher (Snow, Rain, Fog, Storm, Clear Night).
6. **`#wallpapers` Gallery:** 11 wallpapers with `Animated` / `Still` toggle + 12 Christmas folder icons.
7. **`#pricing`:** \$7.99 one-time card with feature checklist.
8. **`#faq`:** 8-item interactive accordion.
9. **Footer:** Navigation links & refund/privacy/terms placeholders.
