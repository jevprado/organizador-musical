const USER_AGENT = "organizador-musical/0.1";
const TIMEOUT_MS = 8000;

export class UpstreamError extends Error {
  constructor(service: string, detail: string) {
    super(`${service}: ${detail}`);
    this.name = "UpstreamError";
  }
}

/**
 * fetch com timeout e User-Agent. Lança erro em falhas de rede/HTTP, para que
 * respostas com erro nunca fiquem guardadas no cache ('use cache').
 */
export async function fetchOk(service: string, url: string, init: RequestInit = {}): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers: { "User-Agent": USER_AGENT, ...init.headers },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    throw new UpstreamError(service, err instanceof Error ? err.message : "falha de rede");
  }
  if (!res.ok) throw new UpstreamError(service, `HTTP ${res.status}`);
  return res;
}

export async function fetchJson<T>(service: string, url: string): Promise<T> {
  const res = await fetchOk(service, url);
  return (await res.json()) as T;
}

/**
 * Como fetchOk, mas devolve null quando o recurso não existe (HTTP 4xx).
 * Falhas temporárias (rede, 5xx, 429) continuam lançando erro.
 */
export async function fetchOrNull(service: string, url: string, init: RequestInit = {}): Promise<Response | null> {
  try {
    return await fetchOk(service, url, init);
  } catch (err) {
    const status = err instanceof UpstreamError ? Number(err.message.match(/HTTP (\d+)/)?.[1]) : NaN;
    if (status >= 400 && status < 500 && status !== 429) return null;
    throw err;
  }
}
