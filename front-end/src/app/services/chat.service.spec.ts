import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ChatResponsePayload, ChatService } from './chat.service';

describe('ChatService', () => {
  let service: ChatService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(ChatService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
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
});
