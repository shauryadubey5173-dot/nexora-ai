import type {
  ApiHealthStatus,
  FreeModel,
  GenerationMetadata,
} from '../types/chat.ts';

export class ApiRequestError extends Error {
  public readonly code: string;
  public readonly status: number;

  constructor(message: string, code = 'API_ERROR', status = 500) {
    super(message);
    this.code = code;
    this.status = status;
    this.name = 'ApiRequestError';
  }
}

async function parseErrorResponse(response: Response): Promise<ApiRequestError> {
  try {
    const data = (await response.json()) as {
      error?: { code?: string; message?: string };
    };
    const code = data?.error?.code || 'API_ERROR';
    const message =
      data?.error?.message || `Request failed with status ${response.status}.`;
    return new ApiRequestError(message, code, response.status);
  } catch {
    return new ApiRequestError(
      `Request failed with status ${response.status}.`,
      'API_ERROR',
      response.status,
    );
  }
}

export async function fetchApiHealth(): Promise<ApiHealthStatus> {
  const response = await fetch('/api/health', {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  return (await response.json()) as ApiHealthStatus;
}

export async function fetchAvailableModels(
  forceRefresh = false,
): Promise<{ models: FreeModel[]; cachedAt: string }> {
  const query = forceRefresh ? '?refresh=true' : '';
  const response = await fetch(`/api/models${query}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  return (await response.json()) as { models: FreeModel[]; cachedAt: string };
}

export interface ChatRequestParams {
  model: string;
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>;
  systemPrompt?: string;
  signal?: AbortSignal;
}

export interface ChatCompletionResponse {
  id: string | null;
  model: string;
  provider: string | null;
  message: {
    role: 'assistant';
    content: string;
  };
  finishReason: string | null;
  usage: Record<string, unknown> | null;
}

export async function sendChatCompletion({
  model,
  messages,
  systemPrompt,
  signal,
}: ChatRequestParams): Promise<ChatCompletionResponse> {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ model, messages, systemPrompt }),
    signal,
  });

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  return (await response.json()) as ChatCompletionResponse;
}

export interface StreamChatParams extends ChatRequestParams {
  signal: AbortSignal;
  onToken: (token: string) => void;
  onMetadata?: (metadata: GenerationMetadata) => void;
  onDone: (summary: GenerationMetadata) => void;
}

export async function streamChatRequest({
  model,
  messages,
  systemPrompt,
  signal,
  onToken,
  onMetadata,
  onDone,
}: StreamChatParams): Promise<void> {
  const response = await fetch('/api/chat/stream', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
    },
    body: JSON.stringify({ model, messages, systemPrompt }),
    signal,
  });

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  if (!response.body) {
    throw new ApiRequestError(
      'Streaming response body was empty.',
      'EMPTY_STREAM',
      502,
    );
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let currentEvent = 'message';
  let doneCalled = false;

  try {
    while (true) {
      if (signal.aborted) {
        break;
      }

      const { done, value } = await reader.read();
      if (done) {
        break;
      }

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        const trimmed = line.trim();

        if (!trimmed) {
          currentEvent = 'message';
          continue;
        }

        if (trimmed.startsWith('event:')) {
          currentEvent = trimmed.slice(6).trim();
          continue;
        }

        if (!trimmed.startsWith('data:')) {
          continue;
        }

        const rawData = trimmed.slice(5).trim();
        if (!rawData) continue;

        let parsed: Record<string, unknown>;
        try {
          parsed = JSON.parse(rawData) as Record<string, unknown>;
        } catch {
          continue;
        }

        if (currentEvent === 'error') {
          const code =
            typeof parsed.code === 'string' ? parsed.code : 'STREAM_ERROR';
          const message =
            typeof parsed.message === 'string'
              ? parsed.message
              : 'An error occurred while streaming the response.';
          const statusCode =
            typeof parsed.statusCode === 'number' ? parsed.statusCode : 502;
          throw new ApiRequestError(message, code, statusCode);
        }

        if (currentEvent === 'metadata') {
          onMetadata?.(parsed as unknown as GenerationMetadata);
          continue;
        }

        if (currentEvent === 'done') {
          doneCalled = true;
          onDone(parsed as unknown as GenerationMetadata);
          return;
        }

        if (currentEvent === 'token' || currentEvent === 'message') {
          if (typeof parsed.content === 'string' && parsed.content.length > 0) {
            onToken(parsed.content);
          }
        }
      }
    }

    if (!doneCalled && !signal.aborted) {
      onDone({ finishReason: null });
    }
  } finally {
    try {
      await reader.cancel();
    } catch {
      // Ignore reader cancel cleanup error
    }
  }
}
