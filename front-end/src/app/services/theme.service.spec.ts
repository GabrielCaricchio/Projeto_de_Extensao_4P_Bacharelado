import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { TacticalAudioService } from './tactical-audio.service';
import {
  CYBER_APPEARANCE_STORAGE_KEY,
  CYBER_STATIC_STORAGE_KEY,
  ThemeService
} from './theme.service';
import { env, isMotionDisabled } from '../core/cyber-engine';

describe('ThemeService', () => {
  let service: ThemeService;
  let audioSpy: { playAlertTone: ReturnType<typeof vi.fn>; playTone: ReturnType<typeof vi.fn> };

  const resetDomAndStorage = () => {
    document.body.classList.remove(
      'theme-cyan',
      'theme-red',
      'cyber-light-theme',
      'cyber-static-mode',
      'cyber-motion-enabled'
    );
    document.body.removeAttribute('data-theme');
    document.body.removeAttribute('data-cyber-appearance');
    document.body.removeAttribute('data-cyber-static');
    localStorage.removeItem(CYBER_APPEARANCE_STORAGE_KEY);
    localStorage.removeItem(CYBER_STATIC_STORAGE_KEY);
    env.light = false;
    env.staticMode = false;
    env.motionOverride = false;
    env.reduced = false;
  };

  beforeEach(() => {
    resetDomAndStorage();
    audioSpy = {
      playAlertTone: vi.fn(),
      playTone: vi.fn()
    };

    TestBed.configureTestingModule({
      providers: [
        ThemeService,
        { provide: TacticalAudioService, useValue: audioSpy }
      ]
    });

    service = TestBed.inject(ThemeService);
  });

  afterEach(() => {
    resetDomAndStorage();
  });

  it('defaults to cyan theme, dark appearance, and motion enabled when storage is empty', () => {
    expect(service.theme()).toBe('cyan');
    expect(service.mix()).toBe(0);
    expect(service.appearance()).toBe('dark');
    expect(service.staticMode()).toBe(false);
  });

  it('switches to red, updates body classes, plays alert tone, and notifies listeners', () => {
    const received: string[] = [];
    const unsubscribe = service.onThemeChange((theme) => received.push(theme));

    service.setTheme('red');

    expect(service.theme()).toBe('red');
    expect(document.body.classList.contains('theme-red')).toBe(true);
    expect(document.body.classList.contains('theme-cyan')).toBe(false);
    expect(document.body.getAttribute('data-theme')).toBe('red');
    expect(audioSpy.playAlertTone).toHaveBeenCalledTimes(1);
    expect(received).toEqual(['red']);

    // Repetir mesmo tema não dispara som nem listeners
    service.setTheme('red');
    expect(audioSpy.playAlertTone).toHaveBeenCalledTimes(1);
    expect(received).toEqual(['red']);

    unsubscribe();
    service.setTheme('cyan');
    expect(service.theme()).toBe('cyan');
    expect(document.body.classList.contains('theme-cyan')).toBe(true);
    expect(document.body.classList.contains('theme-red')).toBe(false);
    expect(audioSpy.playTone).toHaveBeenCalledWith(660, 0.12, 'triangle', 0.05);
    expect(received).toEqual(['red']);
  });

  it('toggles cybernetic appearance between dark and light and persists in localStorage', () => {
    const received: string[] = [];
    const unsubscribe = service.onAppearanceChange((mode) => received.push(mode));

    expect(service.toggleAppearance()).toBe('light');
    expect(service.appearance()).toBe('light');
    expect(localStorage.getItem(CYBER_APPEARANCE_STORAGE_KEY)).toBe('light');
    expect(document.body.classList.contains('cyber-light-theme')).toBe(true);
    expect(document.body.getAttribute('data-cyber-appearance')).toBe('light');
    expect(env.light).toBe(true);
    expect(received).toEqual(['light']);

    expect(service.toggleAppearance()).toBe('dark');
    expect(service.appearance()).toBe('dark');
    expect(localStorage.getItem(CYBER_APPEARANCE_STORAGE_KEY)).toBe('dark');
    expect(document.body.classList.contains('cyber-light-theme')).toBe(false);
    expect(env.light).toBe(false);
    expect(received).toEqual(['light', 'dark']);

    unsubscribe();
  });

  it('toggles static reduced-motion mode, updates engine/body flags, and clears flags when exiting cyber mode', () => {
    const received: boolean[] = [];
    const unsubscribe = service.onStaticModeChange((enabled) => received.push(enabled));

    service.setAppearance('light');
    expect(service.toggleStaticMode()).toBe(true);
    expect(service.staticMode()).toBe(true);
    expect(localStorage.getItem(CYBER_STATIC_STORAGE_KEY)).toBe('true');
    expect(document.body.classList.contains('cyber-static-mode')).toBe(true);
    expect(document.body.getAttribute('data-cyber-static')).toBe('on');
    expect(env.staticMode).toBe(true);
    expect(received).toEqual([true]);

    // Sair do modo cibernético limpa as classes do body mas preserva as preferências salvas
    service.syncBodyState(false);
    expect(document.body.classList.contains('cyber-light-theme')).toBe(false);
    expect(document.body.classList.contains('cyber-static-mode')).toBe(false);
    expect(document.body.hasAttribute('data-cyber-appearance')).toBe(false);
    expect(document.body.hasAttribute('data-cyber-static')).toBe(false);
    expect(env.light).toBe(false);
    expect(env.staticMode).toBe(false);

    // Retornar ao modo cibernético reaplica tema claro e modo estático salvos
    service.syncBodyState(true);
    expect(document.body.classList.contains('cyber-light-theme')).toBe(true);
    expect(document.body.classList.contains('cyber-static-mode')).toBe(true);
    expect(env.light).toBe(true);
    expect(env.staticMode).toBe(true);

    expect(service.toggleStaticMode()).toBe(false);
    expect(document.body.classList.contains('cyber-static-mode')).toBe(false);
    expect(document.body.classList.contains('cyber-motion-enabled')).toBe(true);
    expect(env.staticMode).toBe(false);

    // Even if OS reduced motion is active, Cybernetic Mode with ESTÁTICO OFF enables motion
    env.reduced = true;
    service.syncBodyState(true);
    expect(isMotionDisabled()).toBe(false);
    expect(document.body.classList.contains('cyber-motion-enabled')).toBe(true);

    unsubscribe();
  });
});

