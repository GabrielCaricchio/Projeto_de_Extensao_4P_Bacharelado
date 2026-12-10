import { Injectable, signal } from '@angular/core';

export type ColorMode = 'dark' | 'light';

export const COLOR_MODE_STORAGE_KEY = 'cybertech-color-mode';
export const STATIC_MODE_STORAGE_KEY = 'cybertech-static-mode';

@Injectable({ providedIn: 'root' })
export class DisplayPreferencesService {
  readonly colorMode = signal<ColorMode>('dark');
  readonly staticMode = signal<boolean>(false);

  private colorListeners: Array<(mode: ColorMode) => void> = [];
  private staticListeners: Array<(isStatic: boolean) => void> = [];

  constructor() {
    this.colorMode.set(this.readStoredColorMode());
    this.staticMode.set(this.readStoredStaticMode());
    this.applyColorMode();
    this.applyStaticMode();
  }

  toggleColorMode(): ColorMode {
    const next: ColorMode = this.colorMode() === 'dark' ? 'light' : 'dark';
    this.setColorMode(next);
    return next;
  }

  setColorMode(mode: ColorMode): void {
    if (this.colorMode() === mode) return;
    this.colorMode.set(mode);
    this.applyColorMode();
    this.store(COLOR_MODE_STORAGE_KEY, mode);
    this.colorListeners.forEach((fn) => fn(mode));
  }

  toggleStaticMode(): boolean {
    const next = !this.staticMode();
    this.setStaticMode(next);
    return next;
  }

  setStaticMode(isStatic: boolean): void {
    if (this.staticMode() === isStatic) return;
    this.staticMode.set(isStatic);
    this.applyStaticMode();
    this.store(STATIC_MODE_STORAGE_KEY, String(isStatic));
    this.staticListeners.forEach((fn) => fn(isStatic));
  }

  onColorModeChange(fn: (mode: ColorMode) => void): () => void {
    this.colorListeners.push(fn);
    return () => {
      this.colorListeners = this.colorListeners.filter((l) => l !== fn);
    };
  }

  onStaticModeChange(fn: (isStatic: boolean) => void): () => void {
    this.staticListeners.push(fn);
    return () => {
      this.staticListeners = this.staticListeners.filter((l) => l !== fn);
    };
  }

  private applyColorMode(): void {
    if (typeof document === 'undefined') return;
    const mode = this.colorMode();
    document.documentElement.setAttribute('data-color-mode', mode);
    document.documentElement.classList.toggle('light-mode', mode === 'light');
    document.body?.classList.toggle('light-mode', mode === 'light');
  }

  private applyStaticMode(): void {
    if (typeof document === 'undefined') return;
    const isStatic = this.staticMode();
    document.documentElement.setAttribute('data-static-mode', String(isStatic));
    document.documentElement.classList.toggle('static-mode', isStatic);
    document.body?.classList.toggle('static-mode', isStatic);
  }

  private readStoredColorMode(): ColorMode {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(COLOR_MODE_STORAGE_KEY) : null;
      if (raw === 'light' || raw === 'dark') return raw;
    } catch {
      // Storage unavailable
    }
    return 'dark';
  }

  private readStoredStaticMode(): boolean {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STATIC_MODE_STORAGE_KEY) : null;
      if (raw === 'true') return true;
      if (raw === 'false') return false;
    } catch {
      // Storage unavailable
    }
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  }

  private store(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Storage unavailable (private mode etc.)
    }
  }
}
