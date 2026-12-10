import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { vi } from 'vitest';
import { App } from './app';
import { QUIZ_QUESTIONS, TOPICS_DATA } from './core/topics-data';
import { FONT_SCALE_LEVELS, FONT_SCALE_STORAGE_KEY } from './services/font-size.service';
import { CYBER_APPEARANCE_STORAGE_KEY, CYBER_STATIC_STORAGE_KEY } from './services/theme.service';
import { HELP_CHANNELS } from './core/shared-content';

describe('App (Dual Experience: Mode Selector, Cybernetic & Simple)', () => {
  let fixture: ComponentFixture<App>;
  let compiled: HTMLElement;
  let httpMock: HttpTestingController;
  let origGetContext: typeof HTMLCanvasElement.prototype.getContext;

  const enterCyberneticMode = () => {
    const cyberBtn = compiled.querySelector<HTMLButtonElement>('#chooseCyberModeBtn');
    cyberBtn?.click();
    fixture.detectChanges();
  };

  const enterSimpleMode = () => {
    const simpleBtn = compiled.querySelector<HTMLButtonElement>('#chooseSimpleModeBtn');
    simpleBtn?.click();
    fixture.detectChanges();
  };

  beforeEach(async () => {
    origGetContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = vi.fn(() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;

    document.body.classList.remove(
      'modal-open',
      'menu-open',
      'theme-cyan',
      'theme-red',
      'cyber-mode-active',
      'simple-mode-active',
      'cyber-light-theme',
      'cyber-static-mode'
    );
    document.body.removeAttribute('data-cyber-appearance');
    document.body.removeAttribute('data-cyber-static');
    localStorage.removeItem(FONT_SCALE_STORAGE_KEY);
    localStorage.removeItem(CYBER_APPEARANCE_STORAGE_KEY);
    localStorage.removeItem(CYBER_STATIC_STORAGE_KEY);
    localStorage.removeItem('cybertech-simple-prefs');
    document.documentElement.style.removeProperty('--font-scale');

    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    fixture.detectChanges();
    compiled = fixture.nativeElement as HTMLElement;
  });

  afterEach(() => {
    httpMock.verify();
    fixture?.destroy();
    HTMLCanvasElement.prototype.getContext = origGetContext;
  });

  it('should create the app and display the mode lock screen first', () => {
    expect(fixture.componentInstance).toBeTruthy();
    expect(compiled.querySelector('#modeLockScreen')).toBeTruthy();
    expect(compiled.querySelector('#chooseSimpleModeBtn')).toBeTruthy();
    expect(compiled.querySelector('#chooseCyberModeBtn')).toBeTruthy();
  });

  it('unlocks cybernetic site when chosen and renders brand logo and official sections', () => {
    enterCyberneticMode();
    expect(compiled.querySelector('#modeLockScreen')).toBeNull();
    expect(compiled.querySelector('.brand-name')?.textContent).toContain('CyberTech');
    expect(compiled.querySelector('#hero')).toBeTruthy();
    expect(compiled.querySelector('#ameacas')).toBeTruthy();
    expect(compiled.querySelector('#chatbot')).toBeTruthy();
    expect(compiled.querySelector('#quiz')).toBeTruthy();
    expect(compiled.querySelector('#faq')).toBeTruthy();
    expect(compiled.querySelector('#canaisAjuda')).toBeTruthy();
    expect(compiled.querySelector('#topicModal')).toBeTruthy();
  });

  it('maps every threat card topicId in cybernetic mode to TOPICS_DATA', () => {
    enterCyberneticMode();
    const cards = Array.from(compiled.querySelectorAll<HTMLElement>('.threat-card[data-topic-id]'));
    expect(cards.length).toBe(TOPICS_DATA.length);

    const dataIds = new Set(TOPICS_DATA.map((t) => t.id));
    for (const card of cards) {
      expect(dataIds.has(card.dataset['topicId'] || '')).toBe(true);
    }
  });

  it('filters topic cards by category in cybernetic mode', () => {
    enterCyberneticMode();
    const golpesBtn = compiled.querySelector<HTMLButtonElement>('.topic-filter-btn[data-cat="golpes"]');
    const allBtn = compiled.querySelector<HTMLButtonElement>('.topic-filter-btn[data-cat="all"]');
    const cards = Array.from(compiled.querySelectorAll<HTMLElement>('.threat-card[data-cat]'));

    golpesBtn!.click();
    expect(golpesBtn!.classList.contains('active')).toBe(true);
    expect(allBtn!.classList.contains('active')).toBe(false);

    const visibleGolpes = cards.filter((c) => !c.classList.contains('is-hidden'));
    expect(visibleGolpes.length).toBeGreaterThan(0);
    expect(visibleGolpes.every((c) => c.dataset['cat'] === 'golpes')).toBe(true);

    allBtn!.click();
    expect(cards.every((c) => !c.classList.contains('is-hidden'))).toBe(true);
  });

  it('opens topic modal in cybernetic mode, closes on Escape, and pre-fills chatbot prompt', () => {
    enterCyberneticMode();
    const phishingCard = compiled.querySelector<HTMLElement>('.threat-card[data-topic-id="phishing"]');
    const openBtn = phishingCard?.querySelector<HTMLButtonElement>('.btn-open-topic-guide');
    const modal = compiled.querySelector<HTMLElement>('#topicModal');
    const closeBtn = compiled.querySelector<HTMLButtonElement>('#closeTopicModalBtn');
    const askBotBtn = compiled.querySelector<HTMLButtonElement>('#btnAskBotAboutTopic');
    const chatInput = compiled.querySelector<HTMLInputElement>('#chatInputText');

    openBtn!.click();
    expect(modal!.classList.contains('open')).toBe(true);
    expect(compiled.querySelector('#topicModalTitle')?.textContent).toContain('Phishing');

    closeBtn!.click();
    expect(modal!.classList.contains('open')).toBe(false);

    phishingCard!.click();
    expect(modal!.classList.contains('open')).toBe(true);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(modal!.classList.contains('open')).toBe(false);

    phishingCard!.click();
    askBotBtn!.click();
    expect(modal!.classList.contains('open')).toBe(false);
    expect(chatInput?.value).toContain('Phishing');
  });

  it('runs through the interactive quiz in cybernetic mode', () => {
    enterCyberneticMode();
    const stepIndicator = compiled.querySelector('#quizStepIndicator');
    const scoreText = compiled.querySelector('#quizScoreText');
    const nextBtn = compiled.querySelector<HTMLButtonElement>('#quizNextBtn');
    const feedbackBox = compiled.querySelector<HTMLElement>('#quizFeedbackBox');
    const completedBox = compiled.querySelector<HTMLElement>('#quizCompletedBox');
    const finalScoreText = compiled.querySelector('#quizFinalScoreText');
    const restartBtn = compiled.querySelector<HTMLButtonElement>('#quizRestartBtn');

    expect(stepIndicator?.textContent).toBe(`PERGUNTA 1 DE ${QUIZ_QUESTIONS.length}`);

    QUIZ_QUESTIONS.forEach((question, index) => {
      const optionBtns = Array.from(compiled.querySelectorAll<HTMLButtonElement>('#quizOptionsContainer .quiz-opt-btn'));
      const pickIndex =
        index === 1
          ? question.options.findIndex((o) => !o.isSafe)
          : question.options.findIndex((o) => o.isSafe);

      optionBtns[pickIndex].click();
      expect(optionBtns.every((b) => b.disabled)).toBe(true);
      expect(feedbackBox?.classList.contains(index === 1 ? 'is-risky' : 'is-safe')).toBe(true);
      nextBtn!.click();
    });

    expect(completedBox?.style.display).toBe('block');
    expect(finalScoreText?.textContent).toBe(`${QUIZ_QUESTIONS.length - 1} de ${QUIZ_QUESTIONS.length} Acertos!`);

    restartBtn!.click();
    expect(completedBox?.style.display).toBe('none');
    expect(scoreText?.textContent).toBe(`PONTUAÇÃO: 0 / ${QUIZ_QUESTIONS.length}`);
  });

  it('toggles FAQ accordion, HUD audio, font scale, and chatbot in cybernetic mode', () => {
    enterCyberneticMode();
    const items = Array.from(compiled.querySelectorAll<HTMLElement>('.faq-item'));
    expect(items.length).toBe(6);
    items[1].querySelector<HTMLButtonElement>('.faq-trigger')!.click();
    expect(items[1].classList.contains('active')).toBe(true);
    expect(items[0].classList.contains('active')).toBe(false);

    const inc = compiled.querySelector<HTMLButtonElement>('#fontIncreaseBtn')!;
    const value = compiled.querySelector('#fontSizeValue')!;
    inc.click();
    expect(value.textContent).toBe('113%');
    expect(FONT_SCALE_LEVELS.length).toBeGreaterThan(2);

    const chatForm = compiled.querySelector<HTMLFormElement>('#chatForm')!;
    const chatInput = compiled.querySelector<HTMLInputElement>('#chatInputText')!;
    chatInput.value = '<script>alert(1)</script> phishing';
    chatForm.dispatchEvent(new Event('submit', { cancelable: true }));

    const req = httpMock.expectOne('/api/chat');
    req.flush({
      reply: '**Phishing**\n\n• Nunca clique em links suspeitos',
      sender: 'CyberBot',
      timestamp: '2026-12-07T19:00:00'
    });
    expect(compiled.querySelector('#chatMessagesFeed')?.innerHTML).toContain('<strong>Phishing</strong>');
  });

  it('enters Simple Mode with automatic beginner tutorial and allows stepping/closing', () => {
    enterSimpleMode();
    expect(compiled.querySelector('#modeLockScreen')).toBeNull();
    expect(compiled.querySelector('.simple-brand-name')?.textContent).toContain('CyberTech');
    expect(compiled.querySelector('#simpleTutorialModal')).toBeTruthy();

    const nextBtn = compiled.querySelector<HTMLButtonElement>('#tutorialNextBtn')!;
    expect(compiled.querySelector('#simpleTutorialTitle')?.textContent).toContain('1.');
    nextBtn.click();
    fixture.detectChanges();
    expect(compiled.querySelector('#simpleTutorialTitle')?.textContent).toContain('2.');

    compiled.querySelector<HTMLButtonElement>('#closeTutorialBtn')!.click();
    fixture.detectChanges();
    expect(compiled.querySelector('#simpleTutorialModal')).toBeNull();
  });

  it('supports Light/Dark/High-Contrast themes, palettes, accessibility toggles, and keeps Simple Mode isolated from Cybernetic button', () => {
    enterSimpleMode();
    compiled.querySelector<HTMLButtonElement>('#closeTutorialBtn')?.click();
    fixture.detectChanges();

    const root = compiled.querySelector<HTMLElement>('.simple-root')!;
    expect(root.getAttribute('data-theme')).toBe('light');

    compiled.querySelector<HTMLButtonElement>('#simpleThemeDarkBtn')!.click();
    fixture.detectChanges();
    expect(root.getAttribute('data-theme')).toBe('dark');

    compiled.querySelector<HTMLButtonElement>('#simpleThemeContrastBtn')!.click();
    fixture.detectChanges();
    expect(root.getAttribute('data-theme')).toBe('high-contrast');

    compiled.querySelector<HTMLButtonElement>('#simplePaletteSageBtn')!.click();
    fixture.detectChanges();
    expect(root.getAttribute('data-palette')).toBe('sage');

    compiled.querySelector<HTMLButtonElement>('#simpleEasyFontBtn')!.click();
    compiled.querySelector<HTMLButtonElement>('#simpleWideSpacingBtn')!.click();
    compiled.querySelector<HTMLButtonElement>('#simpleUnderlineBtn')!.click();
    fixture.detectChanges();
    expect(root.classList.contains('is-easy-font')).toBe(true);
    expect(root.classList.contains('is-wide-spacing')).toBe(true);
    expect(root.classList.contains('is-underline-links')).toBe(true);

    // Verifica todos os 15 tópicos, 4 canais de ajuda e ausência de botão para Modo Cibernético
    expect(compiled.querySelectorAll('.simple-topic-card').length).toBe(TOPICS_DATA.length);
    expect(compiled.querySelectorAll('.simple-help-card').length).toBe(HELP_CHANNELS.length);
    expect(compiled.querySelector('#simpleSwitchToCyberBtn')).toBeNull();
    expect(compiled.textContent).not.toContain('Modo Cibernético');
    expect(compiled.querySelector('.simple-footer')?.textContent).not.toContain('Escolas');
    expect(compiled.querySelector('.simple-kicker')?.textContent).not.toContain('Escolas');
  });

  it('does not render browser voice synthesis buttons in Simple Mode', () => {
    enterSimpleMode();
    expect(compiled.querySelector('#simpleTutorialModal')?.textContent).not.toContain('Ouvir');
    compiled.querySelector<HTMLButtonElement>('#closeTutorialBtn')?.click();
    fixture.detectChanges();

    expect(compiled.querySelector('#simpleSpeakBtn')).toBeNull();
    expect(compiled.querySelector('.simple-inline-listen-btn')).toBeNull();
    expect(compiled.textContent).not.toContain('Ouvir resumo');
    expect(compiled.textContent).not.toContain('Ouvir resposta');
    expect(compiled.textContent).not.toContain('Ouvir pergunta');
  });

  it('connects Simple Mode CyberBot to /api/chat, shows "Funcionamento indisponível" without API, and runs the quiz', () => {
    enterSimpleMode();
    compiled.querySelector<HTMLButtonElement>('#closeTutorialBtn')?.click();
    fixture.detectChanges();

    const chatForm = compiled.querySelector<HTMLFormElement>('#simpleChatForm')!;
    const chatInput = compiled.querySelector<HTMLInputElement>('#simpleChatInputText')!;
    const sendBtn = compiled.querySelector<HTMLButtonElement>('#simpleChatSendBtn')!;
    chatInput.value = 'Como criar senha forte?';
    chatInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(sendBtn.disabled).toBe(false);
    chatForm.dispatchEvent(new Event('submit', { cancelable: true }));
    fixture.detectChanges();

    const req = httpMock.expectOne('/api/chat');
    expect(req.request.body).toEqual({ message: 'Como criar senha forte?' });
    req.flush({
      reply: 'Use frases longas com MFA ativado.',
      sender: 'CyberBot',
      timestamp: '2026-12-09T15:00:00',
      apiAvailable: true
    });
    fixture.detectChanges();
    expect(compiled.querySelector('#simpleChatFeed')?.textContent).toContain('Use frases longas com MFA ativado.');

    // Quando API retorna indisponível (sem GROQ_API_KEY)
    chatInput.value = 'Oi';
    chatInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    chatForm.dispatchEvent(new Event('submit', { cancelable: true }));
    fixture.detectChanges();

    const reqUnavailable = httpMock.expectOne('/api/chat');
    reqUnavailable.flush({
      reply: 'Funcionamento indisponível',
      sender: 'CyberBot',
      timestamp: '2026-12-09T15:01:00',
      apiAvailable: false
    });
    fixture.detectChanges();
    expect(compiled.querySelector('#simpleChatFeed')?.textContent).toContain('Funcionamento indisponível');

    // Testa Quiz no modo simples
    const firstOpt = compiled.querySelector<HTMLButtonElement>('.simple-quiz-option')!;
    firstOpt.click();
    fixture.detectChanges();
    expect(compiled.querySelector('.simple-quiz-feedback')).toBeTruthy();
    expect(compiled.querySelector('#simpleQuizNextBtn')).toBeTruthy();
  });

  it('shows "Funcionamento indisponível" in Cybernetic Mode when /api/chat fails or lacks API', () => {
    enterCyberneticMode();
    expect(compiled.querySelector('#switchToSimpleBtn')).toBeNull();
    expect(compiled.querySelector('#mobileSwitchToSimpleBtn')).toBeNull();

    const chatForm = compiled.querySelector<HTMLFormElement>('#chatForm')!;
    const chatInput = compiled.querySelector<HTMLInputElement>('#chatInputText')!;
    chatInput.value = 'Teste sem API';
    chatForm.dispatchEvent(new Event('submit', { cancelable: true }));

    const req = httpMock.expectOne('/api/chat');
    req.flush({
      reply: 'Funcionamento indisponível',
      sender: 'CyberBot',
      timestamp: '2026-12-09T15:02:00',
      apiAvailable: false
    });
    expect(compiled.querySelector('#chatMessagesFeed')?.textContent).toContain('Funcionamento indisponível');
  });

  it('returns to the mode lock screen from both Simple Mode and Cybernetic Mode menu buttons', () => {
    enterSimpleMode();
    compiled.querySelector<HTMLButtonElement>('#closeTutorialBtn')?.click();
    fixture.detectChanges();

    const simpleBackBtn = compiled.querySelector<HTMLButtonElement>('#simpleBackToLockBtn');
    expect(simpleBackBtn).toBeTruthy();
    simpleBackBtn!.click();
    fixture.detectChanges();
    expect(compiled.querySelector('#modeLockScreen')).toBeTruthy();

    enterCyberneticMode();
    const cyberBackBtn = compiled.querySelector<HTMLButtonElement>('#cyberBackToLockBtn');
    expect(cyberBackBtn).toBeTruthy();
    cyberBackBtn!.click();
    fixture.detectChanges();
    expect(compiled.querySelector('#modeLockScreen')).toBeTruthy();
  });

  it('toggles white cybernetic theme and live static mode from HUD dock, removes Groq status line, and keeps Simple Mode isolated', () => {
    enterCyberneticMode();

    const headerText = compiled.querySelector('.chatbot-hud-header')?.textContent || '';
    expect(headerText).toContain('CyberBot Educativo');
    expect(headerText).not.toContain('Pronto para responder');
    expect(headerText).not.toContain('Groq IA');

    const heroWords = compiled.querySelectorAll('#heroTitle .ht-accent .ht-word');
    expect(heroWords.length).toBe(7);

    const appearanceBtn = compiled.querySelector<HTMLButtonElement>('#appearanceToggleBtn')!;
    const appearanceText = compiled.querySelector('#appearanceStatusText')!;
    const staticBtn = compiled.querySelector<HTMLButtonElement>('#staticModeToggleBtn')!;
    const staticText = compiled.querySelector('#staticStatusText')!;

    expect(appearanceBtn).toBeTruthy();
    expect(staticBtn).toBeTruthy();
    expect(appearanceText.textContent?.trim()).toBe('ESCURO');
    expect(staticText.textContent?.trim()).toBe('OFF');
    expect(document.body.classList.contains('cyber-light-theme')).toBe(false);
    expect(document.body.classList.contains('cyber-static-mode')).toBe(false);

    appearanceBtn.click();
    fixture.detectChanges();
    expect(appearanceText.textContent?.trim()).toBe('CLARO');
    expect(appearanceBtn.getAttribute('aria-pressed')).toBe('true');
    expect(document.body.classList.contains('cyber-light-theme')).toBe(true);
    expect(localStorage.getItem(CYBER_APPEARANCE_STORAGE_KEY)).toBe('light');

    staticBtn.click();
    fixture.detectChanges();
    expect(staticText.textContent?.trim()).toBe('ON');
    expect(staticBtn.getAttribute('aria-pressed')).toBe('true');
    expect(document.body.classList.contains('cyber-static-mode')).toBe(true);
    expect(localStorage.getItem(CYBER_STATIC_STORAGE_KEY)).toBe('true');

    // Retornar à tela de seleção remove as classes cibernéticas do body
    compiled.querySelector<HTMLButtonElement>('#cyberBackToLockBtn')!.click();
    fixture.detectChanges();
    expect(document.body.classList.contains('cyber-light-theme')).toBe(false);
    expect(document.body.classList.contains('cyber-static-mode')).toBe(false);

    // Entrar no Modo Simples não ativa cyber-light-theme nem cyber-static-mode
    enterSimpleMode();
    expect(document.body.classList.contains('cyber-light-theme')).toBe(false);
    expect(document.body.classList.contains('cyber-static-mode')).toBe(false);
  });
});
