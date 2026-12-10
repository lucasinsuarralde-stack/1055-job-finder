// Caché compartida de Cloudflare.
// Guarda cada respuesta de una fuente con su fecha. Si la fuente falla o nos limita (429),
// devolvemos la última copia guardada en vez de dejar al usuario sin resultados.

export async function cachedFetch(key, { freshFor, keepFor }, loader) {
  const cache = caches.default;
  const cacheKey = new Request("https://cache.1055.internal/" + encodeURIComponent(key));
  const now = Date.now();

  let stored = null;
  try {
    const hit = await cache.match(cacheKey);
    if (hit) stored = await hit.json();
  } catch {
    stored = null;
  }

  if (stored && now - stored.savedAt < freshFor * 1000) {
    return { data: stored.data, fromCache: true, stale: false };
  }

  try {
    const data = await loader();
    const body = JSON.stringify({ savedAt: now, data });
    await cache.put(cacheKey, new Response(body, {
      headers: { "Content-Type": "application/json", "Cache-Control": `public, max-age=${keepFor}` }
    }));
    return { data, fromCache: false, stale: false };
  } catch (error) {
    if (stored) return { data: stored.data, fromCache: true, stale: true, error };
    throw error;
  }
}

// Error con información útil para mostrar el estado de cada fuente.
export class SourceError extends Error {
  constructor(message, { status = 0, kind = "error", retryAfter = null } = {}) {
    super(message);
    this.status = status;
    this.kind = kind; // "error" | "limited" | "auth"
    this.retryAfter = retryAfter;
  }
}

export async function fetchJson(url, options = {}, timeoutMs = 9000) {
  let response;
  try {
    response = await fetch(url, { ...options, signal: AbortSignal.timeout(timeoutMs) });
  } catch (error) {
    throw new SourceError(error.name === "TimeoutError" ? "La fuente tardó demasiado en responder" : "No se pudo conectar con la fuente");
  }
  if (response.status === 429) {
    throw new SourceError("La fuente nos pidió esperar (límite de consultas)", {
      status: 429, kind: "limited", retryAfter: response.headers.get("Retry-After")
    });
  }
  if (response.status === 401 || response.status === 403) {
    throw new SourceError("La fuente rechazó la clave de acceso", { status: response.status, kind: "auth" });
  }
  if (!response.ok) {
    throw new SourceError("La fuente respondió con error " + response.status, { status: response.status });
  }
  try {
    return await response.json();
  } catch {
    throw new SourceError("La fuente devolvió datos que no se pueden leer");
  }
}
