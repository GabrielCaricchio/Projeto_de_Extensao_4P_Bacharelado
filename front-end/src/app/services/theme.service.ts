import { Injectable, inject, signal } from '@angular/core';
import { TacticalAudioService } from './tactical-audio.service';
import { env, redrawManagedCanvases, setEngineStaticMode } from '../core/cyber-engine';

export type CyberTheme = 'cyan' | 'red';
export type CyberAppearance = 'dark' | 'light';

export const CYBER_APPEARANCE_STORAGE_KEY = 'cybertech-cyber-appearance';
export const CYBER_STATIC_STORAGE_KEY = 'cybertech-cyber-static';

function safeReadStorage(key: string): string | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

function safeWriteStorage(key: string, value: string): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, value);
    }
  } catch {
    // ignore storage quota / privacy mode errors
  }
}

function readInitialAppearance(): CyberAppearance {
  return safeReadStorage(CYBER_APPEARANCE_STORAGE_KEY) === 'light' ? 'light' : 'dark';
}

function readInitialStaticMode(): boolean {
  const saved = safeReadStorage(CYBER_STATIC_STORAGE_KEY);
  if (saved === 'true') return true;
  if (saved === 'false') return false;
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  return false;
}

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly audio = inject(TacticalAudioService);

  readonly theme = signal<CyberTheme>('cyan');
  readonly mix = signal<number>(0);
  readonly appearance = signal<CyberAppearance>(readInitialAppearance());
  readonly staticMode = signal<boolean>(readInitialStaticMode());

  private listeners: Array<(theme: CyberTheme) => void> = [];
  private appearanceListeners: Array<(appearance: CyberAppearance) => void> = [];
  private staticListeners: Array<(staticMode: boolean) => void> = [];

  setTheme(theme: CyberTheme): void {
    if (this.theme() === theme) return;
    this.theme.set(theme);

    if (typeof document !== 'undefined') {
      document.body.classList.remove('theme-cyan', 'theme-red');
      document.body.classList.add(`theme-${theme}`);
      document.body.setAttribute('data-theme', theme);
    }

    if (theme === 'red') {
      this.audio.playAlertTone();
    } else {
      this.audio.playTone(660, 0.12, 'triangle', 0.05);
    }

    this.listeners.forEach((fn) => fn(theme));
  }

  onThemeChange(fn: (theme: CyberTheme) => void): () => void {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== fn);
    };
  }

  setAppearance(appearance: CyberAppearance): void {
    if (this.appearance() === appearance) {
      this.applyCyberBodyFlags(true);
      return;
    }
    this.appearance.set(appearance);
    safeWriteStorage(CYBER_APPEARANCE_STORAGE_KEY, appearance);
    this.applyCyberBodyFlags(true);
    redrawManagedCanvases();
    this.audio.playTone(appearance === 'light' ? 760 : 540, 0.08, 'sine', 0.04);
    this.appearanceListeners.forEach((fn) => fn(appearance));
  }

  toggleAppearance(): CyberAppearance {
    const next: CyberAppearance = this.appearance() === 'light' ? 'dark' : 'light';
    this.setAppearance(next);
    return next;
  }

  onAppearanceChange(fn: (appearance: CyberAppearance) => void): () => void {
    this.appearanceListeners.push(fn);
    return () => {
      this.appearanceListeners = this.appearanceListeners.filter((l) => l !== fn);
    };
  }

  setStaticMode(enabled: boolean): void {
    if (this.staticMode() === enabled) {
      this.applyCyberBodyFlags(true);
      return;
    }
    this.staticMode.set(enabled);
    safeWriteStorage(CYBER_STATIC_STORAGE_KEY, String(enabled));
    this.applyCyberBodyFlags(true);
    this.audio.playTone(enabled ? 480 : 720, 0.07, 'sine', 0.03);
    this.staticListeners.forEach((fn) => fn(enabled));
  }

  toggleStaticMode(): boolean {
    const next = !this.staticMode();
    this.setStaticMode(next);
    return next;
  }

  onStaticModeChange(fn: (enabled: boolean) => void): () => void {
    this.staticListeners.push(fn);
    return () => {
      this.staticListeners = this.staticListeners.filter((l) => l !== fn);
    };
  }

  syncBodyState(cyberActive: boolean): void {
    this.applyCyberBodyFlags(cyberActive);
    if (cyberActive) {
      redrawManagedCanvases();
    }
  }

  private applyCyberBodyFlags(cyberActive: boolean): void {
    const light = cyberActive && this.appearance() === 'light';
    const staticOn = cyberActive && this.staticMode();
    env.light = light;
    setEngineStaticMode(staticOn);

    if (typeof document !== 'undefined') {
      document.body.classList.toggle('cyber-light-theme', light);
      document.body.classList.toggle('cyber-static-mode', staticOn);
      if (cyberActive) {
        document.body.setAttribute('data-cyber-appearance', this.appearance());
        document.body.setAttribute('data-cyber-static', staticOn ? 'on' : 'off');
      } else {
        document.body.removeAttribute('data-cyber-appearance');
        document.body.removeAttribute('data-cyber-static');
      }
    }
  }
}
