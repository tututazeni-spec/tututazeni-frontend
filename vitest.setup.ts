// vitest.setup.ts
// Regista os matchers do @testing-library/jest-dom (toBeInTheDocument,
// toBeDisabled, etc.) globalmente para todos os testes de componentes.
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Necessário porque test.globals não está activo em vitest.config.ts: o auto-cleanup
// do @testing-library/react não se regista sozinho sem um afterEach global declarado aqui.
afterEach(() => {
  cleanup();
});

// Acessibilidade: expect(await axe(container)).toHaveNoViolations()
import * as axeMatchers from 'vitest-axe/matchers';
import { expect } from 'vitest';
expect.extend(axeMatchers);

// jsdom não tem IntersectionObserver (usado pelo whileInView do framer-motion
// em ui/Lift): mock que considera tudo visível logo à entrada.
if (typeof globalThis.IntersectionObserver === 'undefined') {
  class MockIntersectionObserver {
    constructor(private cb: IntersectionObserverCallback) {}
    observe(target: Element) {
      // Assíncrono, como no browser (o useInView do framer-motion não tolera
      // o callback síncrono dentro do observe).
      queueMicrotask(() =>
        this.cb(
          [
            {
              isIntersecting: true,
              intersectionRatio: 1,
              target,
            } as IntersectionObserverEntry,
          ],
          this as unknown as IntersectionObserver,
        ),
      );
    }
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  }
  globalThis.IntersectionObserver =
    MockIntersectionObserver as unknown as typeof IntersectionObserver;
}

// Testes sem animações: prefers-reduced-motion activo (CountUp, Collapse, gráficos
// e Lift renderizam logo o estado final). Só afecta essa query; as outras
// consultas continuam a não corresponder, como no jsdom por omissão.
if (typeof window !== 'undefined' && typeof window.matchMedia === 'undefined') {
  window.matchMedia = ((query: string) => ({
    matches: query.includes('prefers-reduced-motion'),
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}
