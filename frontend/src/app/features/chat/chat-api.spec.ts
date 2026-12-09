import { ChatApi, ChatStreamEvent } from './chat-api';

describe('ChatApi', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('streams supported events and ignores internal tool events', async () => {
    const rawEvents = [
      'event: start\r\ndata: {"session_id":"session-1"}\r\n\r\n',
      'event: tool_call\ndata: {"name":"internal_tool","arguments":{"secret":"hidden"}}\n\n',
      'event: intent\ndata: {"intent":"product_question"}\n\n',
      'event: delta\ndata: {"text":"Hola"}\n\n',
      'event: end\ndata: {"session_id":"session-1","answer":"Hola","citations":[{"source":"faq.pdf","section":"Tarjetas"}]}\n\n',
    ].join('');
    const fetchMock = createFetchMock(
      responseFromChunks(
        Array.from({ length: Math.ceil(rawEvents.length / 7) }, (_, index) =>
          rawEvents.slice(index * 7, index * 7 + 7),
        ),
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const events = await collectEvents(new ChatApi(), 'Hola', null);

    expect(events).toEqual([
      { type: 'start', sessionId: 'session-1' },
      { type: 'delta', text: 'Hola' },
      {
        type: 'end',
        sessionId: 'session-1',
        answer: 'Hola',
        citations: [{ source: 'faq.pdf', section: 'Tarjetas' }],
      },
    ]);
    expect(fetchMock).toHaveBeenCalledWith(
      '/chat/stream',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({ Accept: 'text/event-stream' }),
        body: JSON.stringify({ message: 'Hola' }),
      }),
    );
  });

  it('includes the active session id on follow-up messages', async () => {
    const fetchMock = createFetchMock(
      responseFromChunks([
        'event: start\ndata: {"session_id":"session-1"}\n\n',
        'event: end\ndata: {"session_id":"session-1","answer":"Listo","citations":[]}\n\n',
      ]),
    );
    vi.stubGlobal('fetch', fetchMock);

    await collectEvents(new ChatApi(), 'Gracias', 'session-1');

    expect(fetchMock).toHaveBeenCalledWith(
      '/chat/stream',
      expect.objectContaining({
        body: JSON.stringify({ message: 'Gracias', session_id: 'session-1' }),
      }),
    );
  });

  it('surfaces an SSE error event and stops reading the stream', async () => {
    const fetchMock = createFetchMock(
      responseFromChunks([
        'event: start\ndata: {"session_id":"session-1"}\n\n',
        'event: error\ndata: {"error":"upstream","detail":"internal service detail"}\n\n',
        'event: end\ndata: {"session_id":"session-1","answer":"Should not appear","citations":[]}\n\n',
      ]),
    );
    vi.stubGlobal('fetch', fetchMock);

    const events = await collectEvents(new ChatApi(), 'Hola', null);

    expect(events).toEqual([{ type: 'start', sessionId: 'session-1' }, { type: 'error' }]);
  });

  it('surfaces an HTTP failure instead of treating it as a completed response', async () => {
    vi.stubGlobal('fetch', createFetchMock(new Response(null, { status: 503 })));

    await expect(collectEvents(new ChatApi(), 'Hola', null)).rejects.toThrow('HTTP 503');
  });

  it('explains a missing chat route so development proxy failures are diagnosable', async () => {
    vi.stubGlobal('fetch', createFetchMock(new Response(null, { status: 404 })));

    await expect(collectEvents(new ChatApi(), 'Hola', null)).rejects.toThrow(
      'No se encontró /chat/stream (HTTP 404)',
    );
  });

  it('reports a connection failure with an actionable message', async () => {
    const fetchMock = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(collectEvents(new ChatApi(), 'Hola', null)).rejects.toThrow(
      'Verifica que la API esté activa y que el proxy esté configurado',
    );
  });
});

function createFetchMock(response: Response) {
  return vi.fn(
    async (_input: RequestInfo | URL, _init?: RequestInit): Promise<Response> => response,
  );
}

function responseFromChunks(chunks: string[]): Response {
  let index = 0;
  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      const chunk = chunks[index];
      index += 1;
      if (chunk === undefined) {
        controller.close();
        return;
      }
      controller.enqueue(new TextEncoder().encode(chunk));
    },
  });

  return new Response(body, {
    headers: { 'Content-Type': 'text/event-stream' },
  });
}

async function collectEvents(
  api: ChatApi,
  message: string,
  sessionId: string | null,
): Promise<ChatStreamEvent[]> {
  const events: ChatStreamEvent[] = [];
  for await (const event of api.stream(message, sessionId, new AbortController().signal)) {
    events.push(event);
  }
  return events;
}
