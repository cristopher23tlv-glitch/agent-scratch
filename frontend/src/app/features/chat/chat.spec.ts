import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ChatApi, ChatApiError, ChatStreamEvent } from './chat-api';
import { ChatPage } from './chat';

describe('ChatPage', () => {
  it('continues the current session, displays citations, and starts a fresh session on request', async () => {
    const calls: Array<{ message: string; sessionId: string | null }> = [];
    const api: Pick<ChatApi, 'stream'> = {
      async *stream(message, sessionId): AsyncGenerator<ChatStreamEvent> {
        calls.push({ message, sessionId });
        const activeSessionId = sessionId ?? `session-${calls.length}`;
        yield { type: 'start', sessionId: activeSessionId };
        yield { type: 'delta', text: `Respuesta ${calls.length}` };
        yield {
          type: 'end',
          sessionId: activeSessionId,
          answer: `Respuesta ${calls.length}`,
          citations: [{ source: 'faq.pdf', section: 'Tarjetas' }],
        };
      },
    };

    const fixture = await createFixture(api);

    await sendMessage(fixture, '¿Qué servicios tienen?');
    expect(calls[0]).toEqual({ message: '¿Qué servicios tienen?', sessionId: null });
    await waitForText(fixture, 'Respuesta recibida.');
    expect(fixture.nativeElement.textContent).toContain('Respuesta 1');
    expect(fixture.nativeElement.textContent).toContain('faq.pdf · Tarjetas');

    await sendMessage(fixture, 'Gracias');
    await waitForText(fixture, 'Respuesta recibida.');
    expect(calls[1]).toEqual({ message: 'Gracias', sessionId: 'session-1' });

    const newConversation = fixture.nativeElement.querySelector(
      '.new-conversation',
    ) as HTMLButtonElement;
    newConversation.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Hola, ¿en qué podemos ayudarte?');

    await sendMessage(fixture, 'Empezar de nuevo');
    await waitForText(fixture, 'Respuesta recibida.');
    expect(calls[2]).toEqual({ message: 'Empezar de nuevo', sessionId: null });
  });

  it('keeps the submitted message visible and marks an interrupted response as incomplete', async () => {
    const api: Pick<ChatApi, 'stream'> = {
      async *stream(): AsyncGenerator<ChatStreamEvent> {
        yield { type: 'start', sessionId: 'session-1' };
        yield { type: 'delta', text: 'Respuesta parcial' };
      },
    };

    const fixture = await createFixture(api);
    await sendMessage(fixture, '¿Me escuchas?');
    await waitForText(fixture, 'La conexión se interrumpió antes de completar la respuesta');

    expect(fixture.nativeElement.textContent).toContain('¿Me escuchas?');
    expect(fixture.nativeElement.textContent).toContain('Respuesta parcial');
    expect(fixture.nativeElement.textContent).toContain('Respuesta incompleta');
    expect(fixture.nativeElement.textContent).toContain('Revisa la API e inténtalo de nuevo');
  });

  it('shows a safe incomplete state for an SSE error without exposing server details', async () => {
    const api: Pick<ChatApi, 'stream'> = {
      async *stream(): AsyncGenerator<ChatStreamEvent> {
        yield { type: 'start', sessionId: 'session-1' };
        yield { type: 'error' };
      },
    };

    const fixture = await createFixture(api);
    await sendMessage(fixture, '¿Cuál es mi respuesta?');
    await waitForText(fixture, 'El agente no pudo completar la respuesta');

    expect(fixture.nativeElement.textContent).toContain('Respuesta incompleta');
    expect(fixture.nativeElement.textContent).not.toContain('internal service detail');
  });

  it('shows the API route error instead of masking it as an assistant reply', async () => {
    const api: Pick<ChatApi, 'stream'> = {
      async *stream(): AsyncGenerator<ChatStreamEvent> {
        throw new ChatApiError(
          'No se encontró /chat/stream (HTTP 404). Verifica la ruta del backend y el proxy.',
        );
      },
    };

    const fixture = await createFixture(api);
    await sendMessage(fixture, '¿Está activo el chat?');
    await waitForText(fixture, 'No se encontró /chat/stream (HTTP 404)');

    expect(fixture.nativeElement.textContent).toContain(
      'No se recibió una respuesta del asistente.',
    );
  });
});

async function createFixture(api: Pick<ChatApi, 'stream'>) {
  await TestBed.configureTestingModule({
    imports: [ChatPage],
    providers: [provideRouter([]), { provide: ChatApi, useValue: api }],
  }).compileComponents();
  const fixture = TestBed.createComponent(ChatPage);
  fixture.detectChanges();
  return fixture;
}

async function sendMessage(fixture: ComponentFixture<ChatPage>, message: string): Promise<void> {
  const input = fixture.nativeElement.querySelector('#chat-message') as HTMLTextAreaElement;
  input.value = message;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  fixture.detectChanges();
  await fixture.whenStable();

  const sendButton = fixture.nativeElement.querySelector('.send-button') as HTMLButtonElement;
  sendButton.click();
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

async function waitForText(fixture: ComponentFixture<ChatPage>, text: string): Promise<void> {
  const deadline = Date.now() + 2000;
  while (Date.now() < deadline) {
    fixture.detectChanges();
    if (fixture.nativeElement.textContent.includes(text)) {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error(`Timed out waiting for "${text}".`);
}
