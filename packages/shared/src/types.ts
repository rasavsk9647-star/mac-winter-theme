export type WeatherCondition = 'snow' | 'rain' | 'fog' | 'storm' | 'clear_night';

export type PlayAction =
  | 'snowball_fight'
  | 'bury_desktop'
  | 'snowplough'
  | 'frost_scrape'
  | 'santa_visit'
  | 'snow_globe';

export interface AppSettings {
  // 9 Core Toggles
  fallingSnow: boolean;
  snowOnWindows: boolean;
  sounds: boolean;
  christmasLights: boolean;
  fireplace: boolean;
  santaVisits: boolean;
  snowGlobe: boolean;
  liveWeather: boolean;
  lightning: boolean;

  // Fine-tuning & Safety
  snowIntensity: number; // 0.25 to 2.0
  windStrength: number;  // -1.0 to 1.0
  soundVolume: number;   // 0.0 to 1.0
  frostActive: boolean;
  autoPauseFullscreen: boolean;
  batterySaver: boolean;

  // Weather & Location
  city: string;
  latitude: number | null;
  longitude: number | null;
  manualWeather: WeatherCondition | null;

  // Unlocks & Persistence
  unlockedWallpapers: string[];
  activeWallpaperId: string | null;
  wallpaperMode: 'animated' | 'still';
  originalWallpaperPath: string | null;
  fireplacePos: { x: number; y: number } | null;
  licenseKey: string | null;
}

export const DEFAULT_SETTINGS: AppSettings = {
  fallingSnow: true,
  snowOnWindows: true,
  sounds: false,
  christmasLights: true,
  fireplace: false,
  santaVisits: true,
  snowGlobe: false,
  liveWeather: false,
  lightning: false,

  snowIntensity: 1.0,
  windStrength: 0.15,
  soundVolume: 0.55,
  frostActive: false,
  autoPauseFullscreen: true,
  batterySaver: true,

  city: 'Reykjavik',
  latitude: 64.1466,
  longitude: -21.9426,
  manualWeather: null,

  unlockedWallpapers: [],
  activeWallpaperId: null,
  wallpaperMode: 'animated',
  originalWallpaperPath: null,
  fireplacePos: null,
  licenseKey: null,
};

export interface WeatherState {
  city: string;
  condition: WeatherCondition;
  temperatureC: number;
  windKmh: number;
  description: string;
  updatedAt: string;
}

export interface WindowRect {
  hwnd: string;
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
  isFocused: boolean;
}

export interface WallpaperItem {
  id: string;
  title: string;
  artist: string;
  year: string;
  palette: [string, string, string];
  secret: boolean;
  effectHint: 'snow' | 'aurora' | 'hearth' | 'frost';
}

export interface FolderIconItem {
  id: string;
  name: string;
  subtitle: string;
  accentColor: string;
  badge: string;
}
