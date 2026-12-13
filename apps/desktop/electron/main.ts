import { app, BrowserWindow, dialog, globalShortcut, ipcMain, Menu, nativeImage, screen, Tray } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_SETTINGS, type AppSettings, type PlayAction, type WeatherState, type WindowRect } from '@winterdesk/shared';
import { getVisibleWindows } from './win32/windowTracker';
import { getSystemState, type SystemState } from './win32/systemState';
import { applyFolderIcon, ensureFolderIconsGenerated, restoreFolderIcon } from './win32/folderIcons';
import {
  attachWindowBehindDesktopIcons,
  ensureStillWallpaperGenerated,
  getCurrentWallpaperPath,
  setStillWallpaper,
} from './win32/wallpaper';
import { fetchCityWeather } from './weather';

let controlWindow: BrowserWindow | null = null;
let overlayWindow: BrowserWindow | null = null;
let wallpaperWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let isQuitting = false;
let lastWeather: WeatherState | null = null;

const bundledIconsDir = path.join(__dirname, '..', 'assets', 'icons');
const bundledWallpapersDir = path.join(__dirname, '..', 'assets', 'wallpapers');
const iconsDir = fs.existsSync(bundledIconsDir) ? bundledIconsDir : path.join(app.getPath('userData'), 'icons');
const wallpapersDir = fs.existsSync(bundledWallpapersDir)
  ? bundledWallpapersDir
  : path.join(app.getPath('userData'), 'wallpapers');

const settingsPath = path.join(app.getPath('userData'), 'settings.json');
let currentSettings: AppSettings = loadSettings();

function loadSettings(): AppSettings {
  try {
    if (fs.existsSync(settingsPath)) {
      const raw = fs.readFileSync(settingsPath, 'utf-8');
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    }
  } catch {
    // Fall back to defaults on corrupt settings
  }
  return { ...DEFAULT_SETTINGS };
}

function syncFrostShortcut(active: boolean): void {
  if (active) {
    if (!globalShortcut.isRegistered('Escape')) {
      globalShortcut.register('Escape', () => {
        saveSettings({ ...currentSettings, frostActive: false });
        syncFrostShortcut(false);
      });
    }
  } else if (globalShortcut.isRegistered('Escape')) {
    globalShortcut.unregister('Escape');
  }
}

function saveSettings(next: AppSettings): void {
  currentSettings = next;
  syncFrostShortcut(Boolean(next.frostActive));
  try {
    fs.mkdirSync(path.dirname(settingsPath), { recursive: true });
    fs.writeFileSync(settingsPath, JSON.stringify(next, null, 2), 'utf-8');
  } catch {
    // Ignore write failure in restricted environments
  }
  controlWindow?.webContents.send('settings:changed', currentSettings);
  overlayWindow?.webContents.send('settings:changed', currentSettings);
}

function getVirtualScreenBounds(): { x: number; y: number; width: number; height: number } {
  const displays = screen.getAllDisplays();
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const d of displays) {
    minX = Math.min(minX, d.bounds.x);
    minY = Math.min(minY, d.bounds.y);
    maxX = Math.max(maxX, d.bounds.x + d.bounds.width);
    maxY = Math.max(maxY, d.bounds.y + d.bounds.height);
  }
  return {
    x: minX,
    y: minY,
    width: Math.max(1, maxX - minX),
    height: Math.max(1, maxY - minY),
  };
}

function createTrayIcon(): Electron.NativeImage {
  // 16x16 RGBA snowflake/winter-amber icon generated in memory
  const size = 16;
  const buf = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const dx = x - 7.5;
      const dy = y - 7.5;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const isCross = Math.abs(dx) < 1.1 || Math.abs(dy) < 1.1 || Math.abs(Math.abs(dx) - Math.abs(dy)) < 1.0;
      if (dist <= 6.8 && isCross) {
        buf[idx] = 244;     // R (#f4c27e warm amber-snow)
        buf[idx + 1] = 194; // G
        buf[idx + 2] = 126; // B
        buf[idx + 3] = 255; // A
      } else if (dist <= 7.2) {
        buf[idx] = 10;
        buf[idx + 1] = 19;
        buf[idx + 2] = 34;
        buf[idx + 3] = 210;
      } else {
        buf[idx + 3] = 0;
      }
    }
  }
  return nativeImage.createFromBuffer(buf, { width: size, height: size });
}

function getRendererEntry(page: 'control.html' | 'overlay.html'): { url?: string; file?: string } {
  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    return { url: `${devUrl}/${page}` };
  }
  return { file: path.join(__dirname, '..', 'dist', page) };
}

function loadPage(win: BrowserWindow, page: 'control.html' | 'overlay.html'): void {
  const target = getRendererEntry(page);
  if (target.url) {
    void win.loadURL(target.url);
  } else if (target.file) {
    void win.loadFile(target.file);
  }
}

