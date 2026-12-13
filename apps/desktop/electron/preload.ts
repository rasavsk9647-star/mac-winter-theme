import { contextBridge, ipcRenderer } from 'electron';
import type { AppSettings, PlayAction, WeatherState, WindowRect } from '@winterdesk/shared';
import type { SystemState } from './win32/systemState';

export interface WinterDeskBridge {
  getSettings: () => Promise<AppSettings>;
  updateSettings: (partial: Partial<AppSettings>) => Promise<AppSettings>;
  restoreDefaults: () => Promise<AppSettings>;
  triggerPlayAction: (action: PlayAction) => void;
  setOverlayInteractive: (interactive: boolean) => void;
  fetchWeather: (city: string) => Promise<WeatherState>;
  pickFolder: () => Promise<string | null>;
  getQuickFolder: (kind: 'desktop' | 'documents' | 'downloads') => Promise<string>;
  applyFolderIcon: (folderPath: string, iconId: string) => Promise<{ ok: boolean; error?: string }>;
  restoreFolderIcon: (folderPath: string) => Promise<{ ok: boolean; error?: string }>;
  applyWallpaper: (wallpaperId: string, mode: 'animated' | 'still') => Promise<{ ok: boolean }>;
  restoreWallpaper: () => Promise<{ ok: boolean }>;
  minimizeControl: () => void;
  hideControlToTray: () => void;
  quitApp: () => void;
  onSettingsChanged: (cb: (settings: AppSettings) => void) => () => void;
  onPlayAction: (cb: (action: PlayAction) => void) => () => void;
  onWindowsUpdated: (cb: (windows: WindowRect[]) => void) => () => void;
  onSystemStateUpdated: (cb: (state: SystemState) => void) => () => void;
  onWeatherUpdated: (cb: (weather: WeatherState) => void) => () => void;
}

function subscribe<T>(channel: string, cb: (payload: T) => void): () => void {
  const listener = (_event: Electron.IpcRendererEvent, payload: T) => cb(payload);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

const api: WinterDeskBridge = {
  getSettings: () => ipcRenderer.invoke('settings:get'),
  updateSettings: (partial) => ipcRenderer.invoke('settings:update', partial),
  restoreDefaults: () => ipcRenderer.invoke('settings:restore-defaults'),
  triggerPlayAction: (action) => ipcRenderer.send('play:trigger', action),
  setOverlayInteractive: (interactive) => ipcRenderer.send('overlay:set-interactive', interactive),
  fetchWeather: (city) => ipcRenderer.invoke('weather:fetch', city),
  pickFolder: () => ipcRenderer.invoke('folders:pick'),
  getQuickFolder: (kind) => ipcRenderer.invoke('folders:quick', kind),
  applyFolderIcon: (folderPath, iconId) => ipcRenderer.invoke('folders:apply', folderPath, iconId),
  restoreFolderIcon: (folderPath) => ipcRenderer.invoke('folders:restore', folderPath),
  applyWallpaper: (wallpaperId, mode) => ipcRenderer.invoke('wallpapers:apply', wallpaperId, mode),
  restoreWallpaper: () => ipcRenderer.invoke('wallpapers:restore'),
  minimizeControl: () => ipcRenderer.send('control:minimize'),
  hideControlToTray: () => ipcRenderer.send('control:hide'),
  quitApp: () => ipcRenderer.send('app:quit'),
  onSettingsChanged: (cb) => subscribe('settings:changed', cb),
  onPlayAction: (cb) => subscribe('play:action', cb),
  onWindowsUpdated: (cb) => subscribe('win32:windows', cb),
  onSystemStateUpdated: (cb) => subscribe('win32:system-state', cb),
  onWeatherUpdated: (cb) => subscribe('weather:updated', cb),
};

contextBridge.exposeInMainWorld('winterDesk', api);
