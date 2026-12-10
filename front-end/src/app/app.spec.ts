import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { vi } from 'vitest';
import { App } from './app';
import { QUIZ_QUESTIONS, TOPICS_DATA } from './core/topics-data';
import { FONT_SCALE_LEVELS, FONT_SCALE_STORAGE_KEY } from './services/font-size.service';

describe('App', () => {
  let fixture: ComponentFixture<App>;
  let compiled: HTMLElement;
  let httpMock: HttpTestingController;
  let origGetContext: typeof HTMLCanvasElement.prototype.getContext;

  beforeEach(async () => {
    origGetContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = vi.fn(() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;

    document.body.classList.remove('modal-open', 'menu-open', 'theme-cyan', 'theme-red');
    localStorage.removeItem(FONT_SCALE_STORAGE_KEY);
    document.documentElement.style.removeProperty('--font-scale');

    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    compiled = fixture.nativeElement as HTMLElement;
  });

  afterEach(() => {
    httpMock.verify();
    fixture?.destroy();
    HTMLCanvasElement.prototype.getContext = origGetContext;
  });

  it('should create the app', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should render brand logo', () => {
    expect(compiled.querySelector('.brand-name')?.textContent).toContain('CyberTech');
  });

  it('should render official didactic sections and exclude legacy corporate sections', () => {
    expect(compiled.querySelector('#hero')).toBeTruthy();
    expect(compiled.querySelector('#ameacas')).toBeTruthy();
    expect(compiled.querySelector('#chatbot')).toBeTruthy();
    expect(compiled.querySelector('#quiz')).toBeTruthy();
    expect(compiled.querySelector('#faq')).toBeTruthy();
    expect(compiled.querySelector('#canaisAjuda')).toBeTruthy();
    expect(compiled.querySelector('#topicModal')).toBeTruthy();
    expect(compiled.querySelector('#modeCyanBtn')).toBeNull();
    expect(compiled.querySelector('#modeRedBtn')).toBeNull();

    // Elementos corporativos antigos removidos
    expect(compiled.querySelector('#holograma')).toBeNull();
    expect(compiled.querySelector('#fluxo')).toBeNull();
    expect(compiled.querySelector('#estatisticas')).toBeNull();
    expect(compiled.querySelector('#tipografia')).toBeNull();
    expect(compiled.querySelector('#importancia')).toBeNull();
    expect(compiled.querySelector('#conclusao')).toBeNull();
    expect(compiled.querySelector('#conteudos')).toBeNull();
    expect(compiled.querySelector('#contatoModal')).toBeNull();
    expect(compiled.querySelector('#threatMap')).toBeNull();
    expect(compiled.querySelector('#operacoes')).toBeNull();
    expect(compiled.querySelector('#investigacaoSim')).toBeNull();
  });

  it('preserves SVG help-channel icons and keeps the removed API badge absent', () => {
    const helpChannels = Array.from(compiled.querySelectorAll<HTMLAnchorElement>('.help-channel-card'));

    expect(helpChannels.length).toBe(4);
    for (const channel of helpChannels) {
      expect(channel.querySelector('.hcc-icon svg')).not.toBeNull();
    }
    expect(compiled.querySelector('.chatbot-telemetry-badge')).toBeNull();
    expect(compiled.querySelector('#colorModeToggleBtn')).not.toBeNull();
    expect(compiled.querySelector('#staticModeToggleBtn')).not.toBeNull();
  });

  it('maps every threat card topicId in the template to TOPICS_DATA', () => {
    const cards = Array.from(compiled.querySelectorAll<HTMLElement>('.threat-card[data-topic-id]'));
    expect(cards.length).toBe(TOPICS_DATA.length);

    const dataIds = new Set(TOPICS_DATA.map((t) => t.id));
    for (const card of cards) {
      expect(dataIds.has(card.dataset['topicId'] || '')).toBe(true);
    }
  });

  it('filters topic cards by category and restores all cards', () => {
    const golpesBtn = compiled.querySelector<HTMLButtonElement>('.topic-filter-btn[data-cat="golpes"]');
    const allBtn = compiled.querySelector<HTMLButtonElement>('.topic-filter-btn[data-cat="all"]');
    const cards = Array.from(compiled.querySelectorAll<HTMLElement>('.threat-card[data-cat]'));

    expect(golpesBtn).toBeTruthy();
    expect(allBtn).toBeTruthy();

    golpesBtn!.click();
    expect(golpesBtn!.classList.contains('active')).toBe(true);
    expect(allBtn!.classList.contains('active')).toBe(false);

    const visibleGolpes = cards.filter((c) => !c.classList.contains('is-hidden'));
    expect(visibleGolpes.length).toBeGreaterThan(0);
    expect(visibleGolpes.every((c) => c.dataset['cat'] === 'golpes')).toBe(true);

    allBtn!.click();
    expect(cards.every((c) => !c.classList.contains('is-hidden'))).toBe(true);
  });

  it('opens topic modal with didactic content, handles Escape/close, and pre-fills chatbot prompt', () => {
    const phishingCard = compiled.querySelector<HTMLElement>('.threat-card[data-topic-id="phishing"]');
    const openBtn = phishingCard?.querySelector<HTMLButtonElement>('.btn-open-topic-guide');
    const modal = compiled.querySelector<HTMLElement>('#topicModal');
    const closeBtn = compiled.querySelector<HTMLButtonElement>('#closeTopicModalBtn');
    const askBotBtn = compiled.querySelector<HTMLButtonElement>('#btnAskBotAboutTopic');
    const chatInput = compiled.querySelector<HTMLInputElement>('#chatInputText');

    expect(openBtn).toBeTruthy();
    expect(modal).toBeTruthy();

    openBtn!.click();
    expect(modal!.classList.contains('open')).toBe(true);
    expect(modal!.getAttribute('aria-hidden')).toBe('false');
    expect(document.body.classList.contains('modal-open')).toBe(true);
    expect(compiled.querySelector('#topicModalTitle')?.textContent).toContain('Phishing');
    expect(compiled.querySelectorAll('#topicModalPrevinaseList li').length).toBeGreaterThan(0);
    expect(compiled.querySelectorAll('#topicModalSaibaAgirList li').length).toBeGreaterThan(0);
    expect(compiled.querySelectorAll('#topicModalChecklist li').length).toBeGreaterThan(0);

    closeBtn!.click();
    expect(modal!.classList.contains('open')).toBe(false);
    expect(modal!.getAttribute('aria-hidden')).toBe('true');
    expect(document.body.classList.contains('modal-open')).toBe(false);

    phishingCard!.click();
    expect(modal!.classList.contains('open')).toBe(true);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(modal!.classList.contains('open')).toBe(false);

    phishingCard!.click();
    askBotBtn!.click();
    expect(modal!.classList.contains('open')).toBe(false);
    expect(chatInput?.value).toContain('Phishing');
  });

  it('runs through the interactive quiz, scores answers, completes, and restarts', () => {
    const stepIndicator = compiled.querySelector('#quizStepIndicator');
    const scoreText = compiled.querySelector('#quizScoreText');
    const nextBtn = compiled.querySelector<HTMLButtonElement>('#quizNextBtn');
    const feedbackBox = compiled.querySelector<HTMLElement>('#quizFeedbackBox');
    const completedBox = compiled.querySelector<HTMLElement>('#quizCompletedBox');
    const finalScoreText = compiled.querySelector('#quizFinalScoreText');
    const restartBtn = compiled.querySelector<HTMLButtonElement>('#quizRestartBtn');

    expect(stepIndicator?.textContent).toBe(`PERGUNTA 1 DE ${QUIZ_QUESTIONS.length}`);
    expect(scoreText?.textContent).toBe(`PONTUAÇÃO: 0 / ${QUIZ_QUESTIONS.length}`);

    QUIZ_QUESTIONS.forEach((question, index) => {
      const optionBtns = Array.from(compiled.querySelectorAll<HTMLButtonElement>('#quizOptionsContainer .quiz-opt-btn'));
      expect(optionBtns.length).toBe(question.options.length);

      // Responde corretamente na primeira pergunta e incorretamente na segunda para cobrir ambos os caminhos
      const pickIndex = index === 1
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
    expect(stepIndicator?.textContent).toBe(`PERGUNTA 1 DE ${QUIZ_QUESTIONS.length}`);
    expect(scoreText?.textContent).toBe(`PONTUAÇÃO: 0 / ${QUIZ_QUESTIONS.length}`);
  });

  it('toggles FAQ accordion items exclusively', () => {
    const items = Array.from(compiled.querySelectorAll<HTMLElement>('.faq-item'));
    expect(items.length).toBe(6);

    const firstTrigger = items[0].querySelector<HTMLButtonElement>('.faq-trigger')!;
    const secondTrigger = items[1].querySelector<HTMLButtonElement>('.faq-trigger')!;

    expect(items[0].classList.contains('active')).toBe(true);
    secondTrigger.click();

    expect(items[0].classList.contains('active')).toBe(false);
    expect(firstTrigger.getAttribute('aria-expanded')).toBe('false');
    expect(items[1].classList.contains('active')).toBe(true);
    expect(secondTrigger.getAttribute('aria-expanded')).toBe('true');

    // Clicar novamente no item ativo fecha o acordeão
    secondTrigger.click();
    expect(items[1].classList.contains('active')).toBe(false);
    expect(secondTrigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('toggles HUD audio state and mobile navigation drawer', () => {
    const audioBtn = compiled.querySelector<HTMLButtonElement>('#audioToggleBtn')!;
    const audioText = compiled.querySelector('#audioStatusText')!;
    expect(audioText.textContent).toBe('OFF');

    audioBtn.click();
    expect(audioBtn.classList.contains('is-on')).toBe(true);
    expect(audioBtn.getAttribute('aria-pressed')).toBe('true');
    expect(audioText.textContent).toBe('ON');

    audioBtn.click();
    expect(audioBtn.classList.contains('is-on')).toBe(false);
    expect(audioText.textContent).toBe('OFF');

    const mobileToggle = compiled.querySelector<HTMLButtonElement>('#mobileToggle')!;
    const mobileDrawer = compiled.querySelector<HTMLElement>('#mobileDrawer')!;
    mobileToggle.click();
    expect(mobileDrawer.classList.contains('open')).toBe(true);
    expect(mobileToggle.getAttribute('aria-expanded')).toBe('true');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(mobileDrawer.classList.contains('open')).toBe(false);
    expect(mobileToggle.getAttribute('aria-expanded')).toBe('false');
  });

  it('adjusts font size with A-/A+, disables buttons at the limits and restores the default', () => {
    const dec = compiled.querySelector<HTMLButtonElement>('#fontDecreaseBtn')!;
    const inc = compiled.querySelector<HTMLButtonElement>('#fontIncreaseBtn')!;
    const reset = compiled.querySelector<HTMLButtonElement>('#fontResetBtn')!;
    const value = compiled.querySelector('#fontSizeValue')!;
    const rootScale = () => document.documentElement.style.getPropertyValue('--font-scale');

    expect(value.textContent).toBe('100%');

    inc.click();
    expect(value.textContent).toBe('113%');
    expect(rootScale()).toBe('1.125');

    for (let i = 0; i < FONT_SCALE_LEVELS.length; i++) inc.click();
    expect(inc.disabled).toBe(true);
    expect(rootScale()).toBe(String(FONT_SCALE_LEVELS[FONT_SCALE_LEVELS.length - 1]));

    reset.click();
    expect(value.textContent).toBe('100%');
    expect(inc.disabled).toBe(false);
    expect(dec.disabled).toBe(false);

    for (let i = 0; i < FONT_SCALE_LEVELS.length; i++) dec.click();
    expect(dec.disabled).toBe(true);
    expect(rootScale()).toBe(String(FONT_SCALE_LEVELS[0]));
  });

  it('submits chatbot messages safely, formats replies, handles chips and HTTP errors', () => {
    const chatForm = compiled.querySelector<HTMLFormElement>('#chatForm')!;
    const chatInput = compiled.querySelector<HTMLInputElement>('#chatInputText')!;
    const chatSendBtn = compiled.querySelector<HTMLButtonElement>('#chatSendBtn')!;
    const feed = compiled.querySelector<HTMLElement>('#chatMessagesFeed')!;

    // Mensagens em branco não disparam requisição
    chatInput.value = '   ';
    chatForm.dispatchEvent(new Event('submit', { cancelable: true }));
    httpMock.expectNone('/api/chat');

    // Mensagem com caracteres HTML deve ser escapada contra XSS
    chatInput.value = '<script>alert(1)</script> phishing';
    chatForm.dispatchEvent(new Event('submit', { cancelable: true }));
    expect(chatSendBtn.disabled).toBe(true);

    const req1 = httpMock.expectOne('/api/chat');
    expect(req1.request.body).toEqual({ message: '<script>alert(1)</script> phishing' });
    req1.flush({
      reply: '**Phishing**\n\n• Nunca clique em links suspeitos\n• <img src=x>',
      sender: 'CyberBot',
      timestamp: '2026-12-07T19:00:00'
    });

    expect(chatSendBtn.disabled).toBe(false);
    expect(feed.querySelectorAll('script').length).toBe(0);
    expect(feed.querySelectorAll('img').length).toBe(0);
    expect(feed.textContent).toContain('<script>alert(1)</script>');
    expect(feed.innerHTML).toContain('<strong>Phishing</strong>');

    // Chip de sugestão dispara envio e trata erro 502 graciosamente
    const chip = compiled.querySelector<HTMLButtonElement>('.suggestion-chip')!;
    chip.click();
    const req2 = httpMock.expectOne('/api/chat');
    req2.flush({ message: 'Bad Gateway' }, { status: 502, statusText: 'Bad Gateway' });

    expect(chatSendBtn.disabled).toBe(false);
    expect(feed.textContent).toContain('serviço de IA está temporariamente indisponível');
  });
});
