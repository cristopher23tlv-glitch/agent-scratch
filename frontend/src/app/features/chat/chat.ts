import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ChatApi, ChatApiError, ChatCitation, ChatStreamEvent } from './chat-api';

interface ChatMessage {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  status?: 'streaming' | 'complete' | 'incomplete';
  citations?: ChatCitation[];
}

const MAX_MESSAGE_LENGTH = 2000;

@Component({
  imports: [FormsModule, RouterLink],
  selector: 'app-chat-page',
  styleUrl: './chat.css',
  templateUrl: './chat.html',
})
export class ChatPage {
  protected readonly messages = signal<ChatMessage[]>([]);
  protected readonly draft = signal('');
  protected readonly isSending = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly announcement = signal('');
  protected readonly messageLength = computed(() => Array.from(this.draft()).length);
  protected readonly maxMessageLength = MAX_MESSAGE_LENGTH;

  private sessionId: string | null = null;
  private activeRequest: AbortController | null = null;
  private requestSequence = 0;
  private nextMessageId = 0;

  constructor(private readonly chatApi: ChatApi) {}

  protected async sendMessage(): Promise<void> {
    const message = this.draft().trim();
    if (
      this.isSending() ||
      message.length === 0 ||
      Array.from(message).length > MAX_MESSAGE_LENGTH
    ) {
      return;
    }

    const requestId = ++this.requestSequence;
    const controller = new AbortController();
    const userId = ++this.nextMessageId;
    const assistantId = ++this.nextMessageId;

    this.activeRequest = controller;
    this.isSending.set(true);
    this.errorMessage.set('');
    this.announcement.set('Enviando tu mensaje.');
    this.draft.set('');
    this.messages.update((messages) => [
      ...messages,
      { id: userId, role: 'user', content: message },
      { id: assistantId, role: 'assistant', content: '', status: 'streaming', citations: [] },
    ]);

    let completed = false;
    let receivedError = false;

    try {
      for await (const event of this.chatApi.stream(message, this.sessionId, controller.signal)) {
        if (requestId !== this.requestSequence || controller.signal.aborted) {
          return;
        }

        if (this.applyEvent(assistantId, event)) {
          completed = true;
          this.announcement.set('Respuesta recibida.');
          break;
        }

        if (event.type === 'error') {
          receivedError = true;
          break;
        }
      }

      if (!completed && !controller.signal.aborted && requestId === this.requestSequence) {
        this.markIncomplete(
          assistantId,
          receivedError
            ? 'El agente no pudo completar la respuesta. Puedes enviar otro mensaje.'
            : 'La conexión se interrumpió antes de completar la respuesta. Revisa la API e inténtalo de nuevo.',
        );
      }
    } catch (error: unknown) {
      if (!controller.signal.aborted && requestId === this.requestSequence) {
        this.markIncomplete(
          assistantId,
          error instanceof ChatApiError
            ? error.message
            : 'La conexión con el servicio se interrumpió antes de completar la respuesta.',
        );
      }
    } finally {
      if (requestId === this.requestSequence) {
        this.activeRequest = null;
        this.isSending.set(false);
      }
    }
  }

  protected startNewConversation(): void {
    this.requestSequence += 1;
    this.activeRequest?.abort();
    this.activeRequest = null;
    this.sessionId = null;
    this.messages.set([]);
    this.draft.set('');
    this.isSending.set(false);
    this.errorMessage.set('');
    this.announcement.set('Conversación nueva.');
  }

  protected handleComposerKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      void this.sendMessage();
    }
  }

  private applyEvent(assistantId: number, event: ChatStreamEvent): boolean {
    switch (event.type) {
      case 'start':
        this.sessionId = event.sessionId;
        return false;
      case 'delta':
        this.updateMessage(assistantId, (message) => ({
          ...message,
          content: message.content + event.text,
        }));
        return false;
      case 'end':
        this.sessionId = event.sessionId;
        this.updateMessage(assistantId, (message) => ({
          ...message,
          content: event.answer,
          status: 'complete',
          citations: event.citations,
        }));
        return true;
      case 'error':
        return false;
    }
  }

  private markIncomplete(assistantId: number, reason: string): void {
    this.updateMessage(assistantId, (message) => ({ ...message, status: 'incomplete' }));
    this.errorMessage.set(reason);
    this.announcement.set('La respuesta quedó incompleta.');
  }

  private updateMessage(id: number, update: (message: ChatMessage) => ChatMessage): void {
    this.messages.update((messages) =>
      messages.map((message) => (message.id === id ? update(message) : message)),
    );
  }
}
