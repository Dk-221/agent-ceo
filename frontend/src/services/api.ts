import { EventRequest, ExecutionEvent, HealthStatus, PlanResponse } from '../types/event';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

function apiUrl(path: string): string {
  return `${API_BASE}${path}`;
}

export async function checkHealth(): Promise<HealthStatus> {
  const res = await fetch(apiUrl('/health'));
  if (!res.ok) {
    throw new Error(`Health check failed (${res.status})`);
  }
  return res.json();
}

export async function generateEventPlanStream(
  payload: EventRequest,
  onEvent: (event: ExecutionEvent) => void,
  signal?: AbortSignal
): Promise<PlanResponse> {
  const res = await fetch(apiUrl('/api/plan/stream'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  });

  if (!res.ok) {
    let detail = `Server error (${res.status})`;
    try {
      const errBody = await res.json();
      if (errBody?.detail) detail = String(errBody.detail);
    } catch {
      // ignore json parse error
    }
    throw new Error(detail);
  }

  if (!res.body) {
    throw new Error('Streaming response body unavailable.');
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let finalResult: PlanResponse | null = null;

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const chunks = buffer.split('\n\n');
    buffer = chunks.pop() || '';

    for (const chunk of chunks) {
      const line = chunk
        .split('\n')
        .find((l) => l.startsWith('data: '));
      if (!line) continue;

      const jsonStr = line.slice(6).trim();
      if (!jsonStr) continue;

      const parsed = JSON.parse(jsonStr);
      if (parsed.type === 'event') {
        onEvent(parsed.data as ExecutionEvent);
      } else if (parsed.type === 'result') {
        finalResult = parsed.data as PlanResponse;
      } else if (parsed.type === 'error') {
        throw new Error(parsed.data?.message || 'Agent orchestration failed.');
      }
    }
  }

  if (!finalResult) {
    throw new Error('Orchestrator stream closed without returning a final plan.');
  }

  return finalResult;
}
