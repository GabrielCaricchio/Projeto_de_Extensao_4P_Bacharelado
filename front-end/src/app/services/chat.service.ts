import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of } from 'rxjs';

export const CHAT_HISTORY_LIMIT = 100;
export const CHAT_HISTORY_STORAGE_KEY = 'cybertech-chat-history';

export type ChatMessageSender = 'user' | 'assistant';

export interface ChatHistoryMessage {
  id: number;
  sender: ChatMessageSender;
  senderName: 'Você' | 'CyberBot';
  text: string;
  time: string;
  timestamp: string;
  isError?: boolean;
}

export interface ChatApiHistoryItem {
  sender: ChatMessageSender;
  senderName: string;
  content: string;
}

export interface ChatResponsePayload {
  reply: string;
  sender: string;
  timestamp: string;
  apiAvailable?: boolean;
}

export interface ChatSendResult {
  entry: ChatHistoryMessage;
  isUnavailable: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class ChatService {
  private readonly http = inject(HttpClient);
  private nextId = 1;
  private readonly _history = signal<ChatHistoryMessage[]>(this.loadHistory());

  readonly history = this._history.asReadonly();

  addMessage(
    sender: ChatMessageSender,
    text: string,
    options?: { isError?: boolean; timestamp?: string }
  ): ChatHistoryMessage {
    const date = this.parseDate(options?.timestamp);
    const entry: ChatHistoryMessage = {
      id: this.nextId++,
      sender,
      senderName: sender === 'user' ? 'Você' : 'CyberBot',
      text,
      time: this.formatTime(date),
      timestamp: options?.timestamp || date.toISOString(),
      ...(options?.isError ? { isError: true } : {})
    };

    this._history.update((list) => [...list, entry].slice(-CHAT_HISTORY_LIMIT));
    this.saveHistory();
    return entry;
  }

  clearHistory(): void {
    this._history.set([]);
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.removeItem(CHAT_HISTORY_STORAGE_KEY);
    } catch {
      // ignora falha de armazenamento
    }
  }

  getApiHistory(limit = CHAT_HISTORY_LIMIT): ChatApiHistoryItem[] {
    if (limit <= 0) return [];
    return this._history()
      .filter((item) => !item.isError && item.text.trim().length > 0)
      .slice(-limit)
      .map((item) => ({
        sender: item.sender,
        senderName: item.senderName,
        content: item.text
      }));
  }

  enviarMensagem(mensagem: string, history?: ChatApiHistoryItem[]): Observable<ChatResponsePayload> {
    const activeHistory = history ?? this.getApiHistory();
    const payload =
      activeHistory.length > 0
        ? { message: mensagem, history: activeHistory }
        : { message: mensagem };
    return this.http.post<ChatResponsePayload>('/api/chat', payload);
  }

  sendMessageAndSave(mensagem: string): Observable<ChatSendResult> {
    const trimmed = mensagem.trim();
    const priorHistory = this.getApiHistory(CHAT_HISTORY_LIMIT - 1);
    this.addMessage('user', trimmed);

    return this.enviarMensagem(trimmed, priorHistory).pipe(
      map((res) => {
        const isUnavailable =
          res.apiAvailable === false ||
          (res.reply || '').trim().toLowerCase() === 'funcionamento indisponível';
        const replyText = isUnavailable
          ? 'Funcionamento indisponível'
          : res.reply || 'Recebi sua pergunta. Como mais posso ajudar você a navegar com segurança?';
        const entry = this.addMessage('assistant', replyText, {
          isError: isUnavailable,
          timestamp: res.timestamp
        });
        return { entry, isUnavailable };
      }),
      catchError(() => {
        const entry = this.addMessage('assistant', 'Funcionamento indisponível', {
          isError: true
        });
        return of({ entry, isUnavailable: true });
      })
    );
  }

  private loadHistory(): ChatHistoryMessage[] {
    if (typeof localStorage === 'undefined') return [];
    try {
      const raw = localStorage.getItem(CHAT_HISTORY_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];

      const valid: ChatHistoryMessage[] = [];
      let maxId = 0;

      for (const item of parsed) {
        if (!item || typeof item !== 'object') continue;
        const sender = this.normalizeSender(item.sender);
        const text = typeof item.text === 'string' ? item.text.trim() : '';
        if (!sender || !text) continue;

        const id = typeof item.id === 'number' && Number.isFinite(item.id) ? item.id : ++maxId;
        if (id > maxId) maxId = id;

        const timestamp =
          typeof item.timestamp === 'string' && item.timestamp.trim()
            ? item.timestamp
            : new Date().toISOString();
        const time =
          typeof item.time === 'string' && item.time.trim()
            ? item.time
            : this.formatTime(this.parseDate(timestamp));

        valid.push({
          id,
          sender,
          senderName: sender === 'user' ? 'Você' : 'CyberBot',
          text,
          time,
          timestamp,
          ...(item.isError === true ? { isError: true } : {})
        });
      }

      const trimmed = valid.slice(-CHAT_HISTORY_LIMIT);
      this.nextId = maxId + 1;
      return trimmed;
    } catch {
      return [];
    }
  }

  private saveHistory(): void {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(CHAT_HISTORY_STORAGE_KEY, JSON.stringify(this._history()));
    } catch {
      // ignora falha de armazenamento
    }
  }

  private normalizeSender(raw: unknown): ChatMessageSender | null {
    if (raw === 'user') return 'user';
    if (raw === 'assistant' || raw === 'bot' || raw === 'ia') return 'assistant';
    return null;
  }

  private parseDate(timestamp?: string): Date {
    if (timestamp) {
      const parsed = new Date(timestamp);
      if (!Number.isNaN(parsed.getTime())) {
        return parsed;
      }
    }
    return new Date();
  }

  private formatTime(date: Date): string {
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  }
}
