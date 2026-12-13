# Project Structure & Architecture

```text
mac-winter-theme/
├── docs/
│   ├── 01-TECH-STACK.md
│   ├── 02-DESIGN-SYSTEM.md
│   ├── 03-FEATURE-PARITY-SPEC.md
│   ├── 04-PROJECT-STRUCTURE.md
│   └── 05-BUILD-AND-TEST-PLAN.md
│
├── packages/
│   └── shared/                     # Shared design tokens, types, weather/theme presets
│       ├── package.json
│       └── src/
│           ├── tokens.css          # Colors, glassmorphism, typography variables
│           ├── types.ts            # AppSettings, WeatherState, WallpaperItem, FolderIconItem
│           └── catalog.ts          # 11 wallpapers + 12 folder icons metadata
│
├── apps/
│   ├── desktop/                    # Windows Desktop App (Electron + React + Win32 koffi)
│   │   ├── package.json
│   │   ├── electron/
│   │   │   ├── main.ts             # Tray, Overlay Window, Control Window, IPC, Power/Fullscreen monitor
│   │   │   ├── preload.ts          # Safe IPC bridge to renderer
│   │   │   └── win32/
│   │   │       ├── windowTracker.ts    # EnumWindows + DwmGetWindowAttribute bounds & shake detection
│   │   │       ├── folderIcons.ts      # .ico + desktop.ini + SHChangeNotify apply/restore
│   │   │       ├── wallpaper.ts        # Static SPI_SETDESKWALLPAPER + WorkerW animated wallpaper
│   │   │       └── systemState.ts      # Fullscreen game detection & battery status
│   │   ├── src/
│   │   │   ├── control/            # Control Panel UI (Toggles, Play, Weather, Wallpapers, Folders, Settings)
│   │   │   ├── overlay/            # 60fps Canvas Overlay Engine
│   │   │   │   ├── SnowEngine.ts       # Falling snow, wind, bottom drift, bury mode
│   │   │   │   ├── WindowEffects.ts    # Window snowcaps, Christmas lights, melt/shake physics
│   │   │   │   ├── InteractiveFX.ts    # Fireplace, Santa sleigh + present, Snowballs, Plough, Frost, Snowman
│   │   │   │   ├── WeatherFX.ts        # Rain, fog, lightning, shooting stars
│   │   │   │   └── SoundEngine.ts      # Web Audio cozy soundscape
│   │   │   └── assets/
│   │   │       ├── icons/              # 12 custom .ico folder icons
│   │   │       └── wallpapers/         # 11 winter wallpapers (SVG/canvas/high-res)
│   │   └── electron-builder.yml    # Windows NSIS .exe installer config
│   │
│   └── web/                        # Marketing & Sales Landing Page (Vite + React)
│       ├── package.json
│       └── src/
│           ├── components/         # Navbar, Hero + Interactive Mockup, #see, #play, #weather, #wallpapers, #pricing, #faq, Footer
│           └── canvas/             # Background snow canvas + live preview effects
│
├── package.json                    # npm workspaces root
└── README.md
```
