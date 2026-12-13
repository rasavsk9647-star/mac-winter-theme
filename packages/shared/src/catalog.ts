import type { FolderIconItem, WallpaperItem } from './types';

/**
 * 11 Winter Wallpapers (8 standard + 3 secret unlocked via Santa's presents).
 */
export const WINTER_WALLPAPERS: WallpaperItem[] = [
  {
    id: 'monet-magpie',
    title: 'The Magpie in Winter',
    artist: 'Claude Monet (1869)',
    year: '1869',
    palette: ['#d9e4f0', '#6d84a3', '#1e2c42'],
    secret: false,
    effectHint: 'snow',
  },
  {
    id: 'hiroshige-kambara',
    title: 'Evening Snow at Kambara',
    artist: 'Utagawa Hiroshige',
    year: '1833',
    palette: ['#18263c', '#4f6d8f', '#e8eef5'],
    secret: false,
    effectHint: 'snow',
  },
  {
    id: 'bruegel-hunters',
    title: 'Hunters in the Snow',
    artist: 'Pieter Bruegel the Elder',
    year: '1565',
    palette: ['#293f4d', '#8da4ad', '#f0ece1'],
    secret: false,
    effectHint: 'frost',
  },
  {
    id: 'jansson-nocturne',
    title: 'Riddarfjärden Nocturne',
    artist: 'Eugène Jansson',
    year: '1898',
    palette: ['#0a1730', '#1d3c6e', '#f4c27e'],
    secret: false,
    effectHint: 'aurora',
  },
  {
    id: 'klever-winter-sunset',
    title: 'Winter Sunset in the Forest',
    artist: 'Julius von Klever',
    year: '1891',
    palette: ['#2b1f2e', '#d67847', '#f7c27a'],
    secret: false,
    effectHint: 'hearth',
  },
  {
    id: 'monsted-brook',
    title: 'Snowy Forest Brook',
    artist: 'Peder Mørk Mønsted',
    year: '1908',
    palette: ['#2b3948', '#8ba0b3', '#f4f7fb'],
    secret: false,
    effectHint: 'snow',
  },
  {
    id: 'monet-argenteuil',
    title: 'Snow at Argenteuil',
    artist: 'Claude Monet',
    year: '1875',
    palette: ['#3d4f66', '#9db0c4', '#f2efe9'],
    secret: false,
    effectHint: 'snow',
  },
  {
    id: 'hiroshige-ochanomizu',
    title: 'Snowy Morning at Ochanomizu',
    artist: 'Utagawa Hiroshige',
    year: '1853',
    palette: ['#13243b', '#3a6289', '#f5ecdd'],
    secret: false,
    effectHint: 'frost',
  },
  // 3 Secret Wallpapers unlocked by clicking Santa's presents
  {
    id: 'secret-alpine-aurora',
    title: 'Midnight Alpine Aurora',
    artist: 'WinterDesk Studio',
    year: 'Secret',
    palette: ['#071220', '#2b9e8f', '#f4c27e'],
    secret: true,
    effectHint: 'aurora',
  },
  {
    id: 'secret-cabin-hearth',
    title: 'Nordic Cabin Hearth',
    artist: 'WinterDesk Studio',
    year: 'Secret',
    palette: ['#1c1412', '#c96a2e', '#f7c27a'],
    secret: true,
    effectHint: 'hearth',
  },
  {
    id: 'secret-starlight-sleigh',
    title: 'Starlight Over Pine Ridge',
    artist: 'WinterDesk Studio',
    year: 'Secret',
    palette: ['#0a1322', '#33527d', '#f5ecdd'],
    secret: true,
    effectHint: 'snow',
  },
];

/**
 * 12 One-Click Christmas & Winter Folder Icons for Windows.
 */
export const FOLDER_ICONS: FolderIconItem[] = [
  { id: 'snow-capped', name: 'Snow-capped', subtitle: 'Fresh powder on classic folder', accentColor: '#e8f1ff', badge: '❄️' },
  { id: 'gift-box', name: 'Gift box', subtitle: 'Crimson wrap & gold ribbon', accentColor: '#d94848', badge: '🎁' },
  { id: 'pine-green', name: 'Pine green', subtitle: 'Evergreen & warm fairy lights', accentColor: '#2e6f4e', badge: '🌲' },
  { id: 'gingerbread', name: 'Gingerbread', subtitle: 'Spiced cookie & white icing', accentColor: '#b8743c', badge: '🏠' },
  { id: 'frosted-glass', name: 'Frosted glass', subtitle: 'Translucent ice crystal', accentColor: '#9ed2ff', badge: '🧊' },
  { id: 'hot-cocoa', name: 'Hot cocoa', subtitle: 'Warm mug & marshmallow steam', accentColor: '#7a4932', badge: '☕' },
  { id: 'gingerbread-man', name: 'Gingerbread man', subtitle: 'Festive cookie emblem', accentColor: '#c98242', badge: '🍪' },
  { id: 'fireplace', name: 'Fireplace', subtitle: 'Crackling embers & hearthstone', accentColor: '#e87d35', badge: '🔥' },
  { id: 'yule-log', name: 'Yule log', subtitle: 'Birchwood & holly berries', accentColor: '#6e4c36', badge: '🪵' },
  { id: 'knit-sweater', name: 'Knit sweater', subtitle: 'Cozy Nordic fair-isle pattern', accentColor: '#b53c4a', badge: '🧶' },
  { id: 'candy-cane', name: 'Candy cane', subtitle: 'Peppermint swirl stripes', accentColor: '#e04f5f', badge: '🍬' },
  { id: 'starry-night', name: 'Starry night', subtitle: 'Deep winter sky & gold stars', accentColor: '#1d355e', badge: '✨' },
];
