import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import {
  CHAT_HISTORY_LIMIT,
  CHAT_HISTORY_STORAGE_KEY,
  ChatResponsePayload,
  ChatSendResult,
  ChatService
} from './chat.service';

describe('ChatService', () => {
  let service: ChatService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.removeItem(CHAT_HISTORY_STORAGE_KEY);
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(ChatService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.removeItem(CHAT_HISTORY_STORAGE_KEY);
  });

  it('sends POST /api/chat with trimmed message payload and returns response', () => {
    const expected: ChatResponsePayload = {
      reply: 'Use senhas longas e ative o MFA.',
      sender: 'CyberBot',
      timestamp: '2026-12-07T19:00:00'
    };

    let received: ChatResponsePayload | undefined;
    service.enviarMensagem('Como criar senha forte?').subscribe((res) => {
      received = res;
    });

    const req = httpMock.expectOne('/api/chat');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ message: 'Como criar senha forte?' });
    req.flush(expected);

    expect(received).toEqual(expected);
  });

  it('propagates HTTP error responses from /api/chat', () => {
    let statusCode: number | undefined;
    service.enviarMensagem('oi').subscribe({
      error: (err) => {
        statusCode = err.status;
      }
    });

    const req = httpMock.expectOne('/api/chat');
    req.flush({ message: 'Unavailable' }, { status: 502, statusText: 'Bad Gateway' });

    expect(statusCode).toBe(502);
  });

  it('saves user and AI messages identifying sender, persists in localStorage, and keeps at most 100 messages', () => {
    expect(CHAT_HISTORY_LIMIT).toBe(100);

    const totalPairs = CHAT_HISTORY_LIMIT / 2 + 2; // 52 pairs = 104 messages -> trims first 4 messages
    for (let i = 1; i <= totalPairs; i++) {
      let result: ChatSendResult | undefined;
      service.sendMessageAndSave(`Pergunta ${i}`).subscribe((res) => {
        result = res;
      });

      const req = httpMock.expectOne('/api/chat');
      if (i === 1) {
        expect(req.request.body).toEqual({ message: 'Pergunta 1' });
      } else {
        expect(req.request.body.message).toBe(`Pergunta ${i}`);
        expect(Array.isArray(req.request.body.history)).toBe(true);
        expect(req.request.body.history.length).toBeLessThanOrEqual(CHAT_HISTORY_LIMIT - 1);
      }

      req.flush({
        reply: `Resposta ${i}`,
        sender: 'CyberBot',
        timestamp: `2026-12-10T12:00:${String(i % 60).padStart(2, '0')}.000Z`,
        apiAvailable: true
      });
      expect(result?.isUnavailable).toBe(false);
    }

    const history = service.history();
    expect(history.length).toBe(CHAT_HISTORY_LIMIT);
    // First 4 messages (Pergunta 1, Resposta 1, Pergunta 2, Resposta 2) trimmed out
    expect(history[0].sender).toBe('user');
    expect(history[0].senderName).toBe('Você');
    expect(history[0].text).toBe('Pergunta 3');

    expect(history[1].sender).toBe('assistant');
    expect(history[1].senderName).toBe('CyberBot');
    expect(history[1].text).toBe('Resposta 3');

    expect(history[CHAT_HISTORY_LIMIT - 2].sender).toBe('user');
    expect(history[CHAT_HISTORY_LIMIT - 2].text).toBe(`Pergunta ${totalPairs}`);
    expect(history[CHAT_HISTORY_LIMIT - 1].sender).toBe('assistant');
    expect(history[CHAT_HISTORY_LIMIT - 1].text).toBe(`Resposta ${totalPairs}`);

    // Verify localStorage persistence across fresh service instance
    const storedRaw = localStorage.getItem(CHAT_HISTORY_STORAGE_KEY);
    expect(storedRaw).toBeTruthy();
    const storedParsed = JSON.parse(storedRaw!);
    expect(storedParsed.length).toBe(CHAT_HISTORY_LIMIT);

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    const reloadedService = TestBed.inject(ChatService);
    expect(reloadedService.history().length).toBe(CHAT_HISTORY_LIMIT);
    expect(reloadedService.history()[0].text).toBe('Pergunta 3');
    expect(reloadedService.history()[CHAT_HISTORY_LIMIT - 1].sender).toBe('assistant');

    reloadedService.clearHistory();
    expect(reloadedService.history().length).toBe(0);
    expect(localStorage.getItem(CHAT_HISTORY_STORAGE_KEY)).toBeNull();
  });

  it('saves unavailable AI errors for display while excluding error messages from API context', () => {
    service.sendMessageAndSave('Primeira pergunta').subscribe();
    httpMock.expectOne('/api/chat').flush({ message: 'Down' }, { status: 503, statusText: 'Error' });

    const historyAfterError = service.history();
    expect(historyAfterError.length).toBe(2);
    expect(historyAfterError[0].sender).toBe('user');
    expect(historyAfterError[1].sender).toBe('assistant');
    expect(historyAfterError[1].isError).toBe(true);
    expect(historyAfterError[1].text).toBe('Funcionamento indisponível');

    service.sendMessageAndSave('Segunda pergunta').subscribe();
    const req2 = httpMock.expectOne('/api/chat');
    expect(req2.request.body).toEqual({
      message: 'Segunda pergunta',
      history: [{ sender: 'user', senderName: 'Você', content: 'Primeira pergunta' }]
    });
    req2.flush({
      reply: 'Tudo certo agora.',
      sender: 'CyberBot',
      timestamp: '2026-12-10T12:05:00.000Z',
      apiAvailable: true
    });
  });
});
