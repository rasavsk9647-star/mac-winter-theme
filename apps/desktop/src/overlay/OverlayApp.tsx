import React, { useEffect, useRef } from 'react';
import {
  DEFAULT_SETTINGS,
  type AppSettings,
  type PlayAction,
  type WeatherCondition,
  type WindowRect,
} from '@winterdesk/shared';
import type { SystemState } from '../../electron/win32/systemState';
import { SoundEngine } from './SoundEngine';
import { SnowEngine } from './SnowEngine';
import { WindowEffects } from './WindowEffects';
import { InteractiveFX } from './InteractiveFX';
import { WeatherFX } from './WeatherFX';

export const OverlayApp: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const settingsRef = useRef<AppSettings>(DEFAULT_SETTINGS);
  const windowsRef = useRef<WindowRect[]>([]);
  const sysRef = useRef<SystemState>({ isFullscreenApp: false, onBattery: false, batteryPercent: 100 });
  const weatherCondRef = useRef<WeatherCondition | null>(null);
  const interactiveRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const sound = new SoundEngine();
    const snow = new SnowEngine(window.innerWidth, window.innerHeight);
    const winFx = new WindowEffects();
    const fx = new InteractiveFX(window.innerWidth, window.innerHeight);
    const weatherFx = new WeatherFX(window.innerWidth, window.innerHeight);

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      snow.resize(window.innerWidth, window.innerHeight);
      fx.resize(window.innerWidth, window.innerHeight);
    };
    resize();
    window.addEventListener('resize', resize);

    window.winterDesk.getSettings().then((s) => {
      settingsRef.current = s;
      if (s.fireplacePos) fx.fireplacePos = s.fireplacePos;
    });

    const unsubS = window.winterDesk.onSettingsChanged((s) => {
      settingsRef.current = s;
      if (!s.frostActive && interactiveRef.current) {
        interactiveRef.current = false;
        window.winterDesk.setOverlayInteractive(false);
      }
    });
    const unsubW = window.winterDesk.onWindowsUpdated((w) => {
      windowsRef.current = w;
    });
    const unsubSys = window.winterDesk.onSystemStateUpdated((st) => {
      sysRef.current = st;
    });
    const unsubWx = window.winterDesk.onWeatherUpdated((wx) => {
      weatherCondRef.current = wx.condition;
    });
    const unsubPlay = window.winterDesk.onPlayAction((action: PlayAction) => {
      if (action === 'snowball_fight') fx.triggerSnowballFight(sound);
      else if (action === 'bury_desktop') snow.triggerBuryDesktop();
      else if (action === 'snowplough') snow.triggerSnowplough();
      else if (action === 'frost_scrape') {
        fx.triggerFrost();
        void window.winterDesk.updateSettings({ frostActive: true });
      } else if (action === 'santa_visit') {
        fx.triggerSanta(sound);
      }
    });

    const updateInteractive = (next: boolean) => {
      if (next !== interactiveRef.current) {
        interactiveRef.current = next;
        window.winterDesk.setOverlayInteractive(next);
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      const s = settingsRef.current;
      const shouldInteract = e.altKey || fx.isPointInteractive(e.clientX, e.clientY, s);
      updateInteractive(shouldInteract);
      fx.handlePointerMove(e.clientX, e.clientY, e.altKey, s);
    };

    const onMouseDown = (e: MouseEvent) => {
      fx.handlePointerDown(
        e.clientX,
        e.clientY,
        e.altKey,
        settingsRef.current,
        (unlockedId) => {
          const prev = settingsRef.current.unlockedWallpapers;
          if (!prev.includes(unlockedId)) {
            void window.winterDesk.updateSettings({
              unlockedWallpapers: [...prev, unlockedId],
            });
          }
        },
        sound
      );
    };

    const onMouseUp = () => {
      fx.handlePointerUp();
      void window.winterDesk.updateSettings({ fireplacePos: fx.fireplacePos });
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && settingsRef.current.frostActive) {
        void window.winterDesk.updateSettings({ frostActive: false });
      }
      if (e.key === 'Alt') {
        updateInteractive(true);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Alt') {
        updateInteractive(false);
      }
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let rafId = 0;
    let time = 0;

    const tick = () => {
      rafId = requestAnimationFrame(tick);
      const settings = settingsRef.current;
      const sys = sysRef.current;

      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      if (settings.autoPauseFullscreen && sys.isFullscreenApp) {
        sound.update(false, 0, false);
        return;
      }

      time += 0.016;
      sound.update(settings.sounds, settings.soundVolume, settings.fireplace);

      const fpPos = settings.fireplace ? fx.fireplacePos : null;
      winFx.updateAndDraw(ctx, windowsRef.current, settings, time, window.innerHeight, snow, fpPos);
      snow.updateAndDraw(ctx, settings, time, sys.onBattery, fpPos);
      weatherFx.updateAndDraw(ctx, window.innerWidth, window.innerHeight, settings, weatherCondRef.current, time);
      fx.updateAndDraw(ctx, settings, windowsRef.current, time, sound);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      unsubS();
      unsubW();
      unsubSys();
      unsubWx();
      unsubPlay();
    };
  }, []);

  return <canvas ref={canvasRef} style={{ width: '100vw', height: '100vh', display: 'block' }} />;
};
