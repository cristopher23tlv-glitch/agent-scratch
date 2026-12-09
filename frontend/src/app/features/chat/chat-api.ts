import { Injectable } from '@angular/core';

export interface ChatCitation {
  source: string;
  section: string;
}

export type ChatStreamEvent =
  | { type: 'start'; sessionId: string }
  | { type: 'delta'; text: string }
  | { type: 'end'; sessionId: string; answer: string; citations: ChatCitation[] }
  | { type: 'error' };

export class ChatApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ChatApiError';
  }
}

interface ServerSentEvent {
  name: string;
  data: string;
}

@Injectable({ providedIn: 'root' })
export class ChatApi {
  async *stream(
    message: string,
    sessionId: string | null,
    signal: AbortSignal,
  ): AsyncGenerator<ChatStreamEvent> {
    const body = sessionId === null ? { message } : { message, session_id: sessionId };
    let response: Response;
    try {
      response = await fetch('/chat/stream', {
        method: 'POST',
        headers: {
          Accept: 'text/event-stream',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
        signal,
      });
    } catch (error: unknown) {
      if (signal.aborted) {
        throw error;
      }
      throw new ChatApiError(
        'No se pudo conectar con el servicio del chat. Verifica que la API esté activa y que el proxy esté configurado.',
      );
    }

    if (!response.ok) {
      throw new ChatApiError(httpErrorMessage(response.status));
    }

    if (response.body === null) {
      throw new ChatApiError('El servicio no inició la respuesta en streaming.');
    }

    for await (const event of readServerSentEvents(response.body)) {
      if (signal.aborted) {
        return;
      }

      const payload = parsePayload(event.data);
      switch (event.name) {
        case 'start':
          yield { type: 'start', sessionId: requiredString(payload, 'session_id') };
          break;
        case 'delta':
          yield { type: 'delta', text: requiredString(payload, 'text') };
          break;
        case 'end':
          yield {
            type: 'end',
            sessionId: requiredString(payload, 'session_id'),
            answer: requiredString(payload, 'answer'),
            citations: readCitations(payload['citations']),
          };
          break;
        case 'error':
          yield { type: 'error' };
          return;
        default:
          break;
      }
    }
  }
}

async function* readServerSentEvents(
  stream: ReadableStream<Uint8Array>,
): AsyncGenerator<ServerSentEvent> {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let eventName = '';
  let dataLines: string[] = [];

  const consumeLine = (line: string): ServerSentEvent | null => {
    if (line === '') {
      if (dataLines.length === 0) {
        eventName = '';
        return null;
      }

      const event = { name: eventName || 'message', data: dataLines.join('\n') };
      eventName = '';
      dataLines = [];
      return event;
    }

    if (line.startsWith(':')) {
      return null;
    }

    const separator = line.indexOf(':');
    const field = separator < 0 ? line : line.slice(0, separator);
    const value = separator < 0 ? '' : line.slice(separator + 1).replace(/^ /, '');

    if (field === 'event') {
      eventName = value;
    } else if (field === 'data') {
      dataLines.push(value);
    }

    return null;
  };

  try {
    while (true) {
      const { done, value } = await reader.read();
      buffer += decoder.decode(value, { stream: !done });

      let newline = buffer.indexOf('\n');
      while (newline >= 0) {
        let line = buffer.slice(0, newline);
        buffer = buffer.slice(newline + 1);
        if (line.endsWith('\r')) {
          line = line.slice(0, -1);
        }

        const event = consumeLine(line);
        if (event !== null) {
          yield event;
        }
        newline = buffer.indexOf('\n');
      }

      if (done) {
        if (buffer.length > 0) {
          const event = consumeLine(buffer.endsWith('\r') ? buffer.slice(0, -1) : buffer);
          if (event !== null) {
            yield event;
          }
        }
        const event = consumeLine('');
        if (event !== null) {
          yield event;
        }
        return;
      }
    }
  } finally {
    reader.releaseLock();
  }
}

function parsePayload(data: string): Record<string, unknown> {
  let payload: unknown;
  try {
    payload = JSON.parse(data);
  } catch {
    throw new ChatApiError('El servicio del chat envió una respuesta con formato inválido.');
  }

  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    throw new ChatApiError('El servicio del chat envió una respuesta con formato inválido.');
  }

  return payload as Record<string, unknown>;
}

function requiredString(payload: Record<string, unknown>, key: string): string {
  const value = payload[key];
  if (typeof value !== 'string') {
    throw new ChatApiError('El servicio del chat envió una respuesta incompleta.');
  }
  return value;
}

function readCitations(value: unknown): ChatCitation[] {
  if (value === undefined) {
    return [];
  }
  if (!Array.isArray(value)) {
    throw new ChatApiError('El servicio del chat envió citas con formato inválido.');
  }

  return value.map((citation: unknown) => {
    if (typeof citation !== 'object' || citation === null || Array.isArray(citation)) {
      throw new ChatApiError('El servicio del chat envió citas con formato inválido.');
    }
    const source = (citation as Record<string, unknown>)['source'];
    const section = (citation as Record<string, unknown>)['section'];
    if (typeof source !== 'string' || typeof section !== 'string') {
      throw new ChatApiError('El servicio del chat envió citas con formato inválido.');
    }
    return { source, section };
  });
}

function httpErrorMessage(status: number): string {
  if (status === 404) {
    return 'No se encontró /chat/stream (HTTP 404). Verifica la ruta del backend y reinicia Angular si acabas de cambiar el proxy.';
  }
  if (status === 502 || status === 503 || status === 504) {
    return `El proxy no pudo completar la solicitud (HTTP ${status}). Verifica que el backend esté activo y que el destino del proxy sea correcto.`;
  }
  if (status === 401 || status === 403) {
    return `La API rechazó el acceso (HTTP ${status}). Revisa la configuración de autenticación.`;
  }
  return `El servicio del chat respondió con HTTP ${status}.`;
}
