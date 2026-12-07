import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { TacticalAudioService } from './tactical-audio.service';

describe('TacticalAudioService', () => {
  let service: TacticalAudioService;
  let originalAudioContext: unknown;
  let mockOsc: {
    type: OscillatorType;
    frequency: {
      setValueAtTime: ReturnType<typeof vi.fn>;
      linearRampToValueAtTime: ReturnType<typeof vi.fn>;
      exponentialRampToValueAtTime: ReturnType<typeof vi.fn>;
    };
    connect: ReturnType<typeof vi.fn>;
    start: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
  };
  let mockGain: {
    gain: {
      setValueAtTime: ReturnType<typeof vi.fn>;
      exponentialRampToValueAtTime: ReturnType<typeof vi.fn>;
    };
    connect: ReturnType<typeof vi.fn>;
  };
  let mockCtx: {
    state: AudioContextState;
    currentTime: number;
    destination: object;
    resume: ReturnType<typeof vi.fn>;
    createOscillator: ReturnType<typeof vi.fn>;
    createGain: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    originalAudioContext = window.AudioContext;

    mockOsc = {
      type: 'sine',
      frequency: {
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn()
      },
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn()
    };

    mockGain = {
      gain: {
        setValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn()
      },
      connect: vi.fn()
    };

    mockCtx = {
      state: 'suspended',
      currentTime: 1.5,
      destination: {},
      resume: vi.fn(() => {
        mockCtx.state = 'running';
      }),
      createOscillator: vi.fn(() => mockOsc),
      createGain: vi.fn(() => mockGain)
    };

    (window as unknown as { AudioContext: unknown }).AudioContext = function MockAudioContext() {
      return mockCtx;
    };

    TestBed.configureTestingModule({ providers: [TacticalAudioService] });
    service = TestBed.inject(TacticalAudioService);
  });

  afterEach(() => {
    (window as unknown as { AudioContext: unknown }).AudioContext = originalAudioContext;
  });

  it('starts disabled and ignores playback calls until enabled', () => {
    expect(service.audioEnabled()).toBe(false);

    service.playTone();
    service.playAlertTone();
    service.playContainmentShield();

    expect(mockCtx.createOscillator).not.toHaveBeenCalled();
  });

  it('toggles audio on, resumes suspended context, and triggers sound effects', () => {
    expect(service.toggleAudio()).toBe(true);
    expect(service.audioEnabled()).toBe(true);
    expect(mockCtx.resume).toHaveBeenCalledTimes(1);
    expect(mockOsc.start).toHaveBeenCalledTimes(1);

    service.playAlertTone();
    expect(mockOsc.type).toBe('sawtooth');
    expect(mockOsc.frequency.linearRampToValueAtTime).toHaveBeenCalledTimes(2);

    service.playContainmentShield();
    expect(mockOsc.type).toBe('triangle');
    expect(mockOsc.frequency.exponentialRampToValueAtTime).toHaveBeenCalled();

    expect(service.toggleAudio()).toBe(false);
    expect(service.audioEnabled()).toBe(false);
  });

  it('handles audio context errors silently without throwing', () => {
    service.toggleAudio();
    mockCtx.createOscillator.mockImplementation(() => {
      throw new Error('Audio blocked');
    });

    expect(() => service.playTone(500, 0.05)).not.toThrow();
  });
});
