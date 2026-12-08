// lib/welcome.ts
// Regras da página de boas-vindas: aparece uma vez por dia e por utilizador,
// logo a seguir ao primeiro login bem sucedido desse dia.

const KEY_PREFIX = 'innova:welcome:';

/** Data local no formato AAAA-MM-DD (o "dia" do utilizador, não UTC). */
export function localDayKey(d: Date = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function hasSeenWelcomeToday(
  userId: string | number,
  now: Date = new Date(),
): boolean {
  try {
    return (
      window.localStorage.getItem(KEY_PREFIX + userId) === localDayKey(now)
    );
  } catch {
    return false;
  }
}

export function markWelcomeSeen(
  userId: string | number,
  now: Date = new Date(),
): void {
  try {
    window.localStorage.setItem(KEY_PREFIX + userId, localDayKey(now));
  } catch {
    /* armazenamento indisponível: mostra de novo no próximo login */
  }
}

export function greetingFor(now: Date = new Date()): string {
  const h = now.getHours();
  if (h < 12) return 'Bom dia!';
  if (h < 20) return 'Boa tarde!';
  return 'Boa noite!';
}

export function firstName(fullName: string | undefined): string {
  return fullName?.trim().split(/\s+/)[0] ?? '';
}

/** Só aceita caminhos internos (evita open redirect via ?next=). */
export function safeNext(
  next: string | null | undefined,
  fallback = '/dashboard',
): string {
  if (
    !next ||
    !next.startsWith('/') ||
    next.startsWith('//') ||
    next.startsWith('/\\')
  ) {
    return fallback;
  }
  return next;
}

export function welcomeUrl(next: string): string {
  return `/welcome?next=${encodeURIComponent(next)}`;
}
