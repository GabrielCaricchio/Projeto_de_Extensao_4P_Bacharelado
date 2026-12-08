import { TestBed } from '@angular/core/testing';
import { FONT_SCALE_LEVELS, FONT_SCALE_STORAGE_KEY, FontSizeService } from './font-size.service';

describe('FontSizeService', () => {
  const create = () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [FontSizeService] });
    return TestBed.inject(FontSizeService);
  };

  beforeEach(() => {
    localStorage.removeItem(FONT_SCALE_STORAGE_KEY);
    document.documentElement.style.removeProperty('--font-scale');
  });

  it('starts at 100% and exposes the scale as a CSS variable', () => {
    const service = create();
    expect(service.percent()).toBe(100);
    expect(document.documentElement.style.getPropertyValue('--font-scale')).toBe('1');
  });

  it('increases, decreases, clamps at the limits and resets', () => {
    const service = create();
    service.increase();
    expect(service.percent()).toBe(113);
    expect(document.documentElement.style.getPropertyValue('--font-scale')).toBe('1.125');

    for (let i = 0; i < 20; i++) service.increase();
    expect(service.scale()).toBe(FONT_SCALE_LEVELS[FONT_SCALE_LEVELS.length - 1]);
    expect(service.canIncrease()).toBe(false);

    for (let i = 0; i < 20; i++) service.decrease();
    expect(service.scale()).toBe(FONT_SCALE_LEVELS[0]);
    expect(service.canDecrease()).toBe(false);

    service.reset();
    expect(service.percent()).toBe(100);
  });

  it('persists the choice and restores it, ignoring invalid stored values', () => {
    const first = create();
    first.increase();
    first.increase();
    expect(localStorage.getItem(FONT_SCALE_STORAGE_KEY)).toBe('3');

    expect(create().scale()).toBe(1.25);

    localStorage.setItem(FONT_SCALE_STORAGE_KEY, '99');
    expect(create().percent()).toBe(100);
    localStorage.setItem(FONT_SCALE_STORAGE_KEY, 'abc');
    expect(create().percent()).toBe(100);
  });
});
