import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { TacticalAudioService } from './tactical-audio.service';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  let service: ThemeService;
  let audioSpy: { playAlertTone: ReturnType<typeof vi.fn>; playTone: ReturnType<typeof vi.fn> };

  beforeEach(() => {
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

    document.body.classList.remove('theme-cyan', 'theme-red');
    document.body.removeAttribute('data-theme');
    service = TestBed.inject(ThemeService);
  });

  it('defaults to cyan theme', () => {
    expect(service.theme()).toBe('cyan');
    expect(service.mix()).toBe(0);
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
});