function createOverlayWindow(): void {
  const bounds = getVirtualScreenBounds();
  overlayWindow = new BrowserWindow({
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    focusable: false,
    hasShadow: false,
    resizable: false,
    movable: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  overlayWindow.setAlwaysOnTop(true, 'screen-saver');
  overlayWindow.setIgnoreMouseEvents(true, { forward: true });
  loadPage(overlayWindow, 'overlay.html');
}

function createControlWindow(): void {
  controlWindow = new BrowserWindow({
    width: 440,
    height: 640,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    backgroundMaterial: 'acrylic',
    resizable: false,
    maximizable: false,
    title: 'WinterDesk',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  loadPage(controlWindow, 'control.html');

  controlWindow.on('close', (e) => {
    if (!isQuitting) {
      e.preventDefault();
      controlWindow?.hide();
    }
  });
}

function createTray(): void {
  tray = new Tray(createTrayIcon());
  tray.setToolTip('WinterDesk — Cozy Winter for Windows');

  const rebuildMenu = () => {
    const menu = Menu.buildFromTemplate([
      {
        label: 'Show Controls',
        click: () => {
          controlWindow?.show();
          controlWindow?.focus();
        },
      },
      {
        label: currentSettings.fallingSnow ? 'Pause Snow' : 'Resume Snow',
        click: () => {
          saveSettings({ ...currentSettings, fallingSnow: !currentSettings.fallingSnow });
          rebuildMenu();
        },
      },
      { type: 'separator' },
      {
        label: 'Restore All Defaults',
        click: () => {
          saveSettings({ ...DEFAULT_SETTINGS });
          rebuildMenu();
        },
      },
      {
        label: 'Quit WinterDesk',
        click: () => {
          isQuitting = true;
          app.quit();
        },
      },
    ]);
    tray?.setContextMenu(menu);
  };

  rebuildMenu();
  tray.on('click', () => {
    if (controlWindow?.isVisible()) {
      controlWindow.focus();
    } else {
      controlWindow?.show();
    }
  });
}

function startWin32Loops(): void {
  const bounds = getVirtualScreenBounds();

  setInterval(() => {
    if (!overlayWindow || overlayWindow.isDestroyed()) return;
    const rawWindows = getVisibleWindows(process.pid);
    const dipWindows: WindowRect[] = rawWindows.map((w) => {
      const dip = screen.screenToDipRect(overlayWindow!, {
        x: w.x,
        y: w.y,
        width: w.width,
        height: w.height,
      });
      return {
        ...w,
        x: dip.x - bounds.x,
        y: dip.y - bounds.y,
        width: dip.width,
        height: dip.height,
      };
    });
    overlayWindow.webContents.send('win32:windows', dipWindows);
    controlWindow?.webContents.send('win32:windows', dipWindows);
  }, 50);

  let lastState: SystemState | null = null;
  setInterval(() => {
    const state = getSystemState();
    if (
      !lastState ||
      lastState.isFullscreenApp !== state.isFullscreenApp ||
      lastState.onBattery !== state.onBattery ||
      lastState.batteryPercent !== state.batteryPercent
    ) {
      lastState = state;
      overlayWindow?.webContents.send('win32:system-state', state);
      controlWindow?.webContents.send('win32:system-state', state);
    }
  }, 2000);
}

app.whenReady().then(() => {
  ipcMain.handle('settings:get', () => currentSettings);
  ipcMain.handle('settings:update', (_e, partial: Partial<AppSettings>) => {
    const next = { ...currentSettings, ...partial };
    saveSettings(next);
    return next;
  });
  ipcMain.handle('settings:restore-defaults', () => {
    saveSettings({ ...DEFAULT_SETTINGS });
    return currentSettings;
  });

  ipcMain.on('play:trigger', (_e, action: PlayAction) => {
    overlayWindow?.webContents.send('play:action', action);
  });

  ipcMain.on('overlay:set-interactive', (_e, interactive: boolean) => {
    if (!overlayWindow || overlayWindow.isDestroyed()) return;
    if (interactive) {
      overlayWindow.setIgnoreMouseEvents(false);
    } else {
      overlayWindow.setIgnoreMouseEvents(true, { forward: true });
    }
  });

  ipcMain.on('control:minimize', () => controlWindow?.minimize());
  ipcMain.on('control:hide', () => controlWindow?.hide());
  ipcMain.on('app:quit', () => {
    isQuitting = true;
    app.quit();
  });

  ipcMain.handle('weather:fetch', async (_e, city: string) => {
    const state = await fetchCityWeather(city);
    lastWeather = state;
    saveSettings({ ...currentSettings, city: state.city, liveWeather: true, manualWeather: null });
    overlayWindow?.webContents.send('weather:updated', state);
    controlWindow?.webContents.send('weather:updated', state);
    return state;
  });

  ipcMain.handle('folders:pick', async () => {
    const res = await dialog.showOpenDialog(controlWindow!, {
      properties: ['openDirectory'],
      title: 'Choose a Windows folder to customize',
    });
    return res.canceled ? null : res.filePaths[0] ?? null;
  });

  ipcMain.handle('folders:quick', (_e, kind: 'desktop' | 'documents' | 'downloads') => {
    return app.getPath(kind);
  });

  ipcMain.handle('folders:apply', (_e, folderPath: string, iconId: string) => {
    return applyFolderIcon(folderPath, iconId, iconsDir);
  });

  ipcMain.handle('folders:restore', (_e, folderPath: string) => {
    return restoreFolderIcon(folderPath);
  });

  ipcMain.handle('wallpapers:apply', (_e, wallpaperId: string, mode: 'animated' | 'still') => {
    if (!currentSettings.originalWallpaperPath) {
      const orig = getCurrentWallpaperPath();
      if (orig) saveSettings({ ...currentSettings, originalWallpaperPath: orig });
    }

    if (wallpaperWindow && !wallpaperWindow.isDestroyed()) {
      wallpaperWindow.close();
      wallpaperWindow = null;
    }

    if (mode === 'still') {
      const imgPath = ensureStillWallpaperGenerated(wallpaperId, wallpapersDir);
      if (imgPath) setStillWallpaper(imgPath);
    } else {
      const primary = screen.getPrimaryDisplay().bounds;
      wallpaperWindow = new BrowserWindow({
        x: primary.x,
        y: primary.y,
        width: primary.width,
        height: primary.height,
        frame: false,
        show: false,
        skipTaskbar: true,
        focusable: false,
        resizable: false,
      });
      const devUrl = process.env.VITE_DEV_SERVER_URL;
      if (devUrl) {
        void wallpaperWindow.loadURL(`${devUrl}/wallpaper.html?id=${encodeURIComponent(wallpaperId)}`);
      } else {
        void wallpaperWindow.loadFile(path.join(__dirname, '..', 'dist', 'wallpaper.html'), {
          query: { id: wallpaperId },
        });
      }
      wallpaperWindow.once('ready-to-show', () => {
        if (wallpaperWindow && !wallpaperWindow.isDestroyed()) {
          const attached = attachWindowBehindDesktopIcons(wallpaperWindow.getNativeWindowHandle());
          if (attached) {
            wallpaperWindow.showInactive();
          } else {
            // If Windows 11 WorkerW couldn't be parented behind icons, fall back to Still wallpaper
            wallpaperWindow.close();
            wallpaperWindow = null;
            const imgPath = ensureStillWallpaperGenerated(wallpaperId, wallpapersDir);
            if (imgPath) setStillWallpaper(imgPath);
          }
        }
      });
    }

    saveSettings({ ...currentSettings, activeWallpaperId: wallpaperId, wallpaperMode: mode });
    return { ok: true };
  });

  ipcMain.handle('wallpapers:restore', () => {
    if (wallpaperWindow && !wallpaperWindow.isDestroyed()) {
      wallpaperWindow.close();
      wallpaperWindow = null;
    }
    if (currentSettings.originalWallpaperPath) {
      setStillWallpaper(currentSettings.originalWallpaperPath);
    }
    saveSettings({ ...currentSettings, activeWallpaperId: null });
    return { ok: true };
  });

  ensureFolderIconsGenerated(iconsDir);

  createOverlayWindow();
  createControlWindow();
  createTray();
  startWin32Loops();

  globalShortcut.register('CommandOrControl+Alt+W', () => {
    if (controlWindow && !controlWindow.isDestroyed()) {
      if (controlWindow.isVisible()) {
        controlWindow.focus();
      } else {
        controlWindow.show();
        controlWindow.focus();
      }
    }
  });

  if (currentSettings.liveWeather && currentSettings.city) {
    fetchCityWeather(currentSettings.city)
      .then((wx) => {
        lastWeather = wx;
        overlayWindow?.webContents.send('weather:updated', wx);
        controlWindow?.webContents.send('weather:updated', wx);
      })
      .catch(() => {
        // Ignore offline startup weather fetch
      });
  }
  if (lastWeather) {
    overlayWindow?.webContents.send('weather:updated', lastWeather);
  }

  screen.on('display-metrics-changed', () => {
    if (overlayWindow && !overlayWindow.isDestroyed()) {
      const nextBounds = getVirtualScreenBounds();
      overlayWindow.setBounds(nextBounds);
    }
  });
});

app.on('before-quit', () => {
  isQuitting = true;
});
