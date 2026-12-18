// components/attendance/ta/offlineQueue.ts
// Fila local das marcações de ponto feitas sem rede (aba 8.1). Lógica pura, sem React, para ser
// testável: a fila só aceita acções que o servidor aceitaria a seguir e a sincronização separa
// falhas transitórias (rede, 5xx — voltar a tentar) de rejeições definitivas (4xx — descartar,
// senão a marcação ficava presa para sempre e repetia o pedido a cada ligação).

import type { ClockState, EntryType } from './types';

export const QUEUE_KEY = 'innova-ta-offline-punches';

export interface QueuedPunch {
  type?: EntryType;
  source: 'WEB' | 'MOBILE';
  note?: string;
  latitude?: number;
  longitude?: number;
  consentGeo?: boolean;
  occurredAt?: string;
  offline?: boolean;
}

export function readQueue(): QueuedPunch[] {
  try {
    const raw = window.localStorage.getItem(QUEUE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as QueuedPunch[]) : [];
  } catch {
    return [];
  }
}

export function writeQueue(q: QueuedPunch[]): void {
  try {
    window.localStorage.setItem(QUEUE_KEY, JSON.stringify(q));
  } catch {
    /* sem armazenamento disponível: a marcação offline perde-se, o utilizador é avisado antes */
  }
}

/** Mesma máquina de estados do servidor (`nextValidTypes` em src/attendance/core/ta-entries.ts). */
export function nextValidTypes(state: ClockState): EntryType[] {
  if (state === 'OUT') return ['CLOCK_IN'];
  if (state === 'WORKING') return ['BREAK_START', 'CLOCK_OUT'];
  return ['BREAK_END'];
}

function stateAfter(type: EntryType): ClockState {
  if (type === 'CLOCK_OUT') return 'OUT';
  return type === 'BREAK_START' ? 'BREAK' : 'WORKING';
}

/** Estado em que o colaborador ficará depois de a fila ser sincronizada. */
export function stateAfterQueue(
  serverState: ClockState,
  queue: readonly QueuedPunch[],
): ClockState {
  let state = serverState;
  for (const item of queue) {
    if (item.type && nextValidTypes(state).includes(item.type)) {
      state = stateAfter(item.type);
    }
  }
  return state;
}

/** Acções que ainda fazem sentido marcar, contando com o que já está na fila. */
export function nextTypesAfterQueue(
  serverState: ClockState,
  queue: readonly QueuedPunch[],
): EntryType[] {
  return nextValidTypes(stateAfterQueue(serverState, queue));
}

/**
 * Rejeição definitiva: repetir o mesmo pedido dará sempre o mesmo erro (duplicado, transição
 * inválida, dados inválidos). 401/403 ficam de fora (a sessão pode voltar), tal como 408/429.
 */
export function isPermanentRejection(err: unknown): boolean {
  const status =
    typeof err === 'object' && err !== null
      ? (err as { status?: unknown }).status
      : undefined;
  return (
    typeof status === 'number' &&
    status >= 400 &&
    status < 500 &&
    ![401, 403, 408, 429].includes(status)
  );
}

export interface DroppedPunch {
  item: QueuedPunch;
  message: string;
}

export interface FlushResult {
  sent: number;
  remaining: QueuedPunch[];
  dropped: DroppedPunch[];
}

/**
 * Envia a fila por ordem. Uma rejeição definitiva descarta só essa marcação; uma falha
 * transitória pára o envio e mantém essa e as seguintes (enviar fora de ordem estragaria a
 * sequência entrada → intervalo → saída).
 */
export async function flushQueue(
  queue: readonly QueuedPunch[],
  send: (item: QueuedPunch) => Promise<unknown>,
): Promise<FlushResult> {
  const result: FlushResult = { sent: 0, remaining: [], dropped: [] };
  for (let i = 0; i < queue.length; i++) {
    const item = queue[i];
    try {
      await send({ ...item, offline: true });
      result.sent++;
    } catch (err) {
      if (isPermanentRejection(err)) {
        result.dropped.push({
          item,
          message: err instanceof Error ? err.message : 'Pedido rejeitado.',
        });
        continue;
      }
      result.remaining = queue.slice(i);
      break;
    }
  }
  return result;
}
