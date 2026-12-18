// components/attendance/ta/offlineQueue.test.ts
// Fila de marcações offline (aba 8.1). Cobre o bug encontrado na validação no browser: duas
// entradas enfileiradas sem rede → a segunda dava 409 e ficava presa na fila para sempre.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  QUEUE_KEY,
  flushQueue,
  isPermanentRejection,
  nextTypesAfterQueue,
  readQueue,
  stateAfterQueue,
  writeQueue,
  type QueuedPunch,
} from './offlineQueue';

const punch = (type: QueuedPunch['type'], at = '2026-12-18T08:00:00.000Z') =>
  ({ type, source: 'WEB', occurredAt: at, offline: true }) as QueuedPunch;

const httpError = (status: number, message = `HTTP ${status}`) =>
  Object.assign(new Error(message), { status });

describe('estado e acções válidas com a fila', () => {
  it('sem fila, mantém o estado do servidor', () => {
    expect(stateAfterQueue('OUT', [])).toBe('OUT');
    expect(nextTypesAfterQueue('OUT', [])).toEqual(['CLOCK_IN']);
  });

  it('uma entrada em fila deixa só intervalo e saída (não outra entrada)', () => {
    const q = [punch('CLOCK_IN')];
    expect(stateAfterQueue('OUT', q)).toBe('WORKING');
    expect(nextTypesAfterQueue('OUT', q)).toEqual(['BREAK_START', 'CLOCK_OUT']);
  });

  it('segue o ciclo completo entrada → intervalo → fim → saída', () => {
    const q = [punch('CLOCK_IN'), punch('BREAK_START')];
    expect(stateAfterQueue('OUT', q)).toBe('BREAK');
    expect(nextTypesAfterQueue('OUT', q)).toEqual(['BREAK_END']);
    q.push(punch('BREAK_END'), punch('CLOCK_OUT'));
    expect(stateAfterQueue('OUT', q)).toBe('OUT');
    expect(nextTypesAfterQueue('OUT', q)).toEqual(['CLOCK_IN']);
  });

  it('parte do estado real do servidor, não de OUT', () => {
    expect(nextTypesAfterQueue('WORKING', [punch('BREAK_START')])).toEqual([
      'BREAK_END',
    ]);
  });

  it('ignora itens da fila que a máquina de estados não aceitaria', () => {
    expect(stateAfterQueue('OUT', [punch('CLOCK_OUT')])).toBe('OUT');
  });
});

describe('isPermanentRejection', () => {
  it.each([400, 404, 409, 422])('%i é definitivo', (status) => {
    expect(isPermanentRejection(httpError(status))).toBe(true);
  });

  it.each([401, 403, 408, 429, 500, 502, 503])(
    '%i volta a tentar-se',
    (status) => {
      expect(isPermanentRejection(httpError(status))).toBe(false);
    },
  );

  it('erro de rede (sem status) volta a tentar-se', () => {
    expect(isPermanentRejection(new TypeError('Failed to fetch'))).toBe(false);
    expect(isPermanentRejection(undefined)).toBe(false);
  });
});

describe('flushQueue', () => {
  it('envia por ordem, com a hora original e offline:true', async () => {
    const send = vi.fn().mockResolvedValue(undefined);
    const q = [punch('CLOCK_IN', 'T1'), punch('CLOCK_OUT', 'T2')];
    const r = await flushQueue(q, send);
    expect(r).toEqual({ sent: 2, remaining: [], dropped: [] });
    expect(send.mock.calls.map((c) => c[0].occurredAt)).toEqual(['T1', 'T2']);
    expect(send.mock.calls.every((c) => c[0].offline === true)).toBe(true);
  });

  it('o bug do browser: a 2.ª entrada rejeitada com 409 é descartada, não fica presa', async () => {
    const send = vi
      .fn()
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(
        httpError(409, 'Marcação duplicada: já existe uma marcação igual.'),
      );
    const q = [punch('CLOCK_IN', 'T1'), punch('CLOCK_IN', 'T2')];
    const r = await flushQueue(q, send);
    expect(r.sent).toBe(1);
    expect(r.remaining).toEqual([]);
    expect(r.dropped).toHaveLength(1);
    expect(r.dropped[0].item.occurredAt).toBe('T2');
    expect(r.dropped[0].message).toMatch(/duplicada/);
  });

  it('uma rejeição definitiva não impede o envio das seguintes', async () => {
    const send = vi
      .fn()
      .mockRejectedValueOnce(httpError(400))
      .mockResolvedValueOnce(undefined);
    const r = await flushQueue([punch('CLOCK_IN'), punch('CLOCK_OUT')], send);
    expect(r.sent).toBe(1);
    expect(r.dropped).toHaveLength(1);
    expect(r.remaining).toEqual([]);
  });

  it('falha de rede pára o envio e mantém essa marcação e as seguintes, em ordem', async () => {
    const send = vi
      .fn()
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new TypeError('Failed to fetch'));
    const q = [
      punch('CLOCK_IN', 'T1'),
      punch('BREAK_START', 'T2'),
      punch('BREAK_END', 'T3'),
    ];
    const r = await flushQueue(q, send);
    expect(send).toHaveBeenCalledTimes(2); // não tenta a 3.ª: enviá-la fora de ordem estragava a sequência
    expect(r.sent).toBe(1);
    expect(r.remaining.map((p) => p.occurredAt)).toEqual(['T2', 'T3']);
    expect(r.dropped).toEqual([]);
  });

  it.each([401, 429, 500])('%i mantém a marcação na fila', async (status) => {
    const send = vi.fn().mockRejectedValue(httpError(status));
    const r = await flushQueue([punch('CLOCK_IN')], send);
    expect(r.remaining).toHaveLength(1);
    expect(r.dropped).toEqual([]);
  });

  it('fila vazia não faz pedidos', async () => {
    const send = vi.fn();
    expect(await flushQueue([], send)).toEqual({
      sent: 0,
      remaining: [],
      dropped: [],
    });
    expect(send).not.toHaveBeenCalled();
  });

  it('não altera a fila recebida nem os seus itens', async () => {
    const item = punch('CLOCK_IN');
    const q = [item];
    await flushQueue(q, vi.fn().mockResolvedValue(undefined));
    expect(q).toEqual([item]);
    expect(item.offline).toBe(true);
  });
});

describe('readQueue / writeQueue', () => {
  beforeEach(() => window.localStorage.clear());

  it('dá a volta completa', () => {
    const q = [punch('CLOCK_IN')];
    writeQueue(q);
    expect(readQueue()).toEqual(q);
  });

  it('JSON corrompido ou que não é lista dá fila vazia', () => {
    window.localStorage.setItem(QUEUE_KEY, '{nao é json');
    expect(readQueue()).toEqual([]);
    window.localStorage.setItem(QUEUE_KEY, '{"a":1}');
    expect(readQueue()).toEqual([]);
  });

  it('sem armazenamento disponível, writeQueue não rebenta', () => {
    const spy = vi
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new Error('QuotaExceeded');
      });
    expect(() => writeQueue([punch('CLOCK_IN')])).not.toThrow();
    spy.mockRestore();
  });
});
