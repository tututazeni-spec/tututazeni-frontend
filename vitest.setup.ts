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
      this.cb(
        [
          {
            isIntersecting: true,
            intersectionRatio: 1,
            target,
          } as IntersectionObserverEntry,
        ],
        this as unknown as IntersectionObserver,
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
