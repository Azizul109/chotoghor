import net from "node:net";

// Node gives each server address only 250 ms to accept a connection. A slow moment on the network
// then fails every address at once and the page crashes, so allow longer.
net.setDefaultAutoSelectFamilyAttemptTimeout(2000);

type NetError = { code?: string; syscall?: string; errors?: NetError[]; cause?: NetError };

/** True only when no connection was ever made, so the query cannot have run and is safe to send again. */
export function neverConnected(e: unknown): boolean {
  const cause = (e as NetError | null)?.cause;
  if (!cause) return false;
  if (cause.code === "UND_ERR_CONNECT_TIMEOUT") return true;
  const all = cause.errors ?? [cause];
  return all.every((x) => x.syscall === "connect" || x.syscall === "getaddrinfo");
}

/** A SELECT changes nothing, so it is safe to repeat even if the first one reached the database. */
function readOnly(init?: RequestInit) {
  try { return /^\s*select\b/i.test(JSON.parse(String(init?.body)).query); } catch { return false; }
}

export async function fetchWithRetry(url: string, init?: RequestInit, attempts = 3): Promise<Response> {
  for (let attempt = 1; ; attempt++) {
    try {
      // Give up on a database that does not answer instead of leaving the customer waiting.
      return await fetch(url, { ...init, signal: AbortSignal.timeout(15_000) });
    } catch (e) {
      if (attempt >= attempts || !(neverConnected(e) || readOnly(init))) {
        const { name, cause } = e as Error & { cause?: NetError };
        console.error(`database request failed after ${attempt} attempt(s): ${cause?.code ?? name}`);
        throw e;
      }
      await new Promise((r) => setTimeout(r, 300 * attempt));
    }
  }
}
