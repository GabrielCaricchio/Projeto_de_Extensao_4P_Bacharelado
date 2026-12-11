import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { vi } from 'vitest';
import { App } from './app';
import { QUIZ_QUESTIONS, TOPICS_DATA } from './core/topics-data';
import { FONT_SCALE_LEVELS, FONT_SCALE_STORAGE_KEY } from './services/font-size.service';
import { CYBER_APPEARANCE_STORAGE_KEY, CYBER_STATIC_STORAGE_KEY } from './services/theme.service';
import { PREFERRED_MODE_STORAGE_KEY, SIMPLE_TUTORIAL_SEEN_KEY } from './services/site-mode.service';
import { CHAT_HISTORY_LIMIT, CHAT_HISTORY_STORAGE_KEY } from './services/chat.service';
import { HELP_CHANNELS } from './core/shared-content';

describe('App (Dual Experience: Mode Selector, Focused Navigation, Cybernetic & Simple)', () => {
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
      'cyber-static-mode',
      'cyber-motion-enabled'
    );
    document.body.removeAttribute('data-cyber-appearance');
    document.body.removeAttribute('data-cyber-static');
    localStorage.removeItem(FONT_SCALE_STORAGE_KEY);
    localStorage.removeItem(CYBER_APPEARANCE_STORAGE_KEY);
    localStorage.removeItem(CYBER_STATIC_STORAGE_KEY);
    localStorage.removeItem(SIMPLE_TUTORIAL_SEEN_KEY);
    localStorage.removeItem(PREFERRED_MODE_STORAGE_KEY);
    localStorage.removeItem('cybertech-simple-prefs');
    localStorage.removeItem(CHAT_HISTORY_STORAGE_KEY);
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
    expect(compiled.querySelector('app-cybernetic-site')).toBeNull();
    expect(compiled.querySelector('#chooseSimpleModeBtn')).toBeTruthy();
    expect(compiled.querySelector('#chooseCyberModeBtn')).toBeTruthy();
  });

  it('unlocks cybernetic site on focused home view without dumping 15 cards or duplicate header buttons', () => {
    enterCyberneticMode();
    expect(compiled.querySelector('#modeLockScreen')).toBeNull();
    expect(compiled.querySelector('.brand-name')?.textContent).toContain('CyberTech');

    // Home is active; Materiais, Chatbot, Quiz, FAQ and Ajuda start hidden until selected
    expect(compiled.querySelector('#hero')?.hasAttribute('hidden')).toBe(false);
    expect(compiled.querySelector('#ameacas')?.hasAttribute('hidden')).toBe(true);
    expect(compiled.querySelector('#chatbot')?.hasAttribute('hidden')).toBe(true);
    expect(compiled.querySelector('#quiz')?.hasAttribute('hidden')).toBe(true);
    expect(compiled.querySelector('#faq')?.hasAttribute('hidden')).toBe(true);
    expect(compiled.querySelector('#canaisAjuda')?.hasAttribute('hidden')).toBe(true);

    // Home shows 5 quick portals
    expect(compiled.querySelectorAll('.cyber-hub-card').length).toBe(5);

    // Duplicate header buttons removed to prevent overlap
    expect(compiled.querySelector('#headerChatbotBtn')).toBeNull();
    expect(compiled.querySelector('#headerExploreBtn')).toBeNull();
    expect(compiled.querySelector('#headerContactBtn')).toBeNull();
    expect(compiled.querySelector('#cyberHudToggleBtn')).toBeTruthy();
  });

  it('opens Materiais on click, maps 15 cards, filters by category and search, and navigates back to Home', () => {
    enterCyberneticMode();
    compiled.querySelector<HTMLButtonElement>('#cyberHubCard-materiais')!.click();
    fixture.detectChanges();

    expect(compiled.querySelector('#ameacas')?.hasAttribute('hidden')).toBe(false);
    expect(compiled.querySelector('#hero')?.hasAttribute('hidden')).toBe(true);

    const cards = Array.from(compiled.querySelectorAll<HTMLElement>('.threat-card[data-topic-id]'));
    expect(cards.length).toBe(TOPICS_DATA.length);

    const dataIds = new Set(TOPICS_DATA.map((t) => t.id));
    for (const card of cards) {
      expect(dataIds.has(card.dataset['topicId'] || '')).toBe(true);
    }

    // Category filter
    const golpesBtn = compiled.querySelector<HTMLButtonElement>('.topic-filter-btn[data-cat="golpes"]')!;
    const allBtn = compiled.querySelector<HTMLButtonElement>('.topic-filter-btn[data-cat="all"]')!;
    golpesBtn.click();
    fixture.detectChanges();
    expect(golpesBtn.classList.contains('active')).toBe(true);
    const visibleGolpes = cards.filter((c) => !c.classList.contains('is-hidden'));
    expect(visibleGolpes.length).toBeGreaterThan(0);
    expect(visibleGolpes.every((c) => c.dataset['cat'] === 'golpes')).toBe(true);

    allBtn.click();
    fixture.detectChanges();
    expect(cards.every((c) => !c.classList.contains('is-hidden'))).toBe(true);

    // Accent-insensitive text search
    const searchInput = compiled.querySelector<HTMLInputElement>('#cyberTopicSearch')!;
    searchInput.value = 'phishing';
    searchInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    const visibleSearch = cards.filter((c) => !c.classList.contains('is-hidden'));
    expect(visibleSearch.some((c) => c.dataset['topicId'] === 'phishing')).toBe(true);
    expect(visibleSearch.length).toBeLessThan(TOPICS_DATA.length);

    // Back button returns to Home
    compiled.querySelector<HTMLButtonElement>('#cyberBackToHomeFromMateriais')!.click();
    fixture.detectChanges();
    expect(compiled.querySelector('#hero')?.hasAttribute('hidden')).toBe(false);
    expect(compiled.querySelector('#ameacas')?.hasAttribute('hidden')).toBe(true);
  });

  it('opens topic modal in cybernetic mode, closes on Escape, and switches to chatbot view when asking CyberBot', () => {
    enterCyberneticMode();
    compiled.querySelector<HTMLButtonElement>('#cyberNav-materiais')!.click();
    fixture.detectChanges();

    const phishingCard = compiled.querySelector<HTMLElement>('.threat-card[data-topic-id="phishing"]')!;
    const openBtn = phishingCard.querySelector<HTMLButtonElement>('.btn-open-topic-guide')!;
    const modal = compiled.querySelector<HTMLElement>('#topicModal')!;
    const closeBtn = compiled.querySelector<HTMLButtonElement>('#closeTopicModalBtn')!;
    const askBotBtn = compiled.querySelector<HTMLButtonElement>('#btnAskBotAboutTopic')!;
    const chatInput = compiled.querySelector<HTMLInputElement>('#chatInputText')!;

    openBtn.click();
    expect(modal.classList.contains('open')).toBe(true);
    expect(compiled.querySelector('#topicModalTitle')?.textContent).toContain('Phishing');

    closeBtn.click();
    expect(modal.classList.contains('open')).toBe(false);

    phishingCard.click();
    expect(modal.classList.contains('open')).toBe(true);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(modal.classList.contains('open')).toBe(false);

    phishingCard.click();
    askBotBtn.click();
    fixture.detectChanges();
    expect(modal.classList.contains('open')).toBe(false);
    expect(compiled.querySelector('#chatbot')?.hasAttribute('hidden')).toBe(false);
    expect(chatInput.value).toContain('Phishing');
  });

  it('runs through the interactive quiz in cybernetic mode', () => {
    enterCyberneticMode();
    compiled.querySelector<HTMLButtonElement>('#cyberNav-quiz')!.click();
    fixture.detectChanges();

    expect(compiled.querySelector('#quiz')?.hasAttribute('hidden')).toBe(false);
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

  it('toggles FAQ accordion, HUD settings panel, font scale, and chatbot in cybernetic mode', () => {
    enterCyberneticMode();

    compiled.querySelector<HTMLButtonElement>('#cyberNav-faq')!.click();
    fixture.detectChanges();
    const items = Array.from(compiled.querySelectorAll<HTMLElement>('.faq-item'));
    expect(items.length).toBe(6);
    items[1].querySelector<HTMLButtonElement>('.faq-trigger')!.click();
    expect(items[1].classList.contains('active')).toBe(true);
    expect(items[0].classList.contains('active')).toBe(false);

    // HUD opens via Ajustes button so it never overlaps cards on scroll
    const hud = compiled.querySelector<HTMLElement>('#tacticalHud')!;
    expect(hud.classList.contains('is-open')).toBe(false);
    compiled.querySelector<HTMLButtonElement>('#cyberHudToggleBtn')!.click();
    fixture.detectChanges();
    expect(hud.classList.contains('is-open')).toBe(true);

    const inc = compiled.querySelector<HTMLButtonElement>('#fontIncreaseBtn')!;
    const value = compiled.querySelector('#fontSizeValue')!;
    inc.click();
    expect(value.textContent).toBe('113%');
    expect(FONT_SCALE_LEVELS.length).toBeGreaterThan(2);

    compiled.querySelector<HTMLButtonElement>('#cyberBottomNav-chatbot')!.click();
    fixture.detectChanges();
    expect(compiled.querySelector('#chatbot')?.hasAttribute('hidden')).toBe(false);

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

  it('enters Simple Mode with first-visit-only tutorial and clean Home without 15 cards dumped', () => {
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

    // Home is clean with 5 shortcuts and 0 topic cards until Materiais is clicked
    expect(compiled.querySelectorAll('.simple-hub-card').length).toBe(5);
    expect(compiled.querySelectorAll('.simple-topic-card').length).toBe(0);

    // Returning and entering Simple Mode a second time does not auto-open tutorial
    compiled.querySelector<HTMLButtonElement>('#simpleBackToLockBtn')!.click();
    fixture.detectChanges();
    enterSimpleMode();
    expect(compiled.querySelector('#simpleTutorialModal')).toBeNull();
  });

  it('navigates into Materiais in Simple Mode, filters by category & search, and returns to Home', () => {
    enterSimpleMode();
    compiled.querySelector<HTMLButtonElement>('#closeTutorialBtn')?.click();
    fixture.detectChanges();

    compiled.querySelector<HTMLButtonElement>('#simpleHubCard-materiais')!.click();
    fixture.detectChanges();

    expect(compiled.querySelectorAll('.simple-topic-card').length).toBe(TOPICS_DATA.length);

    const searchInput = compiled.querySelector<HTMLInputElement>('#simpleTopicSearch')!;
    searchInput.value = 'pix';
    searchInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(compiled.querySelectorAll('.simple-topic-card').length).toBeLessThan(TOPICS_DATA.length);
    expect(compiled.textContent).toContain('Golpes Digitais');

    compiled.querySelector<HTMLButtonElement>('#simpleBackToHomeFromMateriais')!.click();
    fixture.detectChanges();
    expect(compiled.querySelector('#simple-hero')).toBeTruthy();
    expect(compiled.querySelectorAll('.simple-topic-card').length).toBe(0);
  });

  it('supports Light/Dark/High-Contrast themes, palettes, expandable settings, and isolates Simple Mode', () => {
    enterSimpleMode();
    compiled.querySelector<HTMLButtonElement>('#closeTutorialBtn')?.click();
    fixture.detectChanges();

    const root = compiled.querySelector<HTMLElement>('.simple-root')!;
    expect(root.getAttribute('data-theme')).toBe('light');

    compiled.querySelector<HTMLButtonElement>('#simpleThemeDarkBtn')!.click();
    fixture.detectChanges();
    expect(root.getAttribute('data-theme')).toBe('dark');

    // Open expandable settings panel for advanced reading options
    expect(compiled.querySelector('#simpleSettingsPanel')).toBeNull();
    compiled.querySelector<HTMLButtonElement>('#simpleMoreSettingsBtn')!.click();
    fixture.detectChanges();
    expect(compiled.querySelector('#simpleSettingsPanel')).toBeTruthy();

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

    expect(compiled.querySelector('.simple-kicker')?.textContent).not.toContain('Escolas');

    // Check Help section displays all 4 channels and Simple Mode stays isolated
    compiled.querySelector<HTMLButtonElement>('#simpleNav-ajuda')!.click();
    fixture.detectChanges();
    expect(compiled.querySelectorAll('.simple-help-card').length).toBe(HELP_CHANNELS.length);
    expect(compiled.querySelector('#simpleSwitchToCyberBtn')).toBeNull();
    expect(compiled.textContent).not.toContain('Modo Cibernético');
    expect(compiled.querySelector('.simple-footer')?.textContent).not.toContain('Escolas');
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

    compiled.querySelector<HTMLButtonElement>('#simpleBottomNav-chatbot')!.click();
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

    // Navega para Quiz no modo simples
    compiled.querySelector<HTMLButtonElement>('#simpleBottomNav-quiz')!.click();
    fixture.detectChanges();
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

    compiled.querySelector<HTMLButtonElement>('#cyberNav-chatbot')!.click();
    fixture.detectChanges();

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

  it('toggles white cybernetic theme and live static mode from Ajustes panel, removes Groq status line, and keeps Simple Mode isolated', () => {
    enterCyberneticMode();

    const headerText = compiled.querySelector('.chatbot-hud-header')?.textContent || '';
    expect(headerText).toContain('CyberBot Educativo');
    expect(headerText).not.toContain('Pronto para responder');
    expect(headerText).not.toContain('Groq IA');

    const heroWords = compiled.querySelectorAll('#heroTitle .ht-accent .ht-word');
    expect(heroWords.length).toBe(7);

    // Open Ajustes panel
    compiled.querySelector<HTMLButtonElement>('#cyberHudToggleBtn')!.click();
    fixture.detectChanges();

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

  it('supports compact mobile toolbar toggle, mobile menu lock return, and HUD close button', () => {
    enterSimpleMode();
    compiled.querySelector<HTMLButtonElement>('#closeTutorialBtn')?.click();
    fixture.detectChanges();

    const toolbar = compiled.querySelector<HTMLElement>('.a11y-toolbar')!;
    const mobileA11yBtn = compiled.querySelector<HTMLButtonElement>('#simpleMobileA11yToggleBtn')!;
    expect(toolbar.classList.contains('is-mobile-open')).toBe(false);
    mobileA11yBtn.click();
    fixture.detectChanges();
    expect(toolbar.classList.contains('is-mobile-open')).toBe(true);
    expect(compiled.querySelector('#simpleSettingsPanel')).toBeTruthy();

    // Mobile Menu opens drawer with Trocar modo
    compiled.querySelector<HTMLButtonElement>('#simpleMobileMenuBtn')!.click();
    fixture.detectChanges();
    const mobileLockBtn = compiled.querySelector<HTMLButtonElement>('#simpleMobileBackToLockBtn')!;
    expect(mobileLockBtn).toBeTruthy();
    mobileLockBtn.click();
    fixture.detectChanges();
    expect(compiled.querySelector('#modeLockScreen')).toBeTruthy();

    // Cybernetic HUD close button
    enterCyberneticMode();
    const hud = compiled.querySelector<HTMLElement>('#tacticalHud')!;
    compiled.querySelector<HTMLButtonElement>('#cyberHudToggleBtn')!.click();
    fixture.detectChanges();
    expect(hud.classList.contains('is-open')).toBe(true);
    compiled.querySelector<HTMLButtonElement>('#closeHudBtn')!.click();
    fixture.detectChanges();
    expect(hud.classList.contains('is-open')).toBe(false);
  });

  it('provides Help-to-FAQ shortcuts, quiz progress bars, and collapsible guide sections in Simple Mode', () => {
    enterSimpleMode();
    compiled.querySelector<HTMLButtonElement>('#closeTutorialBtn')?.click();
    fixture.detectChanges();

    // Materiais modal uses collapsible details for calm mobile reading
    compiled.querySelector<HTMLButtonElement>('#simpleHubCard-materiais')!.click();
    fixture.detectChanges();
    compiled.querySelector<HTMLButtonElement>('.simple-card-action')!.click();
    fixture.detectChanges();
    expect(compiled.querySelectorAll('.simple-modal-details').length).toBe(4);
    compiled.querySelector<HTMLButtonElement>('.simple-modal-close')!.click();
    fixture.detectChanges();

    // Quiz progress bar renders in Simple Mode
    compiled.querySelector<HTMLButtonElement>('#simpleBottomNav-quiz')!.click();
    fixture.detectChanges();
    const simpleFill = compiled.querySelector<HTMLElement>('.simple-quiz-progress-fill');
    expect(simpleFill).toBeTruthy();

    // Ajuda -> FAQ shortcut navigates directly to Dúvidas
    compiled.querySelector<HTMLButtonElement>('#simpleBottomNav-ajuda')!.click();
    fixture.detectChanges();
    compiled.querySelector<HTMLButtonElement>('#simpleAjudaToFaqBtn')!.click();
    fixture.detectChanges();
    expect(compiled.querySelector('#simple-faq')).toBeTruthy();

    // Same Help -> FAQ shortcut and quiz progress bar in Cybernetic Mode
    compiled.querySelector<HTMLButtonElement>('#simpleBackToLockBtn')!.click();
    fixture.detectChanges();
    enterCyberneticMode();
    compiled.querySelector<HTMLButtonElement>('#cyberBottomNav-quiz')!.click();
    fixture.detectChanges();
    expect(compiled.querySelector('#quizProgressFill')).toBeTruthy();

    compiled.querySelector<HTMLButtonElement>('#cyberBottomNav-ajuda')!.click();
    fixture.detectChanges();
    expect(compiled.querySelector<HTMLAnchorElement>('#cyberEmergencyCallBtn')?.getAttribute('href')).toBe('tel:100');
    compiled.querySelector<HTMLButtonElement>('#cyberAjudaToFaqBtn')!.click();
    fixture.detectChanges();
    expect(compiled.querySelector('#faq')?.hasAttribute('hidden')).toBe(false);
  });

  it('renders visual icons on Simple Home/Tutorial and 1-tap tel:100 emergency help button', () => {
    enterSimpleMode();
    expect(compiled.querySelector('.simple-tutorial-visual')).toBeTruthy();
    expect(compiled.querySelectorAll('.simple-tutorial-dot').length).toBe(5);
    compiled.querySelector<HTMLButtonElement>('#closeTutorialBtn')!.click();
    fixture.detectChanges();

    expect(compiled.querySelectorAll('.simple-hub-icon').length).toBe(5);
    compiled.querySelector<HTMLButtonElement>('#simpleBottomNav-ajuda')!.click();
    fixture.detectChanges();
    expect(compiled.querySelector<HTMLAnchorElement>('#simpleEmergencyCallBtn')?.getAttribute('href')).toBe('tel:100');
  });

  it('activates cyber-motion-enabled on entering Cybernetic Mode and removes it when static mode is turned on', () => {
    enterCyberneticMode();
    expect(document.body.classList.contains('cyber-motion-enabled')).toBe(true);
    expect(document.body.classList.contains('cyber-static-mode')).toBe(false);

    compiled.querySelector<HTMLButtonElement>('#cyberHudToggleBtn')!.click();
    fixture.detectChanges();
    compiled.querySelector<HTMLButtonElement>('#staticModeToggleBtn')!.click();
    fixture.detectChanges();

    expect(document.body.classList.contains('cyber-static-mode')).toBe(true);
    expect(document.body.classList.contains('cyber-motion-enabled')).toBe(false);
  });

  it('keeps the last 100 chat messages with user/AI sender labels across Simple Mode and Cybernetic Mode', () => {
    enterSimpleMode();
    compiled.querySelector<HTMLButtonElement>('#closeTutorialBtn')?.click();
    fixture.detectChanges();

    compiled.querySelector<HTMLButtonElement>('#simpleBottomNav-chatbot')!.click();
    fixture.detectChanges();

    const simpleForm = compiled.querySelector<HTMLFormElement>('#simpleChatForm')!;
    const simpleInput = compiled.querySelector<HTMLInputElement>('#simpleChatInputText')!;

    // Send 51 pairs (102 messages total) so the history trims to the last 100 messages
    const totalPairs = CHAT_HISTORY_LIMIT / 2 + 1;
    for (let i = 1; i <= totalPairs; i++) {
      simpleInput.value = `Dúvida ${i}`;
      simpleInput.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      simpleForm.dispatchEvent(new Event('submit', { cancelable: true }));
      fixture.detectChanges();

      const req = httpMock.expectOne('/api/chat');
      req.flush({
        reply: `Orientação ${i}`,
        sender: 'CyberBot',
        timestamp: `2026-12-10T14:00:${String(i % 60).padStart(2, '0')}.000Z`,
        apiAvailable: true
      });
      fixture.detectChanges();
    }

    const simpleRows = Array.from(compiled.querySelectorAll<HTMLElement>('#simpleChatFeed .simple-chat-row'));
    expect(simpleRows.length).toBe(CHAT_HISTORY_LIMIT);
    expect(simpleRows[0].dataset['sender']).toBe('user');
    expect(simpleRows[0].textContent).toContain('Você');
    expect(simpleRows[0].textContent).toContain('Dúvida 2');
    expect(simpleRows[1].dataset['sender']).toBe('assistant');
    expect(simpleRows[1].textContent).toContain('CyberBot');
    expect(simpleRows[1].textContent).toContain('Orientação 2');
    expect(compiled.querySelector('.simple-chat-history-status')?.textContent).toContain(
      `${CHAT_HISTORY_LIMIT}/${CHAT_HISTORY_LIMIT}`
    );

    // Switch to Cybernetic Mode and confirm the same 100 messages are restored with sender labels
    compiled.querySelector<HTMLButtonElement>('#simpleBackToLockBtn')!.click();
    fixture.detectChanges();
    enterCyberneticMode();
    compiled.querySelector<HTMLButtonElement>('#cyberNav-chatbot')!.click();
    fixture.detectChanges();

    const cyberRows = Array.from(compiled.querySelectorAll<HTMLElement>('#chatMessagesFeed .chat-bubble-row'));
    expect(cyberRows.length).toBe(CHAT_HISTORY_LIMIT);
    expect(cyberRows[0].dataset['sender']).toBe('user');
    expect(cyberRows[0].querySelector('.chat-sender')?.textContent).toBe('Você');
    expect(cyberRows[1].dataset['sender']).toBe('assistant');
    expect(cyberRows[1].querySelector('.chat-sender')?.textContent).toBe('CyberBot');
    expect(compiled.querySelector('#cyberChatHistoryCount')?.textContent).toContain(
      `${CHAT_HISTORY_LIMIT}/${CHAT_HISTORY_LIMIT}`
    );

    compiled.querySelector<HTMLButtonElement>('#cyberClearChatBtn')!.click();
    expect(compiled.querySelector('#cyberChatHistoryCount')?.textContent).toContain(
      `0/${CHAT_HISTORY_LIMIT}`
    );
    expect(localStorage.getItem(CHAT_HISTORY_STORAGE_KEY)).toBeNull();
  });
});
