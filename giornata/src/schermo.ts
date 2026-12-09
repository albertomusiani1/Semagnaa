/**
 * Tenere acceso lo schermo durante la sessione. Dove il wake lock non c'è
 * (Safari vecchi, Firefox) semplicemente non succede nulla.
 */
interface Sentinella {
  release: () => Promise<void>;
}

let sentinella: Sentinella | null = null;

export async function tieniSchermo(): Promise<void> {
  const blocchi = (navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<Sentinella> } }).wakeLock;
  if (blocchi === undefined || sentinella !== null) return;
  try {
    sentinella = await blocchi.request('screen');
  } catch {
    sentinella = null;
  }
}

export function lasciaSchermo(): void {
  void sentinella?.release();
  sentinella = null;
}
