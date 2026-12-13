import type { WinterDeskBridge } from '../electron/preload';

declare global {
  interface Window {
    winterDesk: WinterDeskBridge;
  }
}

export {};
