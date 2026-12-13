import React, { useEffect, useState } from 'react';
import {
  CloudSnow,
  CloudSun,
  Flame,
  FolderOpen,
  Gift,
  Globe,
  Layers,
  Lightbulb,
  Lock,
  Minus,
  RotateCcw,
  Snowflake,
  Sparkles,
  Truck,
  Volume2,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import {
  DEFAULT_SETTINGS,
  FOLDER_ICONS,
  WINTER_WALLPAPERS,
  type AppSettings,
  type PlayAction,
  type WeatherCondition,
  type WeatherState,
  type WindowRect,
} from '@winterdesk/shared';
import type { SystemState } from '../../electron/win32/systemState';

type TabId = 'effects' | 'weather' | 'wallpapers' | 'folders';

type ToggleKey =
  | 'fallingSnow'
  | 'snowOnWindows'
  | 'sounds'
  | 'christmasLights'
  | 'fireplace'
  | 'santaVisits'
  | 'snowGlobe'
  | 'liveWeather'
  | 'lightning';

const TOGGLES: { key: ToggleKey; label: string; icon: React.ReactNode }[] = [
  { key: 'fallingSnow', label: 'Falling snow', icon: <Snowflake size={16} /> },
  { key: 'snowOnWindows', label: 'Snow on windows', icon: <Layers size={16} /> },
  { key: 'sounds', label: 'Sounds', icon: <Volume2 size={16} /> },
  { key: 'christmasLights', label: 'Christmas lights', icon: <Lightbulb size={16} /> },
  { key: 'fireplace', label: 'Fireplace', icon: <Flame size={16} /> },
  { key: 'santaVisits', label: 'Santa visits', icon: <Gift size={16} /> },
  { key: 'snowGlobe', label: 'Snow globe', icon: <Globe size={16} /> },
  { key: 'liveWeather', label: 'Live weather', icon: <CloudSun size={16} /> },
  { key: 'lightning', label: 'Lightning', icon: <Zap size={16} /> },
];

const PLAY_ACTIONS: { action: PlayAction; label: string; icon: React.ReactNode }[] = [
  { action: 'snowball_fight', label: 'Snowball fight', icon: <CloudSnow size={15} /> },
  { action: 'bury_desktop', label: 'Bury desktop', icon: <Layers size={15} /> },
  { action: 'snowplough', label: 'Send snowplough', icon: <Truck size={15} /> },
  { action: 'frost_scrape', label: 'Frost to scrape', icon: <Sparkles size={15} /> },
  { action: 'santa_visit', label: 'Call Santa now', icon: <Gift size={15} /> },
];

const WEATHER_PRESETS: { cond: WeatherCondition; label: string }[] = [
  { cond: 'snow', label: 'Snow' },
  { cond: 'rain', label: 'Rain' },
  { cond: 'fog', label: 'Fog' },
  { cond: 'storm', label: 'Storm' },
  { cond: 'clear_night', label: 'Clear Night' },
];

export const App: React.FC = () => {
  const [tab, setTab] = useState<TabId>('effects');
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [windows, setWindows] = useState<WindowRect[]>([]);
  const [sysState, setSysState] = useState<SystemState>({
    isFullscreenApp: false,
    onBattery: false,
    batteryPercent: 100,
  });

  // Weather state
  const [cityInput, setCityInput] = useState('Reykjavik');
  const [weather, setWeather] = useState<WeatherState | null>(null);
  const [wxMsg, setWxMsg] = useState<string | null>(null);

  // Folders state
  const [selectedFolder, setSelectedFolder] = useState<string>('');
  const [folderMsg, setFolderMsg] = useState<string | null>(null);

  useEffect(() => {
    window.winterDesk.getSettings().then((s) => {
      setSettings(s);
      setCityInput(s.city || 'Reykjavik');
    });
    window.winterDesk.getQuickFolder('desktop').then(setSelectedFolder);
    const unsubSettings = window.winterDesk.onSettingsChanged(setSettings);
    const unsubWin = window.winterDesk.onWindowsUpdated(setWindows);
    const unsubSys = window.winterDesk.onSystemStateUpdated(setSysState);
    const unsubWx = window.winterDesk.onWeatherUpdated(setWeather);
    return () => {
      unsubSettings();
      unsubWin();
      unsubSys();
      unsubWx();
    };
  }, []);

  const toggle = (key: ToggleKey) => {
    void window.winterDesk.updateSettings({ [key]: !settings[key] });
  };

  const handleFetchWeather = async () => {
    setWxMsg('Fetching live weather...');
    try {
      const res = await window.winterDesk.fetchWeather(cityInput);
      setWeather(res);
      setWxMsg(null);
    } catch (err) {
      setWxMsg(err instanceof Error ? err.message : 'Could not fetch weather');
    }
  };

  const handleApplyFolder = async (iconId: string) => {
    if (!selectedFolder) return;
    const res = await window.winterDesk.applyFolderIcon(selectedFolder, iconId);
    setFolderMsg(res.ok ? `Applied "${iconId}" icon to folder!` : res.error ?? 'Failed');
  };

  const handleRestoreFolder = async () => {
    if (!selectedFolder) return;
    const res = await window.winterDesk.restoreFolderIcon(selectedFolder);
    setFolderMsg(res.ok ? 'Restored original folder icon.' : res.error ?? 'Failed');
  };

  return (
    <div className="control-shell">
      <header className="titlebar">
        <div className="brand">
          <span className="brand-dot" />
          <span className="brand-title">WinterDesk</span>
          <span className="brand-badge">Windows</span>
        </div>
        <div className="window-actions">
          <button className="win-btn" title="Minimize" onClick={() => window.winterDesk.minimizeControl()}>
            <Minus size={13} />
          </button>
          <button className="win-btn" title="Hide to Tray" onClick={() => window.winterDesk.hideControlToTray()}>
            <X size={13} />
          </button>
        </div>
      </header>

      <nav className="tabs">
        {(['effects', 'weather', 'wallpapers', 'folders'] as TabId[]).map((t) => (
          <button
            key={t}
            className={`tab-btn ${tab === t ? 'active' : ''}`}
            onClick={() => setTab(t)}
          >
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </nav>

      <main className="content">
        {tab === 'effects' && (
          <>
            <div>
              <div className="section-label">Desktop Effects</div>
              <div className="toggle-grid">
                {TOGGLES.map((item) => {
                  const active = settings[item.key];
                  return (
                    <button
                      key={item.key}
                      className={`toggle-tile ${active ? 'active' : ''}`}
                      onClick={() => toggle(item.key)}
                    >
                      <div className="toggle-tile-top">
                        {item.icon}
                        <span className="toggle-dot" />
                      </div>
                      <span className="toggle-name">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="section-label">Play &amp; Interactive</div>
              <div className="play-grid">
                {PLAY_ACTIONS.map((p) => (
                  <button
                    key={p.action}
                    className="play-btn"
                    onClick={() => window.winterDesk.triggerPlayAction(p.action)}
                  >
                    {p.icon}
                    <span>{p.label}</span>
                  </button>
                ))}
                {settings.frostActive && (
                  <button
                    className="play-btn"
                    style={{ borderColor: 'rgba(244, 194, 126, 0.5)', color: 'var(--accent-amber)' }}
                    onClick={() => void window.winterDesk.updateSettings({ frostActive: false })}
                  >
                    <X size={15} />
                    <span>Clear Frost (Esc)</span>
                  </button>
                )}
              </div>
              <div style={{ marginTop: 8, fontSize: 11, color: 'var(--text-muted)' }}>
                Tip: Hold <strong>Alt + Drag</strong> on the desktop to roll a snowman.
              </div>
            </div>

            <div>
              <div className="section-label">Snow Density &amp; Wind</div>
              <div className="toggle-tile" style={{ width: '100%', boxSizing: 'border-box', cursor: 'default' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', fontSize: 12 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <Wind size={14} /> Intensity
                  </span>
                  <span style={{ color: 'var(--accent-amber)' }}>{Math.round(settings.snowIntensity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.25}
                  max={2}
                  step={0.05}
                  value={settings.snowIntensity}
                  onChange={(e) =>
                    void window.winterDesk.updateSettings({ snowIntensity: parseFloat(e.target.value) })
                  }
                  style={{ width: '100%', accentColor: '#f4c27e' }}
                />
              </div>
            </div>
          </>
        )}

        {tab === 'weather' && (
          <>
            <div>
              <div className="section-label">Live City Weather Sync</div>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  className="glass-input"
                  value={cityInput}
                  onChange={(e) => setCityInput(e.target.value)}
                  placeholder="Enter city (e.g. London, Tokyo)"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleFetchWeather();
                  }}
                />
                <button className="amber-btn" onClick={() => void handleFetchWeather()}>
                  Sync
                </button>
              </div>
              {wxMsg && <div style={{ fontSize: 11.5, color: 'var(--accent-amber)', marginTop: 6 }}>{wxMsg}</div>}
              {weather && (
                <div className="toggle-tile active" style={{ width: '100%', boxSizing: 'border-box', marginTop: 10 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-heading)' }}>
                    {weather.city} — {weather.temperatureC}°C
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-subtle)' }}>
                    {weather.description} · Wind {weather.windKmh} km/h
                  </div>
                </div>
              )}
            </div>

            <div>
              <div className="section-label">Preview Weather Effects</div>
              <div className="play-grid">
                {WEATHER_PRESETS.map((p) => {
                  const active = settings.manualWeather === p.cond;
                  return (
                    <button
                      key={p.cond}
                      className="play-btn"
                      style={
                        active
                          ? { borderColor: 'var(--accent-amber)', color: 'var(--accent-amber)' }
                          : undefined
                      }
                      onClick={() =>
                        void window.winterDesk.updateSettings({
                          manualWeather: active ? null : p.cond,
                        })
                      }
                    >
                      <CloudSun size={15} />
                      <span>{p.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {tab === 'wallpapers' && (
          <>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div className="section-label" style={{ marginBottom: 0 }}>
                11 Winter Wallpapers
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  className={`tab-btn ${settings.wallpaperMode === 'animated' ? 'active' : ''}`}
                  onClick={() => void window.winterDesk.updateSettings({ wallpaperMode: 'animated' })}
                >
                  Animated
                </button>
                <button
                  className={`tab-btn ${settings.wallpaperMode === 'still' ? 'active' : ''}`}
                  onClick={() => void window.winterDesk.updateSettings({ wallpaperMode: 'still' })}
                >
                  Still
                </button>
                <button
                  className="tab-btn"
                  title="Restore Original Windows Wallpaper"
                  onClick={() => void window.winterDesk.restoreWallpaper()}
                >
                  <RotateCcw size={13} />
                </button>
              </div>
            </div>

            <div className="card-list">
              {WINTER_WALLPAPERS.map((wp) => {
                const locked = wp.secret && !settings.unlockedWallpapers.includes(wp.id);
                const active = settings.activeWallpaperId === wp.id;
                return (
                  <button
                    key={wp.id}
                    className={`wp-card ${active ? 'active' : ''}`}
                    disabled={locked}
                    onClick={() => void window.winterDesk.applyWallpaper(wp.id, settings.wallpaperMode)}
                    style={{ opacity: locked ? 0.55 : 1 }}
                  >
                    <div
                      className="wp-preview"
                      style={{
                        background: `linear-gradient(135deg, ${wp.palette[0]}, ${wp.palette[1]}, ${wp.palette[2]})`,
                      }}
                    >
                      <img
                        src={`./wallpapers/${wp.id}.jpg`}
                        alt={wp.title}
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      />
                      {locked && (
                        <div
                          style={{
                            position: 'absolute',
                            inset: 0,
                            display: 'grid',
                            placeItems: 'center',
                            background: 'rgba(10, 19, 34, 0.55)',
                          }}
                        >
                          <Lock size={15} color="#f4c27e" />
                        </div>
                      )}
                    </div>
                    <div className="wp-meta">
                      <div className="wp-title">{locked ? 'Santa Secret Gift' : wp.title}</div>
                      <div className="wp-artist">{wp.artist}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {tab === 'folders' && (
          <>
            <div>
              <div className="section-label">Target Windows Folder</div>
              <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
                <input
                  className="glass-input"
                  value={selectedFolder}
                  onChange={(e) => setSelectedFolder(e.target.value)}
                  placeholder="C:\Users\...\Desktop"
                />
                <button
                  className="amber-btn"
                  onClick={async () => {
                    const picked = await window.winterDesk.pickFolder();
                    if (picked) setSelectedFolder(picked);
                  }}
                >
                  <FolderOpen size={14} />
                </button>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                {(['desktop', 'documents', 'downloads'] as const).map((k) => (
                  <button
                    key={k}
                    className="play-btn"
                    style={{ flex: 1, justifyContent: 'center', padding: '6px 8px', fontSize: 11 }}
                    onClick={async () => setSelectedFolder(await window.winterDesk.getQuickFolder(k))}
                  >
                    {k.charAt(0).toUpperCase() + k.slice(1)}
                  </button>
                ))}
                <button
                  className="play-btn"
                  style={{ padding: '6px 10px', fontSize: 11 }}
                  title="Restore default folder icon"
                  onClick={() => void handleRestoreFolder()}
                >
                  <RotateCcw size={13} />
                </button>
              </div>
              {folderMsg && (
                <div style={{ fontSize: 11.5, color: 'var(--accent-amber)', marginTop: 6 }}>{folderMsg}</div>
              )}
            </div>

            <div>
              <div className="section-label">12 Christmas Folder Icons (One-Click)</div>
              <div className="folder-grid">
                {FOLDER_ICONS.map((icon) => (
                  <button
                    key={icon.id}
                    className="folder-chip"
                    onClick={() => void handleApplyFolder(icon.id)}
                  >
                    <img
                      src={`./icons/${icon.id}.png`}
                      alt={icon.name}
                      style={{ width: 42, height: 42, objectFit: 'contain' }}
                    />
                    <span>{icon.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </main>

      <footer className="statusbar">
        <span className="status-pill">
          <span className="status-green" />
          {windows.length} open {windows.length === 1 ? 'window' : 'windows'} tracked
        </span>
        <span>
          {sysState.isFullscreenApp
            ? 'Paused (Fullscreen)'
            : sysState.onBattery
              ? `Battery (${sysState.batteryPercent}%)`
              : '60fps GPU'}
        </span>
      </footer>
    </div>
  );
};
